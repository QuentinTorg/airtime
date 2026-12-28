// Parametric elements are sampled in their local frame. Pitch stays continuous through vertical.
const elements=['','Loop','Corkscrew','Barrel roll','Helix up','Helix down','Vertical drop','Immelmann','Dive loop','Zero-G roll','Airtime hill','S-bend','Half loop ↑','Half loop ↓','Jump','Crossover','Splash zone','Switch','Half roll','Half loop ↑','Half loop ↓']
const TAU=2*Math.PI
function shape(id,t){
 let a=t*TAU,e=t*t*(3-2*t),q=TAU*e,k=Math.sin(a),h=1-Math.cos(a),w=Math.sin(Math.PI*t)**2
 switch(id){
 case 1:return [3*t+1.72*k,e,1.65*h,0]
 case 2:return [6*t,-1.1*Math.sin(q),1.1*(1-Math.cos(q)),q]
 case 3:return [5*t,0,0,q]
 case 4:case 5:return [3*k,3*h,(id===4?1:-1)*3*e,.45*w]
 case 6:{
 let y=Math.PI/2
 if(t<.3)return [Math.sin(t/.3*y),0,Math.cos(t/.3*y)-1,0]
 if(t<.7)return [1,0,-1-(t-.3)*5,0]
 let b=(t-.7)/.3*y;return [2-Math.cos(b),0,-3-Math.sin(b),0]
 }
 case 7:case 8:{
 let u=id===7?t:1-t,v=Math.min(1,u/.65)*Math.PI,b=Math.max(0,(u-.65)/.35)
 return [2*Math.sin(v)-3*b,0,2*(1-Math.cos(v))-(id===8?4:0),-Math.PI*b*b*(3-2*b)]
 }
 case 12:case 13:{
 let u=id===12?t:1-t,v=Math.PI*u
 let m=Math.max(0,Math.min(1,(u-.1)/.8))
 return [2*Math.sin(v),0,2*(1-Math.cos(v))-(id===13?4:0),-Math.PI*m*m*(3-2*m)]
 }
 case 9:return [7*t,0,2*w,q]
 case 10:return [8*t,0,2.5*w,0]
 case 11:return [5*t,2*e,0,0]
 }
}
// Rotate the corkscrew and its rail frame together. Reconstruct bank in
// world coordinates so vertical entry does not flip the front-seat camera.
function tiltedScrew(p,mirror,power){
 let a=p[3],pitch=gradeAngle(p[4],stride(a)),c=Math.cos(pitch),s=Math.sin(pitch)
 const span=Math.abs(p[4])===3?6:6*stride(a),rise=p[4]===3?6:p[4]===-3?-6:3*p[4]
 const advance=Math.abs(p[4])===3?0:span
 const at=t=>{
  let [,y,z,q]=shape(2,t)
  return [advance*t-s*z,mirror*y,rise*t+c*z,mirror*q]
 }
 return Array.from({length:96},(_,i)=>{
  let t=(i+1)/96,[x,y,z,q]=at(t),b=at(t-.00001),d=at(t+.00001)
  let dx=d[0]-b[0],dy=d[1]-b[1],dz=d[2]-b[2]
  let yaw=Math.atan2(dy,dx),tilt=Math.atan2(dz,Math.hypot(dx,dy))
  // Transport the local lateral axis perpendicular to the actual tangent.
  let L=Math.hypot(advance,rise),ax=advance/L,az=rise/L
  let side=Math.atan2(dy,dx*ax+dz*az)
  let rx=-ax*Math.sin(side),ry=Math.cos(side),rz=-az*Math.sin(side)
  let bank=q+Math.atan2((rx*Math.cos(yaw)+ry*Math.sin(yaw))*Math.sin(tilt)-rz*Math.cos(tilt),ry*Math.cos(yaw)-rx*Math.sin(yaw))
  if(i===95){yaw=bank=0;tilt=pitch}
  return [p[0]+x*Math.cos(a)-y*Math.sin(a),p[1]+x*Math.sin(a)+y*Math.cos(a),p[2]+z,a+yaw,p[4],bank,power,tilt]
 })
}
function followsSlope(id){return id===2||id===3||id===9||id===18}
// Bend the zero-G hill in the plane of the approach. Its ends remain
// tangent to the selected grade, including on diagonal and vertical track.
function tiltedHill(p,mirror,power){
 const [,,,a,g]=p,step=stride(a),vertical=Math.abs(g)===3
 const pitch=gradeAngle(g,step),c=Math.cos(pitch),s=Math.sin(pitch)
 const span=vertical?0:7*step,rise=vertical?7*Math.sign(g):3.5*g
 return Array.from({length:96},(_,i)=>{
  const t=(i+1)/96,[,,h,roll]=shape(9,t)
  const x=span*t-s*h,dh=TAU*Math.sin(TAU*t)
  const tilt=pitch+Math.atan2(dh,Math.hypot(span,rise))
  return [p[0]+x*Math.cos(a),p[1]+x*Math.sin(a),p[2]+rise*t+c*h,a,g,i===95?0:mirror*roll,power,i===95?pitch:tilt]
 })
}
function specialArc(p,id,mirror=1,power=''){
 const base=rollBase(p)
 if(id===19||id===20){
  // Follow the circular arc without twisting. At the exit, reversing the
  // heading and flipping the bank represents the same continuous frame.
  const [x,y,z,a]=p,sign=id===19?1:-1,step=stride(a)
  return Array.from({length:64},(_,i)=>{
   if(i===63)return [x,y,z+sign*4,a+Math.PI,0,base?0:Math.PI,power,0]
   const t=(i+1)*Math.PI/64,m=2*step*Math.sin(t)
   return [x+m*Math.cos(a),y+m*Math.sin(a),z+sign*2*(1-Math.cos(t)),a,0,base,power,Math.atan2(sign*Math.sin(t),step*Math.cos(t))]
  })
 }
 const arc=uprightArc(p,id===18?3:id,mirror,power)
 if(id===18||base)for(const [i,q] of arc.entries()){
  q[5]=base+q[5]*(id===18?.5:1)
  if(i===arc.length-1)q[5]=id===18?(base?0:Math.PI):base
 }
 return arc
}
function uprightArc(p,id,mirror,power){
 if(id===9&&p[4])return tiltedHill(p,mirror,power)
 if(id===3&&p[4]){
  const [,,,a,g]=p,step=stride(a),vertical=Math.abs(g)===3
  const span=vertical?0:5*step,rise=vertical?5*Math.sign(g):2.5*g
  return Array.from({length:96},(_,i)=>{
   const t=(i+1)/96,bank=i===95?0:mirror*shape(3,t)[3]
   return [p[0]+span*t*Math.cos(a),p[1]+span*t*Math.sin(a),p[2]+rise*t,a,g,bank,power,gradeAngle(g,step)]
  })
 }
 if(id===2&&p[4])return tiltedScrew(p,mirror,power)
 let arc=[],a=p[3],n=id===4||id===5?144:96
 const initial=shape(id,0)
 for(let i=1;i<=n;i++){
  let t=i/n,[x,y,z,roll]=shape(id,t),u=shape(id,Math.max(0,t-.0001)),v=shape(id,Math.min(1,t+.0001))
  x-=initial[0];y*=mirror
  let dx=v[0]-u[0],dy=(v[1]-u[1])*mirror,dz=v[2]-u[2],heading=Math.atan2(dy,dx),tilt=Math.atan2(dz,Math.hypot(dx,dy))
  if(id===1||id===7||id===8||id===12||id===13){
   heading=0;tilt=Math.atan2(dz,dx)
   if(id===8||id===13)roll+=Math.PI
  }
  if(i===n){heading=(id===7||id===8||id===12||id===13)?Math.PI:0;tilt=roll=0}
  if(stride(a)>1){
   x*=Math.SQRT2;y*=Math.SQRT2
   tilt=Math.atan2(Math.sin(tilt),Math.SQRT2*Math.cos(tilt))
  }
  let pt=[p[0]+x*Math.cos(a)-y*Math.sin(a),p[1]+x*Math.sin(a)+y*Math.cos(a),p[2]+z,a+heading,0,roll*mirror,power,tilt]
  if(i===n)for(let j=0;j<3;j++)pt[j]=Math.round(pt[j]*1e6)/1e6
  arc.push(pt)
 }
 return arc
}
function mirrorPoint(p){const q=[p[0],p[1],p[2],p[3]+Math.PI,-p[4],-p[5],p[6],p[7]==null?undefined:-p[7],p[8],!p[9],...p.slice(10)];if(p.alt)q.alt=mirrorPoint(p.alt);return q}
function pieceArc(p,spec){
 let [d,g,b,unit,id]=spec
 if(id===17)return switchArc(p,d)
 if(id>=14&&id<=16)return stuntArc(p,spec)
 return id?specialArc(p,id,d||1,unit):extend(p,d,g,b*Math.PI/6,unit)
}
function route(t,reverse=false,check=false){
 let base=station(),ends=[[base.at(-1)],[mirrorPoint(base[0])]],ids=[[],[]]
 for(let i=0;i<t.length;i++)ids[t[i][5]?1:0].push(i)
 for(let k of [0,1])for(let i of ids[k]){
  let spec=t[i],branch=ends[k],last=branch.at(-1)
  if(spec[4]===14){
   if(k||last[4]===3&&spec[6]/10<=spec[0]*.16*9.81)return null
  }else if(spec[4]&&(last[4]&&!followsSlope(spec[4])||Math.abs(bankTrim(last))>1e-6||inverted(last)&&[15,16].includes(spec[4])))return null
  if(spec[4]===16&&last[2]>1.5)return null
  if(!spec[4]&&(Math.abs(last[4])===3||Math.abs(spec[1])===3)&&(spec[0]||last[4]*spec[1]<0))return null
  let arc=pieceArc(last,spec)
  for(let p of arc){p[8]=i;if(p.alt)p.alt[8]=i}
  branch.push(...arc)
 }
 let a=+reverse,b=1-a,src=reverse?base.map(mirrorPoint).reverse():base
 let path=ends[b].slice(1).reverse().map(mirrorPoint).concat(src,ends[a].slice(1))
 if(check){
  let prev=src.slice(),other=ends[b].slice(1).reverse().map(mirrorPoint)
  for(let side of [b,a]){
   prev=side===b?src.slice().reverse().map(mirrorPoint):other.concat(src)
   for(let i of ids[side]){
    let arc=pieceArc(prev.at(-1),t[i])
    if(obstruction(prev,arc))return null
    prev.push(...arc)
   }
  }
 }
 markCrossings(path)
 return path
}
function previewElement(id,sign=1,slope=plan?.element===id?plan.slope:tip[4]){
 if(id===17)return previewSwitch(sign)
 if(id>=14&&id<=16)return previewStunt(id,sign)
 showElement(elementProposal(id,sign,slope))
}
function elementProposal(id,sign,slope){
 let extra=[],specs=[],p=tip
 const g=followsSlope(id)?slope:0
 if(p[4]!==g||Math.abs(bankTrim(p))>1e-6){
  if((Math.abs(p[4])===3||Math.abs(g)===3)&&p[4]*g<0){
   extra.push(...extend(p,0,0));p=extra.at(-1);specs.push([0,0,0,''])
  }
  let arc=extend(p,0,g);extra.push(...arc);p=arc.at(-1);specs.push([0,g,0,''])
 }
 let arc=specialArc(p,id,sign,drive)
 extra.push(...arc);specs.push([sign,0,0,drive,id])
 const reason=obstruction(points,extra)
 const note=inverted(arc.at(-1))?'Exits inverted':inverted(tip)?'Exits upright':''
 return {pieces:specs,path:extra,element:id,sign,slope:g,note,reason}
}
function showElement(candidate){
 const dialog=$('#elementDialog')
 if(candidate.reason){
  if(plan||!dialog.open)say(candidate.reason)
  else $('#elementHint').textContent=candidate.path.some(p=>p[2]<.24)?'Climb higher first':candidate.reason
  return
 }
 $('#hint').hidden=true;dialog.close()
 plan=candidate;ui();fit()
}
// Keep each original instruction intact. Columns correspond to no twist,
// a twist inside the loop, and a twist on the adjoining straight.
const halfLoops=[[19,12,7],[20,13,8]]
function chooseHalfLoop(direction=inverted(tip)?1:0,column=0,sign=1){
 // Opening a group must still work if only one of its variants fits.
 let first
 for(const side of plan?[direction]:[direction,1-direction]){
  for(const i of new Set([column,0,1,2])){
   const option=elementProposal(halfLoops[side][i],sign,0)
   first??=option
   if(!option.reason)return showElement(option)
  }
 }
 showElement(first)
}
// Draw the rail frames used by the ride camera, with a wider gauge for small icons.
function trackIcon(id,slope=0,sign=1){
 const start=[0,0,0,0,slope,0,'',gradeAngle(slope)]
 const path=[start,...specialArc(start,id,sign)]
 const rails=path.filter((_,i)=>i%3===0).map(p=>{
  const side=basis(p)[1]
  return [-.48,.48].map(k=>{
   const [x,y,z]=V.add(p,side,k)
   return [x-.58*y,.22*x+.65*y-z,x*.58+y+.78*z]
  })
 })
 const xs=rails.flat().map(p=>p[0]),ys=rails.flat().map(p=>p[1])
 const l=Math.min(...xs),r=Math.max(...xs),u=Math.min(...ys),v=Math.max(...ys)
 const scale=Math.min(86/(r-l),46/(v-u))
 const xy=([x,y])=>[(50+(x-(l+r)/2)*scale).toFixed(1),(28+(y-(u+v)/2)*scale).toFixed(1)].join(',')
 const lines=[]
 function line(a,b,rail){
  lines.push({depth:a[2]+b[2],rail,d:'M'+xy(a)+'L'+xy(b)})
 }
 for(let i=0;i<rails.length;i++){
  const pair=rails[i]
  if(i%2===0)line(...pair,0)
  if(i)for(let k=0;k<2;k++)line(rails[i-1][k],pair[k],k+1)
 }
 const strokes=lines.sort((a,b)=>a.depth-b.depth).map(({d,rail})=>
  '<path d="'+d+'" class="rail'+rail+'"/>').join('')
 const [x,y]=xy(start).split(',')
 return '<svg class="trackIcon" aria-hidden="true" viewBox="0 0 100 56" fill="none" stroke-linecap="round">'+strokes+'<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="#0a9b80" stroke="white" stroke-width="1.3"/></svg>'
}
function twistOptions(id,sign){
 if(id===3||id===18){
  return '<div class="row twistOptions">'+[[18,'180°'],[3,'360°']].map(([piece,label])=>
   '<button class="'+(id===piece?'active':'')+'" aria-pressed="'+(id===piece)+'" onclick="previewElement('+piece+','+sign+','+plan.slope+')">'+trackIcon(piece,plan.slope,sign)+label+'</button>').join('')+'</div>'
 }
 const side=halfLoops.findIndex(row=>row.includes(id))
 if(side<0)return ''
 const column=halfLoops[side].indexOf(id)
 const direction=['↑ Up','↓ Down'].map((label,i)=>
  '<button class="'+(side===i?'active':'')+'" aria-pressed="'+(side===i)+'" onclick="chooseHalfLoop('+i+','+column+','+sign+')">'+label+'</button>'
 ).join('')
 const labels=[inverted(tip)?'Upright':'Invert','Twist during',side?'Twist before':'Twist after']
 const choices=halfLoops[side].map((piece,i)=>
  '<button class="'+(piece===id?'active':'')+'" aria-pressed="'+(piece===id)+'" onclick="previewElement('+piece+','+sign+')">'+trackIcon(piece,0,sign)+labels[i]+'</button>'
 ).join('')
 return '<div class="row loopDirection" role="group" aria-label="Half loop direction">'+direction+'</div>'+
  '<div class="row twistOptions" role="group" aria-label="Twist timing">'+choices+'</div>'
}
function catalog(){
 let html=''
 for(const id of [1,19,2,3,9]){
  const action=id===19?'chooseHalfLoop()':'previewElement('+id+')'
  const name=id===19?'Half loop':elements[id]
  html+='<button onclick="'+action+'">'+trackIcon(id,followsSlope(id)?tip[4]:0)+name+'</button>'
 }
 const [jump,splash]=stuntCards()
 html+=jump+'<button onclick="previewSwitch()"><svg aria-hidden="true" viewBox="0 0 100 50" stroke-width="5" fill="none" stroke-linecap="round"><path d="M6 25 C25 25 25 8 50 8 S75 25 94 25" stroke="currentColor"/><path d="M6 25 C25 25 25 42 50 42 S75 25 94 25" stroke="#ff8848"/></svg>Switch</button>'+splash
 $('#elementList').innerHTML=html;$('#elementHint').textContent='';$('#elementDialog').showModal()
}

