// The takeoff speed is stored in tenths of a metre per second. A gap is
// sampled like a rail for camera motion, but has no beams, wheelsounds or load.
function stuntArc(p,spec){
 const [size,,,,id,,speed]=spec,a=p[3],step=stride(a),path=[]
 function put(x,z,m,kind){
  const q=[p[0]+x*Math.cos(a),p[1]+x*Math.sin(a),z,a,0,0,'',Math.atan(m)]
  q[10]=kind;path.push(q);return q
 }
 if(id===14){
  const time=size*.16,angle=gradeAngle(p[4],step),vx=speed*.1*Math.cos(angle),vz=speed*.1*Math.sin(angle)
  const gap=vx*time/4,land=p[2]+(vz*time-4.905*time*time)/4,vy=vz-9.81*time
  const vertical=Math.abs(p[4])===3,tilt=Math.atan2(vy,vx)
  const count=Math.min(112,Math.max(12,Math.ceil(speed*time/5)))
  for(let i=1;i<=count;i++){
   let t=time*i/count,q=put(vx*t/4,p[2]+(vz*t-4.905*t*t)/4,(vz-9.81*t)/vx,'air')
   q[5]=p[5];q[11]=speed/10;q[12]=time
  }
  // The catch starts exactly at the flight tangent. A cubic eases the far
  // end onto the lattice, preserving the nearest ordinary exit grade.
  const grade=vertical?p[4]:Math.max(-2,Math.min(2,Math.round(2*vy/vx)))
  const dx=vertical?0:Math.ceil((gap+1.2)/step)*step-gap
  const nominal=vertical?Math.sign(grade)*1.5:dx*(Math.max(-1.6,Math.min(1.6,vy/vx))+grade/2)/2
  const end=vertical?Math.round((land+nominal)*2)/2:Math.max(grade===-1?.75:grade===-2?1:grade===0?.5:.25,Math.round((land+nominal-grade/4)*2)/2+grade/4)
  const k=Math.hypot(dx,end-land)/3,exit=gradeAngle(grade,step)
  const x1=k*Math.cos(tilt),x2=dx-k*Math.cos(exit),z1=k*Math.sin(tilt),z2=end-land-k*Math.sin(exit)
  for(let i=1;i<=24;i++){
   let t=i/24,u=1-t
   let pos=(b,c,d)=>3*u*u*t*b+3*u*t*t*c+t*t*t*d
   let vel=(b,c,d)=>u*u*b+2*u*t*(c-b)+t*t*(d-c)
   let q=put(gap+pos(x1,x2,dx),land+pos(z1,z2,end-land),0,'catch')
   q[7]=Math.atan2(vel(z1,z2,end-land),vel(x1,x2,dx))
   q[4]=grade;q[5]=rollBase(p)+bankTrim(p)*u*u*(1+2*t)
  }
 }else if(id===15){
  for(let i=1;i<=16;i++)put(step*i/8,p[2],0,'cross')
 }else{
  for(let i=1;i<=48;i++){
   let x=i/8,t=Math.min(1,x/2,(6-x)/2),depth=p[2]-.25
   put(step*x,p[2]-depth*t*t*(3-2*t),Math.sign(x-3)*3*t*(1-t)*depth/step,i>=16&&i<=32?'water':'shore')
  }
 }
 return path
}
function previewStunt(id,size=1){
 function fail(msg){if(plan)say(msg);else $('#elementHint').textContent=msg}
 let speed=0,flightRun
 if(id===14){
  if(backwards)return fail('Build jumps from the forward end')
  if(size<1||size>20)return
  const run=plan?.flightRun||simulate(points.slice(points.findIndex(p=>p[6]==='station')),false,cars,toy,profile(),false)
  if(run.status!=='end'||run.frames.at(-1).v<4)return fail('Add a launch before the jump')
  flightRun=run
  speed=Math.min(1500,Math.round(run.frames.at(-1).v*10))
  if(tip[4]===3&&speed/10<=size*.16*9.81)return fail('Catch before the train falls back')
 }else{
  size=1
  if(inverted(tip))return fail('Half roll upright first')
  if(tip[4]||tip[5])return fail('Level and unbank first')
  if(id===16&&tip[2]>1.5)return fail('Drop to 6 m or lower')
 }
 let spec=[size,0,0,'',id,0,speed],path=stuntArc(tip,spec)
 let reason=obstruction(points,path)
 if(reason)return fail(path.some(p=>p[2]<.24)?'Climb higher or shorten the jump':reason)
 $('#elementDialog').close()
 plan={pieces:[spec],path,element:id,sign:size}
 if(id===14){
  plan.flightRun=flightRun
  let distance=0,prev=tip
  for(let q of path){if(q[10]!=='air')break;distance+=4*Math.hypot(q[0]-prev[0],q[1]-prev[1],q[2]-prev[2]);prev=q}
  plan.note=distance.toFixed(1)+' m gap · '+Math.round(speed*.36)+' km/h'
 }
 ui();fit()
}
function stuntCards(){
 return ['M6 39L24 30M76 30L94 39M24 30Q50 -7 76 30','M5 9C25 9 18 39 50 39S75 9 95 9'].map((d,i)=>
 '<button onclick="previewStunt('+(14+2*i)+')"><svg aria-hidden="true" viewBox="0 0 100 50" stroke-linecap="round" fill="none"><path d="'+d+'" stroke="currentColor" stroke-width="5" '+(!i?'stroke-dasharray="17 5 2 5 2 5 2 5 2 5 2 5 2 5 2 5 2 5 20"':'')+'/><path d="'+['M6 39L24 30M76 30L94 39','M24 31q6 -6 13 0t13 0t13 0t13 0'][i]+'" stroke="'+(i?'#13bdeb':'#ff8848')+'" stroke-width="4"/></svg>'+elements[14+2*i]+'</button>').join('')
}

