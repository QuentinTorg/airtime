// Track-local frames work on vertical and inverted pieces as well as ordinary gradients.
const V={
 add:(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]],
 diff:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 unit:a=>a.map(n=>n/(Math.hypot(...a)||1))
}
function basis(p){
 let a=p[3],t=p[7]??gradeAngle(p[4]),b=p[5],f=[Math.cos(a)*Math.cos(t),Math.sin(a)*Math.cos(t),Math.sin(t)]
 let r=[-Math.sin(a),Math.cos(a),0],u=V.cross(f,r)
 return [f,V.add(r.map(k=>k*Math.cos(b)),u,-Math.sin(b)),V.add(u.map(k=>k*Math.cos(b)),r,Math.sin(b))]
}
function pointFrame(m,train=ride?.focus,time=typeof rideClock==="number"?rideClock:0){
 if(m<0&&ride?.rearOverrun||m>lengths.at(-1)&&ride?.overrun){
  const p=m<0?points[0]:points.at(-1),[f,r,u]=basis(p)
  return [V.add(p,f,(m<0?m:m-lengths.at(-1))/4),f,r,u]
 }
 let ix=indexAt(m),a=points[ix-1],b=points[ix],t=Math.min(1,Math.max(0,(m-lengths[ix-1])/(lengths[ix]-lengths[ix-1])))
 if(a.alt)a=laneAt(a,train,time)
 if(b.alt)b=laneAt(b,train,time)
 let from=basis(a),to=basis(b)
 return [a.slice(0,3).map((n,j)=>n+(b[j]-n)*t),...from.map((v,j)=>V.unit(V.add(v,V.diff(to[j],v),t)))]
}
// Keep the sky, track, culling and effects on one lens. Avoid bending the horizon.
function rideFocal(){
 if(view===1||view===2)return Math.min(W*.55,H*.66)
 return Math.min(W*.82,H*.95)
}
function cameraFrame(s,tracked=false){
 let tail=(cars-1)*(profile().spacing),m=view===2?s-tail:s
 if(m<0&&simClosed)m+=lengths.at(-1)
 let flight=ride?.exit?rideClock-ride.starts[ride.focus]-ride.raw.seconds-(view===2?tail/ride.exit.v:0):-1
 let [p,f,r,u]=flight>=0?flying(flight):pointFrame(m)
 if(view===3&&flight<0){
  let [q,ff,rr,uu]=pointFrame(s-tail-6)
  let eye=V.add(V.add(q,ff,-.9),uu,1.15)
  f=V.unit(V.diff(V.add(p,u,.22),eye));r=V.unit(V.cross(uu,f));u=V.cross(f,r)
  return {eye,f,r,u}
 }
 if(view===2){
  // Sit above the headrest. At dispatch the last car may still be behind
  // the station origin, so extend its tangent instead of pinning all seats together.
  if(m<0&&flight<0&&!ride?.rearOverrun)p=V.add(p,f,m/4)
  const eye=kit()==='hanging'?V.add(V.add(p,u,.35),r,-.36):V.add(p,u,.88)
  if(tracked)return {eye,f,r,u}
  let ahead=f
  if(flight<0&&m>=0){
   let target=m+3.5
   if(simClosed&&target>lengths.at(-1))target-=lengths.at(-1)
   const next=pointFrame(Math.min(target,lengths.at(-1)))[1]
   ahead=V.unit(V.add(f,V.diff(next,f),.58))
  }
  const forward=V.unit(V.add(ahead,u,kit()==='hanging'?-.135:-.055))
  const right=V.unit(V.cross(u,forward))
  return {eye,f:forward,r:right,u:V.cross(forward,right)}
 }
 let eye=V.add(p,u,.37)
 if(tracked)return {eye,f,r,u}
 let forward=V.unit(V.add(f,u,kit()==='hanging'?-.035:-.14))
 return {eye,f:forward,r,u:V.cross(forward,r)}
}
function makeRenderer(context=null){
 let surface=document.createElement('canvas'),gl=context||surface.getContext?.('webgl',{alpha:true,antialias:true,premultipliedAlpha:true})
 if(!gl)return null
 function compile(type,code){
 let o=gl.createShader(type);gl.shaderSource(o,code);gl.compileShader(o)
 if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o))
 return o
 }
 let pg=gl.createProgram()
 gl.attachShader(pg,compile(gl.VERTEX_SHADER,`attribute vec3 p,col,origin,axisX,axisY,axisZ,plastic;uniform bool copies;uniform vec3 eye,f,r,u;uniform mat4 projection;uniform float meters;uniform vec4 vars;uniform vec2 size;varying vec3 color;
 void main(){
 vec3 d=(copies?origin+p.x*axisX+p.y*axisY+p.z*axisZ:p)-eye;
 float z=dot(d,f);
 vec2 xy=vec2(dot(d,r),dot(d,u));
 if(meters>0.)gl_Position=projection*vec4(vec3(xy,-z)*meters,1.);
 else if(vars.w>0.5){
 gl_Position=vec4(xy*2.0*vars.x/size+vec2(0.,.1*z),z*1.0002-.07,z);
 }else{
 gl_Position=vec4((xy*vars.x+vars.yz)*2.0/size,-z/1500.,1.);
 }
 color=copies?col*plastic:col;
 }`))
 gl.attachShader(pg,compile(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 color;uniform float opacity;void main(){gl_FragColor=vec4(color*opacity,opacity); }'))
 gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg))
 gl.useProgram(pg);gl.enable(gl.DEPTH_TEST)
 const uniform=n=>gl.getUniformLocation(pg,n),pos=gl.getAttribLocation(pg,'p'),tint=gl.getAttribLocation(pg,'col')
 gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(tint)
 let data=[],base=gl.createBuffer(),dynamic=gl.createBuffer(),key='',old=null,count=0
 gl.uniform1f(uniform('opacity'),1)
 let pools=[],previewPools=[]
 const rgb=new Map()
 function vertex(p,col,l){
 let v=rgb.get(col)
 if(!v){v=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16)/255);rgb.set(col,v)}
 data.push(p[0],p[1],p[2],v[0]*l,v[1]*l,v[2]*l)
 }
 function quad(a,b,c,d,color,light=1){
 vertex(a,color,light);vertex(b,color,light);vertex(c,color,light);vertex(c,color,light);vertex(d,color,light);vertex(a,color,light)
 }
 function cap(a,b,c,col){vertex(a,col,.92);vertex(b,col,.92);vertex(c,col,.92)}
 function tube(a,b,w,color,n=5){
 let f=V.unit(V.diff(b,a)),r=V.unit(V.cross(f,Math.abs(f[2])>.85?[1,0,0]:[0,0,1])),u=V.cross(f,r)
 let prev
 for(let i=0;i<=n;i++){
 let k=i*TAU/n,v=V.add(r.map(x=>x*Math.cos(k)),u,Math.sin(k))
 if(i){
 let A=V.add(a,prev,w),B=V.add(b,prev,w),C=V.add(b,v,w),D=V.add(a,v,w)
 quad(A,B,C,D,color,.86+.2*v[2]-.12*v[0])
 if(toy){cap(a,A,D,color);cap(b,C,B,color)}
 }
 prev=v
 }
 }
 function box(q,x,y,z,l,w,h,col){
 let a=q(x-l,y-w,z-h),b=q(x+l,y-w,z-h),cc=q(x+l,y+w,z-h),d=q(x-l,y+w,z-h)
 let A=q(x-l,y-w,z+h),B=q(x+l,y-w,z+h),C=q(x+l,y+w,z+h),D=q(x-l,y+w,z+h)
 quad(a,b,cc,d,col,.58);quad(A,B,C,D,col,1.05);quad(a,b,B,A,col,.83);quad(d,cc,C,D,col,.76);quad(a,d,D,A,col,.66);quad(b,cc,C,B,col,.93)
 }
 // Extrude the jaw profile in the local plane shared by the connected rods.
 // One mesh per jaw pattern. A placement stores its local basis, center and tint.
 const inst=gl.getExtension('ANGLE_instanced_arrays'),patterns=new Map()
 const attrs=['origin','axisX','axisY','axisZ','plastic'].map(k=>gl.getAttribLocation(pg,k))
 function socket(p,c,fan,x,y,normal,detail=true){
  if(!inst)return mold(p,c,fan,x,y,normal,detail)
  let id=Number(fan),pattern=patterns.get(id)
  if(!pattern){
   let saved=data
   data=[]
   mold([0,0,0],'#ffffff',fan,[1,0,0],[0,1,0],[0,0,1],true)
   let mesh=gl.createBuffer()
   pattern={mesh,num:upload(mesh),placements:gl.createBuffer(),rows:[]}
   data=[]
   mold([0,0,0],'#ffffff',fan,[1,0,0],[0,1,0],[0,0,1],false)
   pattern.small=gl.createBuffer();pattern.smallNum=upload(pattern.small)
   patterns.set(id,pattern)
   data=saved
  }
  pattern.rows.push(...p,...x,...y,...normal,...[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255))
 }
 // Evaluate visibility in the same perspective frustum as the vertex shader.
 function inLens(camera,x,y,z,radius){
  let {eye,f,r,u}=camera
  x-=eye[0];y-=eye[1];z-=eye[2]
  let depth=f[0]*x+f[1]*y+f[2]*z
  if(depth+radius<.035)return false
  const m=camera.projection
  if(m){
   // Conservative bounds for asymmetric headset frusta.
   const within=(axis,k)=>Math.abs(axis[0]*x+axis[1]*y+axis[2]*z)<=k*depth+radius*Math.sqrt(1+k*k)
   return within(r,(1+Math.abs(m[8]))/m[0])&&within(u,(1+Math.abs(m[9]))/m[5])
  }
  let lens=rideFocal()
  let inside=(axis,k)=>Math.abs(axis[0]*x+axis[1]*y+axis[2]*z)<=k*depth+radius*Math.sqrt(1+k*k)
  return inside(r,W*.5/lens)&&inside(u,H*.55/lens)
 }
 // Keep the detailed mesh for every close joint, regardless of course size.
 function drawSockets(rebuild,camera){

  if(!inst||!patterns.size)return
  gl.uniform1i(uniform('copies'),1)
  for(let pattern of patterns.values()){
   let {mesh,num,placements,rows}=pattern
   if(!rows.length)continue
   function batch(vertices,detailed){
    if(!vertices.length)return
    gl.bindBuffer(gl.ARRAY_BUFFER,placements)
    if(camera||rebuild||pattern.dirty)gl.bufferData(gl.ARRAY_BUFFER,vertices,camera?gl.DYNAMIC_DRAW:gl.STATIC_DRAW)
    attrs.forEach((a,j)=>{
     gl.enableVertexAttribArray(a)
     gl.vertexAttribPointer(a,3,gl.FLOAT,false,60,12*j)
     inst.vertexAttribDivisorANGLE(a,1)
    })
    bind(detailed?mesh:pattern.small)
    inst.drawArraysInstancedANGLE(gl.TRIANGLES,0,detailed?num:pattern.smallNum,vertices.length/15)
   }
   if(!camera){
    if(rebuild||!pattern.all)pattern.all=new Float32Array(rows)
    batch(pattern.all,S>85)
    pattern.dirty=false
    continue
   }
   if(rebuild)pattern.all=null
   pattern.dirty=true
   if(!pattern.visible||pattern.visible.length<rows.length)pattern.visible=new Float32Array(rows.length)
   let near=0,far=rows.length,buf=pattern.visible
   for(let j=0;j<rows.length;j+=15){
    if(!inLens(camera,rows[j],rows[j+1],rows[j+2],.18))continue
    let d=Math.hypot(rows[j]-camera.eye[0],rows[j+1]-camera.eye[1],rows[j+2]-camera.eye[2])
    // Retain the forked silhouette at distance, add molded lips up close.
    let start
    if(d<Math.max(7,rideFocal()/65)){start=near;near+=15}
    else{far-=15;start=far}
    for(let k=0;k<15;k++)buf[start+k]=rows[j+k]
   }
   batch(buf.subarray(0,near),true)
   batch(buf.subarray(far,rows.length),false)
  }
  for(let a of attrs){inst.vertexAttribDivisorANGLE(a,0);gl.disableVertexAttribArray(a)}
  gl.uniform1i(uniform('copies'),0)
 }
 function mold(p,c,fan,x,y,normal,detail){
 const at=(a,b,h)=>[0,1,2].map(j=>p[j]+x[j]*a+y[j]*b+normal[j]*h)
 const arms=fan?5:8
 for(let i=0;i<8;i++){
  let t=i*Math.PI/4,cs=Math.cos(t),sn=Math.sin(t)
  const local=(a,b,h)=>at(cs*a-sn*b,sn*a+cs*b,h)
  const ring=(a,r,h)=>at(Math.cos(a)*r,Math.sin(a)*r,h)
  let end=t+Math.PI/4
  for(let h of [-.035,.035])
   quad(ring(t,.025,h),ring(t,.054,h),ring(end,.054,h),ring(end,.025,h),c,1.04)
  for(let r of [.025,.054])
   quad(ring(t,r,-.035),ring(end,r,-.035),ring(end,r,.035),ring(t,r,.035),c,r<.03?.48:.79)
  if(i>=arms)continue
  // Opposing lips narrow at the mouth. Leave a window between adjacent sockets.
  for(let sign of [-1,1]){
   let profile=detail?[[.041,.007,.021],[.079,.013,.032],[.09,.024,.038],[.124,.026,.041],[.136,.019,.036]]:[[.04,.002,.02],[.134,.018,.04]]
   let prev
   for(let [a,b,d] of profile){
    let next=[local(a,b*sign,-.03),local(a,d*sign,-.03),local(a,d*sign,.03),local(a,b*sign,.03)]
    if(prev)for(let j=0;j<4;j++){
     let k=(j+1)%4
     quad(prev[j],prev[k],next[k],next[j],c,[1,.82,1,.59][j])
    }
    prev=next
   }
   quad(...prev,c,1.13)
  }
  if(detail){
   box(local,.078,0,0,.008,.029,.03,c)
   if(i<arms-1||!fan)tube(local(.081,.028,0),local(.077,.04,0),.009,c,4)
  }
 }
 if(fan)box(at,0,-.043,0,.136,.009,.032,c)
 }
 // Both neighboring segments share the exact same section even on a roll.
 function rail(q,p,k,col,start,end){
 let n=8,prev
 let a=offset(q,k*.21,0),b=offset(p,k*.21,0)
 for(let j=0;j<=n;j++){
  let t=j*TAU/n,r=k*.21+.036*Math.cos(t),h=.036*Math.sin(t)
  let u=offset(q,r,h),v=offset(p,r,h)
  if(prev){
   quad(prev[0],prev[1],v,u,col,.87+.23*Math.sin(t-.39))
   if(start)cap(a,prev[0],u,col)
   if(end)cap(b,v,prev[1],col)
  }
  prev=[u,v]
 }
 }
 // Extrude a rectangular profile between successive rail frames.
 function beam(q,p,r,z,w,h,c,top){
  let prev
  for(let [x,y,light] of [[-w,h,1],[w,h,1],[w,-h,.77],[-w,-h,.55],[-w,h,.87]]){
   let left=offset(q,r+x,z+y),right=offset(p,r+x,z+y)
   if(prev)quad(prev[0],prev[1],right,left,light===1?top:c,light)
   prev=[left,right]
  }
 }
 function waterSurface(p,t){
  const wave=(n,k)=>lakePoint(p,n,k,lakeHeight+.008*Math.sin(n*TAU/12+t*4+k*11))
  const center=offset(p,0,lakeHeight)
  for(let j=0;j<48;j++){
   let a=wave(j,.72),b=wave(j+1,.72)
   cap(center,a,b,'#0fb6eb')
   quad(a,b,wave(j+1,1),wave(j,1),'#52e2ef')
   if(j%8<5){
    let k=.84+.035*Math.sin(t*3+j*.5)
    tube(wave(j,k),wave(j+1,k),.014,'#edffff',4)
   }
   if(j%4===0){
    let x=.22*Math.cos(t*3+j)+Math.sin(j)*1.68,y=1.97*Math.cos(j*4)
    tube(offset(p,y,lakeHeight+.012,x),offset(p,y+.13,lakeHeight+.012,x+.09),.01,'#e3ffff',4)
   }
  }
 }
 function stock(path,preview,detail=false){
 const wood=kit()==='wood',single=kit()==='single',hanging=kit()==='hanging'
 if(!preview&&!toy&&!wood)(hanging?hangingRig:bridgeRig)(path,tube)
 if(wood&&!preview)timberRig(path,(a,b,w,col)=>tube(a,b,w,col,4))
 let last
 if(toy&&!preview)toyRig(path,tube,detail&&(inst||path.length<900)?socket:null)
 for(let i=0;i<path.length;i++){
 let p=path[i],height=hanging?.64:0
 let a=offset(p,-.21,height),b=offset(p,.21,height),mid=offset(p,0,hanging?.76:-.1)
 if((p[9]?path[i-1]:p)?.[10]==='air'){
  if(!ride&&i%2&&last)tube(last[2],mid,.029,preview?'#03b6af':'#fff5ad',4)
  last=[a,b,mid];continue
 }
 if(lakeCenter(path,i)){
  ;(preview?previewPools:pools).push(p)
  // Low, open banks. The rail dips below the surface but the riders stay above it.
  for(let j=0;j<48;j++){
   const edge=(k,z,next=0)=>lakePoint(p,j+next,k,z)
   cap(offset(p,0,-.21),edge(.76,-.21),edge(.76,-.21,1),'#075d83')
   for(let [k,z,m,h,col] of [
    [.76,-.21,1,lakeHeight,'#2eaeb7'],
    [1,lakeHeight,1.018,lakeHeight+.004,'#a4eee1'],
    [1.018,lakeHeight+.004,1.055,lakeHeight+.01,'#edce92'],
    [1.055,lakeHeight+.01,1.16,-.248,night()?'#245746':'#83b96b']
   ])quad(edge(k,z),edge(k,z,1),edge(m,h,1),edge(m,h),col)
  }
 }
 let hi=preview?'#25deca':selected>=0&&p[8]===selected?'#ff37b0':p[10]==='switch'&&!heat?(p.alt?'#f49122':'#048b9b'):colorAt((path.offset||0)+i)
 let col=hi||(p[10]==='cross'?'#f8bd23':hanging?'#12bcb4':toy?'#1b638f':'#ff662a'),strut=hi||(hanging?'#086887':toy?'#f6c319':'#bb3819')
 if(last){
 if(wood){
  for(let k of [-1,1]){
   beam(path[i-1],p,k*.21,-.052,.045,.058,hi||'#9b5e32',hi||'#f3d69a')
   tube(offset(path[i-1],k*.21,.013),offset(p,k*.21,.013),.018,hi||'#566169',4)
  }
  if(i%2===0)box((x,y,z)=>offset(p,y,z,x),0,0,-.115,.054,.355,.037,hi||(i%4?'#e09e5e':'#c48748'))
 }else if(single){
  beam(path[i-1],p,0,-.072,.123,.092,hi||'#453181',hi||'#9069eb')
  for(let k of [-1,1])tube(offset(path[i-1],k*.111,.015),offset(p,k*.111,.015),.016,hi||'#decfff',5)
 }else if(toy)for(let k of [-1,1])rail(path[i-1],p,k,col,i===1,i===path.length-1)
 else{tube(last[0],a,.048,col);tube(last[1],b,.048,col)}
 if(toy&&!preview){
 let q=path[i-1]
 for(let k of [-1,1]){
 let low=offset(p,k*.21,-.153)
 tube(offset(q,k*.21,-.153),low,.022,hi||'#16476b',4)
 if(i%2===0){
 let [f,r,u]=basis(p)
 if(i%4===0&&(inst||path.length<1400)){
  socket(low,hi||'#ffc414',true,f,u,r,detail&&(inst||path.length<700))
 }else tube(offset(p,k*.21,-.036),low,.023,hi||'#177453',5)
 tube(offset(p,k*.258,-.043),offset(p,k*.162,-.043),.027,hi||(i%4===0?'#ffc414':'#158a58'),6)
 }}
 if(i%2===0)tube(offset(p,-.215,-.15),offset(p,.215,-.15),.023,'#c33238',4)
 }
 let driveColor={lift:'#ffca16',launch:'#27e7ff',brake:'#f63069'}[p[6]]
 if((single||wood)&&driveColor)tube(offset(path[i-1],0,.027),offset(p,0,.027),.036,driveColor,4)
 if(!(wood||single)&&(!toy||driveColor||preview))tube(last[2],mid,toy?.041:driveColor?.089:.055,toy&&p[6]==='lift'?'#294155':driveColor||strut,4)
 if(i%2===0&&!wood&&!single){
 tube(toy?offset(p,-.21,-.043):a,toy?offset(p,.21,-.043):b,toy?.019:.04,strut,5)
 if(hanging)tube(offset(p,0,.64),mid,.043,strut,4)
 if(driveColor)tube(offset(p,-.075,height-.025),offset(p,.075,height-.025),.025,'#173648',4)
 }
 if(p[6]==='station'&&!preview){
 let q=path[i-1]
 for(let side of [-1,1]){
 quad(offset(p,side*.3,-.02),offset(p,side*.8,-.02),offset(q,side*.8,-.02),offset(q,side*.3,-.02),toy?'#3993dd':i%2?'#cd985e':'#f4bf7d')
 tube(offset(q,side*.71,.17),offset(p,side*.71,.17),.022,'#fff5ce',4)
 if(i%4===0)tube(offset(p,side*.71,.17),offset(p,side*.71,0),.025,'#fff5ce',4)
 }}
 }
 if(!wood&&!toy&&!hanging&&!preview&&i%8===0&&steelPost(path,p)){
 let bottom=[p[0],p[1],0]
 tube(bottom,mid,.055,night()?'#8bb4c6':'#3b5662')
 tube(bottom,V.add(bottom,[0,0,.08]),.135,'#8a9b9c',7)
 if(single)tube(offset(p,-.14,-.143),offset(p,.14,-.143),.045,'#2c204a')
 else{tube(mid,a,.043,'#425764');tube(mid,b,.043,'#425764')}
 }
 last=[a,b,mid]
 }
 }
 function bind(buffer){
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(tint,3,gl.FLOAT,false,24,12)
 }
 function drawBuffer(buffer,num){
 bind(buffer)
 gl.drawArrays(gl.TRIANGLES,0,num)
 }
 let chunks=[]
 function indexGeometry(){
  chunks=[]
  for(let start=0;start<data.length;start+=6*6144){
   let end=Math.min(data.length,start+6*6144)
   let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
   for(let j=start;j<end;j+=6)for(let a=0;a<3;a++){
    lo[a]=Math.min(lo[a],data[j+a]);hi[a]=Math.max(hi[a],data[j+a])
   }
   let center=V.add(lo,V.diff(hi,lo),.5)
   chunks.push({start:start/6,count:(end-start)/6,center,radius:Math.hypot(...V.diff(hi,center))})
  }
 }
 function upload(buffer){
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return data.length/6
 }
 let dynamicCount,waterCount,waterBuffer=gl.createBuffer()
 return function(first,s,ghost,xr=null){
 if(gl.isContextLost())return false
 if(xr){
  gl.useProgram(pg);gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(tint)
  gl.uniform1f(uniform('meters'),xr.meters)
  gl.uniformMatrix4fv(uniform('projection'),false,xr.camera.projection)
 }else{
 if(surface.width!==cv.width||surface.height!==cv.height){surface.width=cv.width;surface.height=cv.height}
 gl.viewport(0,0,surface.width,surface.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 }
 let sn=Math.sin(angle),cs=Math.cos(angle),sp=Math.sin(pitch),cp=Math.cos(pitch)
 let camera=xr?xr.camera:first?cameraFrame(s):{eye:[0,0,0],r:[cs,-sn,0],u:[-sp*sn,-sp*cs,cp],f:[sn*cp,cs*cp,sp]}
 for(let k of ['eye','r','u','f'])gl.uniform3fv(uniform(k),camera[k])
 gl.uniform2f(uniform('size'),W,H);gl.uniform4f(uniform('vars'),first?rideFocal():S,X-W/2,H/2-Y,+first)
 let detail=toy&&(!!inst||first||S>85)
 let changed=[kit(),night(),heat,selected,detail,first&&(!toy||!!xr)].join()
 let rebuild=old!==points||key!==changed
 if(rebuild){for(let pattern of patterns.values())pattern.rows.length=0
 old=points;key=changed;pools=[];data=[];stock(points,false,detail)
 for(const lane of extraRails(points))stock(lane,false,detail)
 if(first&&!toy){
  const dark=night()
  for(let tree of clearTrees(points))pine(tree,dark,(ps,col)=>{
   if(ps.length===3)cap(...ps,col)
   else quad(...ps,col)
  })
 }
 if(xr){
  if(first){
   const {origin,scale,layers,boxes}=sceneryModel()
   function polygon([face,color]){
    const v=face.map(q=>V.add(origin,q,scale))
    for(let i=2;i<v.length;i++)cap(v[0],v[i-1],v[i],color)
   }
   layers.forEach(polygon)
   for(const b of boxes)b.faces.forEach(polygon)
  }else{
   const {center:[x,y],span}=xr.table,h=span*.62
   quad([x-h,y-h,-.04],[x+h,y-h,-.04],[x+h,y+h,-.04],[x-h,y+h,-.04],'#55977e')
   for(let i=-9;i<=9;i++){
    const d=i*h/10,w=h*.001
    quad([x+d-w,y-h,-.03],[x+d+w,y-h,-.03],[x+d+w,y+h,-.03],[x+d-w,y+h,-.03],'#71ad94')
    quad([x-h,y+d-w,-.03],[x+h,y+d-w,-.03],[x+h,y+d+w,-.03],[x-h,y+d+w,-.03],'#71ad94')
   }
  }
 }
 indexGeometry();count=upload(base)}
 if(first){
  bind(base)
  for(let chunk of chunks)if(inLens(camera,...chunk.center,chunk.radius))gl.drawArrays(gl.TRIANGLES,chunk.start,chunk.count)
 }else drawBuffer(base,count)
 drawSockets(rebuild,first?camera:null)
 if(!xr?.second){
 data=[]
 previewPools=[]
 if(ghost){
  const preview=[plan?.anchor||tip,...ghost]
  stock(preview,true)
  for(const lane of extraRails(preview))stock(lane,true)
 }
 if(cars)vehicles(s,first,([p,f,r,u],train)=>{
 let q=(x,y,z)=>V.add(V.add(V.add(p,f,x),r,y),u,z)
 let paint=carPaint(train)
 if(kit()==='hanging'){
  // Twin bucket seats and shoulder restraints suspended from a wheel bogie.
  box(q,0,0,.525,.19,.244,.042,'#18394b')
  for(let k of [-1,1]){
   const y=.155*k
   for(let x of [-.123,.123])tube(q(x,k*.16,.59),q(x,k*.264,.59),.052,'#223448',8)
   tube(q(-.1,y,.54),q(-.1,y,.31),.037,'#354e64',6)
   box(q,-.114,y,.28,.044,.116,.154,paint)
   box(q,-.059,y,.282,.022,.091,.129,'#20354a')
   box(q,.005,y,.139,.137,.114,.046,paint)
   for(let side of [-1,1]){
    let v=y+side*.082
    tube(q(-.07,v,.39),q(.084,v,.319),.019,'#ffdf77')
    tube(q(.084,v,.319),q(.097,v,.19),.019,'#ffdf77')
   }
  }
  return
 }
 if(kit()==='single'){
  box(q,0,0,.118,.255,.138,.073,'#25243a')
  box(q,.025,0,.212,.211,.147,.056,paint)
  box(q,-.16,0,.327,.05,.134,.147,'#251f45')
  box(q,-.168,0,.481,.045,.087,.055,paint)
  for(let k of [-1,1]){
   tube(q(-.11,k*.09,.43),q(.125,k*.11,.32),.026,paint,6)
   tube(q(.125,k*.11,.32),q(.16,k*.11,.24),.024,paint,6)
   box(q,0,k*.155,.067,.226,.025,.089,'#443988')
   for(let j of [-1,1])tube(q(j*.146,k*.071,.073),q(j*.146,k*.129,.073),.06,'#171d2a',8)
  }
  return
 }
 if(kit()==='wood'){
  box(q,0,0,.17,.315,.266,.085,paint)
  box(q,-.208,0,.31,.049,.239,.144,'#633121')
  box(q,.264,0,.29,.05,.254,.104,paint)
  box(q,0,0,.258,.174,.206,.032,'#482a26')
  for(let k of [-1,1]){
   box(q,0,k*.245,.291,.305,.028,.089,paint)
   box(q,0,k*.274,.291,.302,.009,.019,'#ffd77b')
   for(let j of [-1,1])tube(q(j*.18,k*.186,.092),q(j*.18,k*.29,.092),.083,'#302828',8)
  }
  tube(q(.112,-.241,.375),q(.112,.241,.375),.023,'#f9cc74',6)
  return
 }
 box(q,0,0,.18,toy?.26:.325,.27,.115,paint)
 box(q,-.16,0,.35,.055,.23,.14,toy?'#883b22':'#193e56')
 if(toy){
 box(q,0,0,.28,.16,.19,.035,'#572a1a')
 for(let k of [-1,1])box(q,0,k*.235,.32,.235,.035,.064,'#ffb637')
 }
 tube(q(.18,-.24,.32),q(.18,.24,.32),.035,'#ffefcc')
 for(let k of [-1,1])for(let j of [-1,1])tube(q(.16*k,.2*j,.085),q(.16*k,.3*j,.085),.081,'#293249',7)
 },(p,w,col,a,part)=>{
  let cs=Math.cos(a),sn=Math.sin(a),ct=Math.cos(a*.79),st=Math.sin(a*.79)
  const q=(x,y,z)=>[p[0]+x*cs-(y*ct-z*st)*sn,p[1]+x*sn+(y*ct-z*st)*cs,p[2]+y*st+z*ct]
  if(part==='wheel'){
   tube(q(0,-w*.45,0),q(0,w*.45,0),w,col,10)
   tube(q(0,-w*.5,0),q(0,w*.5,0),w*.45,'#c1cdd2',8)
   for(let k of [-1,1])for(let j=0;j<10;j++){
    let edge=n=>q(w*Math.cos(n*TAU/10),k*w*.45,w*Math.sin(n*TAU/10))
    cap(q(0,k*w*.45,0),edge(j),edge(j+1),col)
   }
  }else if(part==='bar'){
   tube(q(0,-w,0),q(0,w,0),w*.16,col)
   for(let k of [-1,1])tube(q(0,k*w,0),q(-w*.65,k*w,-w*.5),w*.14,col)
  }else if(part==='seat'){
   box(q,0,0,0,w*.3,w,w*.78,col)
   box(q,w*.45,0,-w*.72,w*.66,w,w*.19,col)
  }else if(part==='body'){
   box(q,0,0,0,w*1.17,w,w*.31,col)
   for(let k of [-1,1])box(q,0,w*k,w*.31,w*1.12,w*.08,w*.29,col)
  }else box(q,0,0,0,w,w*.62,w*.54,col)
 })
 dynamicCount=upload(dynamic);waterCount=0
 if(pools.length||previewPools.length){
  // Blend after cars and rails with the opaque depth buffer still in place.
  data=[]
  for(let pool of [...pools,...previewPools])waterSurface(pool,ride?rideClock:0)
  waterCount=upload(waterBuffer)
 }
 }
 drawBuffer(dynamic,dynamicCount)
 if(waterCount){
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  gl.uniform1f(uniform('opacity'),.56)
  drawBuffer(waterBuffer,waterCount)
  gl.uniform1f(uniform('opacity'),1);gl.disable(gl.BLEND)
 }
 if(!xr)c.drawImage(surface,0,0,W,H);return true
 }
}
let gpu
function drawMesh(...args){
 try{
 if(gpu===undefined)gpu=makeRenderer()
 return gpu&&gpu(...args)
 }catch(err){console.warn('Using canvas track renderer',err);gpu=null;return false}
}