// A paired turnout has one grid exit. Mirrored lanes have identical distance,
// height and resistance, so either route uses the same longitudinal solution.
const switchStyles=['Compact','Wide','Twin roll']
function switchArc(start,style){
 const [x,y,z,a]=start,span=style===1?8:14,n=span*8
 const scale=stride(a),run=style===1?4:5,width=style===1?1:1.65
 return Array.from({length:n},(_,i)=>{
  const m=(i+1)/8,u=Math.min(1,m/run,(span-m)/run)
  const lateral=width*u*u*(3-2*u),yaw=Math.atan((m<span/2?1:-1)*width*6*u*(1-u)/run)
  const t=Math.max(0,Math.min(1,(m-4)/6))
  const roll=style===3&&t<1?TAU*t*t*(3-2*t):0
  function lane(k){
   const p=[x+scale*(m*Math.cos(a)-k*lateral*Math.sin(a)),y+scale*(m*Math.sin(a)+k*lateral*Math.cos(a)),z,a+k*yaw,0,rollBase(start)+k*roll,'']
   if(roll)p[7]=0
   p[10]='switch'
   return p
  }
  const p=lane(-1)
  p.alt=lane(1)
  return p
 })
}
function previewSwitch(style=1){
 const lead=tip[4]||Math.abs(bankTrim(tip))>1e-6?extend(tip,0,0):[],pieces=lead.length?[[0,0,0,'']]:[]
 const path=lead.concat(switchArc(lead.at(-1)||tip,style))
 const reason=obstruction(points,path)
 if(reason){if(plan)say(reason);else $('#elementHint').textContent=reason;return}
 pieces.push([style,0,0,'',17])
 $('#elementDialog').close()
 plan={element:17,sign:style,pieces,path,note:'Alternates after each train'}
 ui();fit()
}
function switchOptions(style){
 return '<div class="row">'+switchStyles.map((name,i)=>'<button class="'+(style===i+1?'active':'')+'" aria-pressed="'+(style===i+1)+'" onclick="previewSwitch('+(i+1)+')">'+name+'</button>').join('')+'</div>'
}
