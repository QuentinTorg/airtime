// Cardinal and diagonal straights both end on the construction lattice.
function stride(a){return Math.abs(Math.sin(2*a))>.5?Math.SQRT2:1}
function gradeAngle(g,step=1){return Math.abs(g)===3?Math.sign(g)*Math.PI/2:Math.atan(g/(2*step))}
function verticalArc(p,g,bank,drive){
 const [x,y,z,a,h]=p,sign=Math.sign(g||h),straight=g===h
 const span=straight?0:stride(a)*(Math.abs(h)===2||Math.abs(g)===2?1:2)
 const rise=sign*(straight?1:2)+(straight?0:(Math.abs(h)===3?g:h)/4),start=gradeAngle(h,stride(a)),end=gradeAngle(g,stride(a))
 // Cubic tangent handles give a smooth pull-in and pull-out, including from level.
 const k=.5523*Math.abs(rise),x1=k*Math.cos(start),x2=span-k*Math.cos(end)
 const z1=k*Math.sin(start),z2=rise-k*Math.sin(end),n=straight?8:32
 return Array.from({length:n},(_,i)=>{
  let t=(i+1)/n,u=1-t
  let pos=(b,c,d)=>3*u*u*t*b+3*u*t*t*c+t*t*t*d
  let vel=(b,c,d)=>u*u*b+2*u*t*(c-b)+t*t*(d-c)
  let l=straight?0:pos(x1,x2,span),v=straight?t*rise:pos(z1,z2,rise)
  let pitch=straight?start:Math.atan2(vel(z1,z2,rise),vel(x1,x2,span))
  return [x+l*Math.cos(a),y+l*Math.sin(a),z+v,a,g,p[5]+(bank-p[5])*t*t*(3-2*t),drive,pitch]
 })
}
// A regular bank is a trim around the current rider orientation.
function inverted(p){return Math.cos(p[5]||0)<0}
function rollBase(p){return inverted(p)?Math.sign(p[5])*Math.PI:0}
function bankTrim(p){return (p[5]||0)-rollBase(p)}
function extend(t,d,g,bank=0,drive=''){
 bank+=rollBase(t)
 const [x,y,z,a,h]=t
 if(Math.abs(h)===3||Math.abs(g)===3)return verticalArc(t,g,bank,drive)
 const wide=Math.abs(d)===4,diagonal=Math.abs(d)===3,scale=stride(a)
 const r=wide||Math.abs(d)===1?3:1,k=Math.sign(d),n=diagonal?24:d?r*16:8
 const finish=a+k*Math.PI/4,len=diagonal?3:d?r*2:1
 // Original broad curves retain their old rise. New gentle ones rise 10 m per quarter.
 const rate=v=>wide&&Math.abs(v)===1?v*5/12:v/2
 return Array.from({length:n},(_,i)=>{
  const u=(i+1)/n,blend=u*u*(3-2*u),integral=u*u*u*(1-u/2)
  let b=a+k*u*Math.PI/2,dx,dy
  if(diagonal){
   let leg=(f)=>[Math.cos(f)*stride(f),Math.sin(f)*stride(f)]
   let m=leg(a),q=leg(finish)
   dx=u*(2-u)*m[0]+u*u*q[0];dy=u*(2-u)*m[1]+u*u*q[1]
   b=a+Math.atan2(k*u*stride(finish)*Math.SQRT1_2,(1-u)*scale+u*stride(finish)*Math.SQRT1_2)
  }else{
   dx=scale*(d?k*r*(Math.sin(b)-Math.sin(a)):u*Math.cos(a))
   dy=scale*(d?k*r*(Math.cos(a)-Math.cos(b)):u*Math.sin(a))
  }
  let height=len*(rate(h)*u+(rate(g)-rate(h))*integral)
  let grade=h+(g-h)*blend
  if(wide||diagonal||scale>1){
   // Match tangent grades at both joins while keeping a fixed endpoint height.
   const speed=diagonal?Math.hypot(2*((1-u)*scale+u*stride(finish)*Math.SQRT1_2),2*u*stride(finish)*Math.SQRT1_2):d?scale*r*Math.PI/2:scale
   // A diagonal tile is longer but rises by the same amount. Use the
   // true slope at each join so a run of equal grades stays a straight line.
   const m0=(diagonal?2:speed/scale)*h/2-len*rate(h)
   const m1=(diagonal?2:speed/scale)*g/2-len*rate(g)
   height+=u*(1-u)*(m0*(1-u)-m1*u)
   grade=2*(len*(rate(h)+(rate(g)-rate(h))*blend)+m0*(1-u)*(1-3*u)+m1*u*(3*u-2))/speed
   // Ease out of a steep descent early when the player selects regular.
   // A 13 m transition plus the 1 m straight run-out stays on the height grid.
   if(wide&&h===2*g&&Math.abs(g)===1){
    height-=g*blend
    grade-=12*g*u*(1-u)/speed
   }
   if(i===n-1)grade=g
  }
  const sample=[x+dx,y+dy,z+height,b,grade,t[5]+(bank-t[5])*blend,drive]
  if(i===n-1&&stride(b)>1&&g){
   sample[7]=gradeAngle(g,stride(b))
   sample[10]='slope'
  }
  return sample
 })
}
function crosses(p,q){
 return Math.abs(p[2]-q[2])<.02&&!p[4]&&!q[4]&&!p[5]&&!q[5]&&
  p[6]!=='station'&&q[6]!=='station'&&(!p[10]||p[10]==='cross')&&(!q[10]||q[10]==='cross')&&
  !p[7]&&!q[7]&&Math.abs(Math.cos(p[3]-q[3]))<.1
}
// Recompute crossing zones from the current rails, including after trim or undo.
// Bucket nearby samples so long layouts don't require an all-pairs scan.
function markCrossings(path){
 const cells=new Map()
 for(let i=0;i<path.length;i++){
  const p=path[i]
  if(p[4]||p[5]||p[7]||p[10]||p[6]==='station')continue
  const x=Math.floor(p[0]),y=Math.floor(p[1])
  for(let u=x-1;u<=x+1;u++)for(let v=y-1;v<=y+1;v++){
   const bucket=cells.get(u+','+v)
   if(!bucket)continue
   for(const j of bucket){
    const q=path[j]
    if(i-j>6&&Math.abs(p[0]-q[0])<.58&&Math.abs(p[1]-q[1])<.58&&
       (p[0]-q[0])**2+(p[1]-q[1])**2<.58**2&&crosses(p,q))p[10]=q[10]='cross'
   }
  }
  const key=x+','+y
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push(i)
 }
}
function obstruction(existingPoints,nextPoints){
 // Check all combinations independently to preserve distance along each lane.
 const old=existingPoints.some(p=>p.alt),fresh=nextPoints.some(p=>p.alt)
 const reason=checkLane(existingPoints,nextPoints)
 if(reason||!old&&!fresh)return reason
 const other=ps=>ps.map(p=>p.alt||p)
 const prev=old?other(existingPoints):existingPoints
 return (old&&checkLane(prev,nextPoints))||(fresh&&(checkLane(existingPoints,other(nextPoints))||checkLane(prev,other(nextPoints))))||''
}
function checkLane(existingPoints,nextPoints){
 if(!existingPoints.length||!nextPoints.length)return ''
 const tip=existingPoints[existingPoints.length-1], end=nextPoints[nextPoints.length-1]
 if(nextPoints.some(p=>p[2]<.24)||end[2]<.24+(end[4]===-3?2:Math.max(0,-end[4]/4)))return 'Too low to level out safely.'
 if(nextPoints.some(p=>p[2]<.85&&Math.cos(p[5]||0)*Math.cos(p[7]??gradeAngle(p[4]))<-.5))return 'Climb higher for rider clearance.'
 const start=existingPoints[0], near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6&&Math.abs(a[2]-b[2])<1e-6
 const aligned=p=>Math.cos(p[3]-start[3])>1-1e-6&&Math.abs(p[4]-start[4])<1e-6&&Math.cos((p[5]||0)-(start[5]||0))>1-1e-6
 if(near(tip,start)&&aligned(tip)&&existingPoints.length>1)return 'Track already joins the station.'
 const endsAtStation=near(end,start)&&aligned(end)
 const oldDistance=new Array(existingPoints.length).fill(0)
 for(let j=existingPoints.length-2;j>=0;j--)oldDistance[j]=oldDistance[j+1]+Math.hypot(existingPoints[j+1][0]-existingPoints[j][0],existingPoints[j+1][1]-existingPoints[j][1],existingPoints[j+1][2]-existingPoints[j][2])
 let newDistance=0, previous=tip
 for(const p of nextPoints){
  newDistance+=Math.hypot(p[0]-previous[0],p[1]-previous[1],p[2]-previous[2]);previous=p
  for(let j=0;j<existingPoints.length;j++){
   const q=existingPoints[j], dx=p[0]-q[0],dy=p[1]-q[1]
   if(dx*dx+dy*dy>=.58*.58||Math.abs(p[2]-q[2])>=.75)continue
   if(newDistance+oldDistance[j]<1.1)continue
   if(crosses(p,q))continue
   // Only the incoming side of a correctly aligned station join is exempt.
   // This also permits a straight approach that stops just before the station.
   const px=(p[0]-start[0])*Math.cos(start[3])+(p[1]-start[1])*Math.sin(start[3])
   const py=-(p[0]-start[0])*Math.sin(start[3])+(p[1]-start[1])*Math.cos(start[3])
   const qx=(q[0]-start[0])*Math.cos(start[3])+(q[1]-start[1])*Math.sin(start[3])
   if(j<8&&px<=1e-6&&qx>=-1e-6&&Math.abs(py)<.58&&Math.cos(p[3]-start[3])>.85&&(endsAtStation||aligned(end)))continue
   return 'Track is too close to an existing section.'
  }
 }
 return ''
}

// Group the second rails separately so no renderer draws a chord between forks.
const laneCache=new WeakMap()
function extraRails(path){
 if(laneCache.has(path))return laneCache.get(path)
 const lanes=[]
 for(let i=0;i<path.length;i++){
  const p=path[i]
  if(!p.alt)continue
  const lane=[]
  if(!p[9]&&i)lane.push(path[i-1].slice())
  do{lane.push(path[i++].alt)}while(path[i]?.alt&&path[i][8]===p[8])
  if(p[9]&&path[i])lane.push(path[i].slice())
  lane.layout=path
  lane.offset=i-lane.length+(p[9]?1:0)
  lanes.push(lane)
  i--
 }
 laneCache.set(path,lanes)
 return lanes
}
function allRails(path){
 const extra=extraRails(path)
 return extra.length?path.concat(...extra):path
}