// A test is a replayable timetable. Each departure reuses the same single
// train solution. Evaluate contacts at simulation ticks, even during fast play.
function frameAt(t){
 const raw=ride.raw
 if(t>=raw.seconds)return raw.frames.at(-1)
 return raw.frames[Math.max(0,Math.min(raw.frames.length-1,Math.round(t*60)))]
}
function carPosition(s,i){
 let m=s-i*(profile().spacing)
 if(m<0&&simClosed)m+=lengths.at(-1)
 return m
}
function contactBetween(start,delay){
 const raw=ride.raw,spacing=profile().spacing
 const crossing=ride.hasCross
 for(let k=0;k<raw.frames.length;k++){
  const f=raw.frames[k],t=f.t+delay

   if(t-start>raw.seconds&&raw.status!=='stall')break
   const g=frameAt(t-start)
   let delta=Math.abs(g.s-f.s)
   if(simClosed)delta=Math.min(delta,Math.abs(raw.length-delta))
   if(delta<(cars-1)*spacing+(spacing-.24)){
    if(!ride.passes.some(p=>f.s>=p.lo&&f.s<=p.hi+cars*spacing||g.s>=p.lo&&g.s<=p.hi+cars*spacing)||simClosed&&Math.abs(g.s-f.s)>raw.length/2)return {t,start,delay,point:atDistance(f.s)}
    const point=switchContact(start,delay,t,g.s,f.s)
    if(point)return {t,start,delay,point}
   }
   if(!crossing||!ride.crossings.some(m=>(f.s>=m-4&&f.s<=m+24)||(g.s>=m-4&&g.s<=m+24)))continue
   let a=atDistance(f.s),b=atDistance(g.s)
   // The noses may already be several cars beyond a crossing.
   if(Math.hypot(a[0]-b[0],a[1]-b[1])>2*(cars-1)*spacing/4+.6)continue
   for(let i=0;i<cars;i++){
    let m=carPosition(f.s,i)
    if(m<0)continue
    let u=atDistance(m)
    for(let j=0;j<cars;j++){
     let n=carPosition(g.s,j)
     if(n<0)continue
     let v=atDistance(n)
     if(Math.abs(u[2]-v[2])<.45&&Math.hypot(u[0]-v[0],u[1]-v[1])<.6){
      return {t,start,delay,point:u}
     }
    }
   }
 }
}
// A crash removes only its participants. Resolve potential contacts in time
// order so a wreck cannot trigger another collision later on the course.
function timetable(){
 const raw=ride.raw,stops=new Map()
 ride.crashes=[]
 // Removing a crashed train can change who gets the next lane.
 while(true){
  const events=[]
  scheduleSwitches(stops)
  for(let i=1;i<ride.starts.length;i++)for(let j=0;j<i;j++){
   if(stops.has(ride.starts[i])||stops.has(ride.starts[j]))continue
   let event=contactBetween(ride.starts[j],ride.starts[i])
   if(event)events.push(event)
  }
  if(!events.length)break
  const event=events.sort((a,b)=>a.t-b.t)[0]
  stops.set(event.start,event.t);stops.set(event.delay,event.t)
  ride.crashes.push(event)
 }
 ride.stops=stops
 ride.hit=ride.crashes[0]?.t??Infinity
 ride.contact=ride.crashes.at(-1)?.point
 const survivors=ride.starts.filter(start=>!stops.has(start))
 ride.status=survivors.length?raw.status:'collision'
 ride.seconds=Math.max(...ride.starts.map(start=>stops.has(start)?stops.get(start)+breakupTime:start+ride.duration))
 const frames=[]
 for(let k=0;k<=Math.ceil(ride.seconds*60);k++){
  const t=k/60
  let focus=focusAt(t),start=ride.starts[focus],hit=stops.get(start)??Infinity
  let f=frameAt(Math.min(t,hit)-start),dt=t-start-raw.seconds
  if(t>=hit)f={...f,drive:'',v:0,g:0,l:0}
  else if(dt>0&&ride.exit){
   let e=ride.exit,w=e.v*e.axis[2]-9.81*dt
   f={...f,drive:'air',v:Math.hypot(e.horizontal,w),g:0,l:0}
   if(dt>=e.fall)f={...f,drive:'',v:0,impact:dt-e.fall}
  }
  for(let event of ride.crashes)if(t>=event.t&&t-event.t<1)f={...f,impact:t-event.t}
  frames.push(f)
 }
 ride.audioFrames=frames
 // Keep the full track report when any train completes the course.
 let last=survivors.length?raw.seconds:Math.max(...ride.starts.map(start=>stops.get(start)-start))
 ride.frames=survivors.length?raw.frames:raw.frames.slice(0,Math.round(last*60)+1)
 ride.stopDistance=survivors.length?raw.stopDistance:ride.frames.at(-1).s
 ride.travelled=ride.top=ride.peak=ride.lateral=0
 let previous=ride.frames[0].s
 for(let f of ride.frames){
  ride.travelled+=Math.abs(f.s-previous);previous=f.s
  ride.top=Math.max(ride.top,Math.abs(f.v));ride.peak=Math.max(ride.peak,f.g);ride.lateral=Math.max(ride.lateral,Math.abs(f.l))
 }
 ride.stats=measure({...ride,seconds:ride.frames.at(-1).t})
 $('#scrub').max=Math.ceil(ride.seconds*100)/100
}
function focusAt(t){
 const active=ride.starts.findIndex(start=>start<=t&&t<(ride.stops.get(start)??start+ride.duration))
 if(active>=0)return active
 // When all cars have wrecked, hold the camera at the last impact.
 return Math.max(0,ride.starts.findLastIndex(start=>start<=t))
}
const breakupTime=2.15
function prepareTrains(){
 ride.raw={...ride}
 ride.passes=switchPasses()
 ride.starts=[0];ride.duration=ride.seconds;ride.hasCross=points.some(p=>p[10]==='cross')
 ride.crossings=[]
 for(let i=1;i<points.length;i++)if(points[i][10]==='cross'&&points[i-1][10]!=='cross')ride.crossings.push(lengths[i-1])
 ride.bounds=[]
 if(ride.rearOverrun)ride.bounds.push(pointFrame(-ride.rearOverrun)[0])
 if(ride.overrun)ride.bounds.push(pointFrame(ride.length+ride.overrun)[0])
 if(ride.status==='end'||ride.status==='miss'){
  const f=ride.frames.at(-1),v=Math.max(.5,f.v),[p,axis,right,up]=pointFrame(f.s)
  const vz=axis[2]*v,fall=(vz+Math.sqrt(vz*vz+78.48*p[2]))/9.81
  ride.exit={v,axis,right,up,p,fall,horizontal:v*Math.hypot(axis[0],axis[1])}
  ride.duration+=fall+Math.min(4,(cars-1)*(profile().spacing)/v)+breakupTime
  for(let t of [0,fall/2,fall])ride.bounds.push(flying(t)[0])
 }
 timetable()
}
function dispatchTrain(){
 if(!ride||rideClock>=ride.seconds)return
 const spacing=((cars-1)*(profile().spacing)+2.9)/6
 ride.starts=ride.starts.filter(t=>t<=rideClock+.001)
 if(ride.starts.length>=6)return
 const delay=Math.max(rideClock,ride.starts.at(-1)+spacing)
 ride.starts.push(delay)
 timetable()
 if(delay>rideClock+.1)say('Queued · Station clearing')
 if(analysisOpen)toggleAnalysis()
 showFrame();if(!paused)play()
}
function flying(t){
 let {v,axis,p}=ride.exit
 let q=V.add(p,axis,v*t/4);q[2]-=9.81*t*t/8
 // A vertical launch falls tail-first. The velocity reverses at the apex,
 // but there is no rotation to turn the cars (or the rider) upside down.
 if(ride.exit.horizontal<1e-6)return [q,axis,ride.exit.right,ride.exit.up]
 let f=V.unit(V.add(axis,[0,0,-9.81*t/v]))
 let r=V.unit(V.cross([0,0,1],f))
 if(Math.hypot(...r)<.5)r=basis(points[indexAt(ride.raw.stopDistance)])[1]
 return [q,f,r,V.cross(f,r)]
}
function carPose(t,i,train=ride.focus){
 const raw=ride.raw,f=frameAt(t)
 let s=f.s
 if(ride.exit&&t>=raw.seconds){
  const dt=t-raw.seconds-i*Math.min(4/Math.max(1,cars-1),(profile().spacing)/ride.exit.v)
  if(dt>=0){
   if(dt>=ride.exit.fall)return {wreck:flying(ride.exit.fall)[0],age:dt-ride.exit.fall}
   return {pose:flying(dt)}
  }
  s+=ride.exit.v*(t-raw.seconds)
 }else if(t>raw.seconds&&raw.status!=='stall')return null
 let m=carPosition(s,i)
 if(m<0&&!ride.rearOverrun)return null
 return {pose:pointFrame(m,train,ride.starts[train]+t),water:points[indexAt(m)][10]==='water'}
}
function vehicles(s,first,car,fragment){
 if(!ride){
  if(first)return
  for(let i=0;i<cars;i++){
   let m=s-i*(profile().spacing)
   if(m<0&&match(tip))m+=lengths.at(-1)
   if(m>=0)car(pointFrame(m),0)
  }
  return
 }
 for(let [train,start] of ride.starts.entries()){
  let hit=ride.stops.get(start)??Infinity,time=Math.min(rideClock,hit)-start
  if(time<0||rideClock>=hit+breakupTime)continue
  for(let i=0;i<cars;i++){
   let state=carPose(time,i,train)
   if(!state)continue
   let {pose,water,wreck,age}=state
   if(pose&&rideClock>=hit){wreck=pose[0];age=rideClock-hit}
   if(wreck){
    breakCar(pose||flying(ride.exit.fall),train,i,age,car,fragment)
    continue
   }
   if(!first||train!==ride.focus||view===3||view===2&&i!==cars-1)car(pose,train)
   if(water){
    let [p,f,r]=pose
    // The bow throws a little spray ahead of the leading wheels.
    if(!i)for(let j=0;j<28;j++){
     let u=(time*2.8+j*.618)%1
     let q=V.add(V.add(p,r,(j%2?1:-1)*(.27+u*.6)),f,.38+u*(.28+j%5*.1))
     q[2]+=lakeHeight+u*(1-u)*(.85+j%4*.23)
     fragment(q,.009+j%3*.004,j%3?'#e3ffff':'#76e3ef',u*5)
    }
    for(let j=0;j<30;j++){
     let u=(time*2.2+j*.618)%1,q=V.add(V.add(p,r,(j%2?1:-1)*(.27+u*(.5+.12*(j%5)))),f,-u*.9)
     q[2]+=lakeHeight+u*(1-u)*(1.5+j%5*.63)
     fragment(q,.035+j%3*.012,j%3?'#d6ffff':'#49cefa',u*7)
    }
   }
  }
 }
}

