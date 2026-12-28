// Parametric elements are sampled in their local frame. Pitch stays continuous through vertical.
const elements=['','Loop','Corkscrew','Barrel roll','Helix up','Helix down','Vertical drop','Immelmann','Dive loop','Zero-G roll','Airtime hill','S-bend','Half loop ↑','Half loop ↓','Jump','Crossover','Splash zone']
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
function followsSlope(id){return id===2||id===3}
function specialArc(p,id,mirror=1,power=''){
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
function mirrorPoint(p){return [p[0],p[1],p[2],p[3]+Math.PI,-p[4],-p[5],p[6],p[7]==null?undefined:-p[7],p[8],!p[9],...p.slice(10)]}
function pieceArc(p,spec){
 let [d,g,b,unit,id]=spec
 if(id>=14)return stuntArc(p,spec)
 return id?specialArc(p,id,d||1,unit):extend(p,d,g,b*Math.PI/6,unit)
}
function route(t,reverse=false,check=false){
 let base=station(),ends=[[base.at(-1)],[mirrorPoint(base[0])]],ids=[[],[]]
 for(let i=0;i<t.length;i++)ids[t[i][5]?1:0].push(i)
 for(let k of [0,1])for(let i of ids[k]){
  let spec=t[i],branch=ends[k],last=branch.at(-1)
  if(spec[4]===14){
   if(k||last[4]===3&&spec[6]/10<=spec[0]*.16*9.81)return null
  }else if(spec[4]&&(last[4]&&!followsSlope(spec[4])||last[5]))return null
  if(spec[4]===16&&last[2]>1.5)return null
  if(!spec[4]&&(Math.abs(last[4])===3||Math.abs(spec[1])===3)&&(spec[0]||last[4]*spec[1]<0))return null
  let arc=pieceArc(last,spec)
  for(let p of arc)p[8]=i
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
 if(id>=14)return previewStunt(id,sign)
 let extra=[],specs=[],p=tip
 const g=followsSlope(id)?slope:0
 if(p[4]!==g||p[5]){
  if((Math.abs(p[4])===3||Math.abs(g)===3)&&p[4]*g<0){
   extra.push(...extend(p,0,0));p=extra.at(-1);specs.push([0,0,0,''])
  }
  let arc=extend(p,0,g);extra.push(...arc);p=arc.at(-1);specs.push([0,g,0,''])
 }
 let arc=specialArc(p,id,sign,drive)
 extra.push(...arc);specs.push([sign,0,0,drive,id])
 let reason=obstruction(points,extra)
 if(reason){if(plan){say(reason);return}$('#elementHint').textContent=extra.some(p=>p[2]<.24)?'Climb higher first':reason;return}
 $('#elementDialog').close()
 plan={pieces:specs,path:extra,element:id,sign,slope:g};ui();fit()
}
function catalog(){
 let html=stuntCards()
 for(let i of [1,12,13,2,3,9,7,8]){
 let path=specialArc([0,0,0,0,followsSlope(i)?tip[4]:0,0,''],i)
 let pts=[[0,0],...path.map(p=>[p[0]-.36*p[1],.2*p[0]+.44*p[1]-p[2]])]
 let xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),l=Math.min(...xs),r=Math.max(...xs),u=Math.min(...ys),v=Math.max(...ys),s=Math.min(80/(r-l),40/(v-u))
 let xy=pts.map(([x,y])=>[50+(x-(l+r)/2)*s,25+(y-(u+v)/2)*s])
 let d='M'+xy.map(p=>p.map(n=>n.toFixed(1)).join(',')).join('L')
 html+='<button onclick="previewElement('+i+')"><svg viewBox="0 0 100 50" fill="none" stroke-linecap="round"><path d="'+d+'" stroke="currentColor" stroke-width="5"/><path d="'+d+'" stroke="#ff8848" stroke-width="2"/><circle cx="'+xy[0][0]+'" cy="'+xy[0][1]+'" r="4" fill="#0cbaa3"/></svg>'+elements[i]+'</button>'
 }
 $('#elementList').innerHTML=html;$('#elementHint').textContent='';$('#elementDialog').showModal()
}
