/* Airtime train simulation. Coordinates are in four-metre track units. */
(function (root) {
  'use strict';
  const GRAVITY = 9.81, DT = 1 / 60;
  const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const unit = a => { const n = Math.hypot(...a); return n ? a.map(x => x/n) : [1,0,0]; };
  const lerp = (a,b,t) => a + (b-a)*t;
  function simulate(points, closed, count=1, toy=false, type) {
    const {spacing,roll,drag,launch,limit}=type||{spacing:toy?2.3:2.8,roll:toy?.16:.12,drag:toy?.0024:.002,launch:8,limit:24}
    const vertices = [];
    for (const p of points || []) {
      if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1]) || !Number.isFinite(p[2])) continue;
      const v = { kind:p[10],speed:p[11],flight:p[12],xyz: p.slice(0,3).map(x => x*4), bank: Number.isFinite(p[5]) ? p[5] : 0, drive: p[6] || '', reverse:!!p[9], pitch:p[7]??Math.atan(p[4]/2),yaw:p[3] };
      if(Number.isFinite(v.yaw)){
        const ca=Math.cos(v.yaw),sa=Math.sin(v.yaw),st=Math.sin(v.pitch),ct=Math.cos(v.pitch),cb=Math.cos(v.bank),sb=Math.sin(v.bank)
        v.right=[-sa*cb+ca*st*sb,ca*cb+sa*st*sb,-ct*sb]
      }
      if (!vertices.length || Math.hypot(...v.xyz.map((x,i) => x-vertices.at(-1).xyz[i])) > 1e-8) vertices.push(v);
    }
    if (closed && vertices.length > 1 && Math.hypot(...vertices[0].xyz.map((x,i) => x-vertices.at(-1).xyz[i])) > 1e-8) vertices.push({...vertices[0], xyz: [...vertices[0].xyz]});
    const segments = []; let length = 0;
    for (let i=0; i<vertices.length-1; i++) {
      const a=vertices[i], b=vertices[i+1], delta=b.xyz.map((x,j)=>x-a.xyz[j]), len=Math.hypot(...delta);
      segments.push({a,b,len,start:length,tangent:unit(delta)}); length+=len;
    }
    if (!segments.length) return {frames:[],status:'end',peak:0,seconds:0,length:0};
    // A centred tangent derivative gives curvature in inverse metres. Endpoints
    // use one-sided derivatives; closed tracks wrap through their seam.
    for (let i=0;i<segments.length;i++) {
      const cur=segments[i], prev=segments[i-1] || (closed ? segments.at(-1) : cur), next=segments[i+1] || (closed ? segments[0] : cur);
      const span=(prev===cur ? 0 : (prev.len+cur.len)/2)+(next===cur ? 0 : (next.len+cur.len)/2);
      cur.curvature=span ? next.tangent.map((x,j)=>(x-prev.tangent[j])/span) : [0,0,0];
    }
    let idx=0;
    function sample(s,v,t) {
      while (idx < segments.length-1 && s >= segments[idx].start+segments[idx].len) idx++;
      const seg=segments[idx], f=Math.max(0,Math.min(1,(s-seg.start)/seg.len));
      const tangent=seg.tangent, horizontal=Math.hypot(tangent[0],tangent[1]);
      const r=seg.a.right&&seg.b.right?seg.a.right.map((n,j)=>lerp(n,seg.b.right[j],f)):horizontal?[-tangent[1]/horizontal,tangent[0]/horizontal,0]:[0,1,0]
      const along=dot(r,tangent),lateral=unit(r.map((n,j)=>n-along*tangent[j]))
      const normal=[tangent[1]*lateral[2]-tangent[2]*lateral[1],tangent[2]*lateral[0]-tangent[0]*lateral[2],tangent[0]*lateral[1]-tangent[1]*lateral[0]]
      const force=seg.curvature.map((x,j)=>v*v*x+(j===2 ? GRAVITY : 0));
      return {t,s,v,g:dot(force,normal)/GRAVITY,l:dot(force,lateral)/GRAVITY};
    }
    // Exact elevation at each axle. Work against gravity uses the change in
    // the train's mean height, even when a wheel crosses several short segments.
    function segmentAt(m){
      let a=0,b=segments.length
      while(b-a>1){let j=(a+b)>>1;if(segments[j].start<=m)a=j;else b=j}
      return segments[a]
    }
    function heightAt(m){
      if(m<=0)return vertices[0].xyz[2];
      if(m>=length)return vertices.at(-1).xyz[2];
      const seg=segmentAt(m)
      return seg.a.xyz[2]+(m-seg.start)*seg.tangent[2]
    }
    function meanHeight(m){
      let z=0
      for(let j=0;j<count;j++)z+=heightAt(m-j*spacing)
      return z/count
    }
    let t=0,s=0,v=6,peak=0,status='end'; const frames=[];
    for (let step=0;step<60*600;step++) {
      const frame=sample(s,v,t); frames.push(frame);
      if (s>=length-1e-9) { status=closed?'complete':'end'; break; }
      const seg=segments[idx]
      // Samples are generated at piece ends. A reversed branch carries
      // the drive on the opposite endpoint.
      const endpoint=seg.a.reverse?seg.a:seg.b
      const drive=endpoint.drive,air=endpoint.kind==='air',water=endpoint.kind==='water'
      // All engaged cars share one chain speed. Extra cars never stack thrust.
      // Braking, launching and free flight take priority at the lead car.
      let pulling=drive==='lift'
      if(!drive&&!air&&!water){
        for(let j=1;j<count&&s>=j*spacing;j++){
          const rear=segmentAt(s-j*spacing)
          if((rear.a.reverse?rear.a:rear.b).drive==='lift'){pulling=true;break}
        }
      }
      if(air){
        frame.g=frame.l=0
        // Changed upstream speed can miss the original receiver.
        if(seg.a.kind!=='air'&&Math.abs(v-endpoint.speed)*endpoint.flight>1.1){
          status='miss';break
        }
      }
      peak=Math.max(peak,frame.g)
      const h=meanHeight(s)
      const resistance=air?0:roll+drag*v*v+(water?.007*v*v:0)
      let nextV=v, ds=0, active=''
      for(let pass=0;pass<2;pass++){
        let distance=Math.min(length-s,Math.max(1e-6,(v+nextV)*.5*DT))
        let gravity=GRAVITY*(air?heightAt(s)-heightAt(s+distance):h-meanHeight(s+distance))/distance
        let free=v+(gravity-resistance)*DT
        nextV=Math.max(0,free)
        active=''
        // A trim has limited force. It cannot hold 6 m/s on a vertical
        // descent, and a launch never caps gravity-driven speed.
        if(drive==='brake'&&free>6){nextV=Math.max(6,free-5*DT);active='brake'}
        if(drive==='launch'&&free<limit){nextV=Math.max(nextV,Math.min(limit,v+launch*DT));active='launch'}
        if(pulling||drive==='station'){
          const floor=pulling?4.5:6
          if(free<floor){nextV=Math.min(floor,v+2*DT);active=pulling?'lift':drive}
        }
      }
      frame.drive=air?'air':water?'water':active;frame.accel=(nextV-v)/DT
      ds=(v+nextV)*0.5*DT
      if (ds < 1e-7 && nextV < 0.01) { status='stall'; break; }
      if (s+ds>=length) { const fraction=(length-s)/ds; t+=DT*fraction; v=lerp(v,nextV,fraction); s=length; }
      else {s+=ds; t+=DT; v=nextV;}
    }
    if(frames.at(-1).s<length-1e-9&&status==='end')status='limit'
    let stopDistance=s
    if(status==='stall'){
      let speed=0
      for(let n=0;n<240&&s>.02;n++){
        while(idx>0&&segments[idx].start>s)idx--
        if((segments[idx].a.reverse?segments[idx].a:segments[idx].b).drive==='lift')break
        let back=Math.min(s,Math.max(.001,speed*DT))
        let grade=(meanHeight(s)-meanHeight(s-back))/back
        speed=Math.max(0,speed+DT*(GRAVITY*grade-roll-drag*speed*speed))
        if(speed<1e-4)break
        s=Math.max(0,s-DT*speed);t+=DT
        while(idx>0&&segments[idx].start>s)idx--
        frames.push(sample(s,-speed,t))
      }
    }
    return {frames,status,peak,seconds:t,length,stopDistance};
  }
  root.simulate=simulate;
  if (typeof module !== 'undefined' && module.exports) module.exports={simulate};
})(typeof window !== 'undefined' ? window : globalThis);