// Recompute only the selected jump. Keep downstream instructions untouched
// and prefer a length that preserves the old exit when one is available.
let gapSpeed=0,gapStart
function setupGap(index){
 let prefix=route(track.slice(0,index)).filter(p=>!p[9])
 gapStart=prefix.at(-1)
 let run=simulate(prefix,false,cars,toy,profile(),false)
 gapSpeed=run.status==='end'?Math.min(1500,Math.round(run.frames.at(-1).v*10)):0
 if(gapSpeed<40)gapSpeed=0
 let spec=track[index],old=stuntArc(gapStart,spec).at(-1),pick=spec[0],best=Infinity
 if(gapSpeed)for(let n=1;n<=20;n++){
  if(gapStart[4]===3&&gapSpeed*.1<=n*.16*9.81)break
  let path=stuntArc(gapStart,[n,0,0,'',14,0,gapSpeed]),end=path.at(-1)
  if(path.some(p=>p[2]<.24))continue
  let score=Math.hypot(...V.diff(old,end))+Math.abs(old[4]-end[4])*.65+Math.abs(n-spec[0])*.025
  if(score<best){best=score;pick=n}
 }
 $('#gapSlider').value=pick
 describeGap()
}
function describeGap(){
 let n=Number($('#gapSlider').value)
 $('#gapSummary').textContent=gapSpeed?n+' blank'+(n===1?'':'s')+' · '+Math.round(gapSpeed*.36)+' km/h takeoff':'Train cannot reach this jump'
 $('#editHint').textContent=''
}
function tuneMiss(){
 let id=points[indexAt(ride.stopDistance+.001)]?.[8]
 if(track[id]?.[4]!==14)return
 editAgain();inspectPiece(id)
}

// Derive all motion from the replay clock so pause, seek and replay agree.
// A car tears away first, sheds its wheelsets, seat, restraint and body,
// then the small chips shrink away. The train colour survives the breakup.
function carPaint(train){
 return train?['#ff6374','#8256d4','#39b976','#ffbf29','#ff7242'][train-1]:
  ({hanging:'#ffad24',steel:'#22aedb',toy:'#f49024',wood:'#b73330',single:'#9bf140'})[kit()]
}
function breakCar(pose,train,i,age,car,fragment){
 if(age>=breakupTime-1e-6)return
 const [p,f,r,u]=pose,seed=train*7+i*2.4,paint=carPaint(train)
 const spin=seed+age*5,side=(i+train)%2?1:-1
 const center=V.add(V.add(p,f,.74*age),r,side*(.58+i*.26)*age)
 center[2]=Math.max(.13,center[2]+2*age-2.65*age*age)
 const roll=side*age*4,cs=Math.cos(roll),sn=Math.sin(roll)
 const right=V.add(r.map(x=>x*cs),u,sn),up=V.add(u.map(x=>x*cs),r,-sn)
 const split=.31+.045*i
 if(age<split){
  car([center,f,right,up],train)
  return
 }
 const t=age-split
 for(let j=0;j<14;j++){
  const a=seed+j*2.4,speed=.6+(j%5)*.34
  const kind=['body','seat','bar','wheel','wheel','wheel','wheel'][j]
  const shade=[paint,'#20364a','#ffdc85','#25313a','#25313a','#25313a','#25313a'][j]||[paint,'#d3e1e6','#415d68'][j%3]
  const radius=[.26,.18,.175,.09,.09,.09,.09][j]||.063
  const d=(1-Math.exp(-t*2.6))*speed
  const q=[center[0]+d*Math.cos(a),center[1]+d*Math.sin(a),center[2]+.18+(.8+j%4*.55)*t-3.2*t*t]
  if(q[2]<radius)q[2]=radius+Math.abs(Math.sin(t*10+j))*.19*Math.exp(-1.8*t)
  const fade=Math.max(0,Math.min(1,(breakupTime-age-.065*(j%6))/.52))
  if(!fade)continue
  const part=t<.81+.05*(j%4)?kind:null
  fragment(q,(part?radius:Math.min(.085,radius))*fade,shade,spin+j*1.71,part)
 }
}

// Record each entry once in simulated time. A reversal inside the turnout
// stays on its original lane until the last axle leaves the entire piece.
function switchPasses(){
 const passes=[],tail=(cars-1)*profile().spacing
 for(let i=0;i<points.length;i++){
  const p=points[i]
  if(!p.alt)continue
  const lo=lengths[p[9]?i:i-1]
  while(points[i+1]?.alt&&points[i+1][8]===p[8])i++
  const hi=lengths[p[9]?i+1:i]
  let pass
  for(const {t,s,v} of ride.raw.frames){
   if(s<lo||s-tail>hi){
    if(pass){pass.end=t;pass=null}
    continue
   }
   if(!pass){
    pass={id:p[8],lo,hi,reverse:v<0,enter:t,end:Infinity,clear:Infinity}
    passes.push(pass)
   }
   if(!Number.isFinite(pass.clear)&&(pass.reverse?s<hi:s-tail>lo))pass.clear=t
  }
 }
 return passes
}
// Each switch remembers its own setting across dispatches. Rebuild the
// event list on dispatch so scrubbing and replay never advance a switch.
function scheduleSwitches(stops){
 const events=[],state=new Map()
 ride.routes=ride.starts.map((start,train)=>{
  const routes=new Map(),stop=stops.get(start)??Infinity
  for(const p of ride.passes){
   if(start+p.enter>stop)continue
   const visit={...p,train,enter:start+p.enter,end:Math.min(start+p.end,stop)}
   events.push(visit)
   if(!routes.has(p.id))routes.set(p.id,[])
   routes.get(p.id).push(visit)
  }
  return routes
 })
 for(const visit of events.sort((a,b)=>a.enter-b.enter)){
  const {id,enter,train,clear}=visit,prior=state.get(id)
  visit.alt=prior?prior.next:false
  // A following nose cannot throw a locked switch under the tail.
  if(prior&&enter<prior.free){visit.alt=prior.current;continue}
  const free=ride.starts[train]+clear
  state.set(id,{current:visit.alt,free:Math.min(free,visit.end),
   next:free<=visit.end&&isFinite(free)?!visit.alt:visit.alt})
 }
}
function laneAt(p,train,time){
 if(!p.alt||!ride?.routes)return p
 const visits=ride.routes[train]?.get(p[8])
 return visits?.find(v=>v.enter<=time&&time<=v.end)?.alt?p.alt:p
}
function switchContact(start,delay,t,a,b){
 const first=ride.starts.indexOf(start),second=ride.starts.indexOf(delay)
 for(let i=0;i<cars;i++){
  const m=carPosition(a,i),u=pointFrame(m,first,t)[0]
  for(let j=0;j<cars;j++){
   const n=carPosition(b,j)
   if(Math.abs(m-n)>profile().spacing)continue
   const v=pointFrame(n,second,t)[0]
   if(Math.hypot(...V.diff(u,v))*4<profile().spacing-.24)return u
  }
 }
}
