const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
let ctx=vm.createContext({console,Math,btoa,atob,assert})
for(let name of ['geometry','builder','physics','ride','stunts','elements','designs','renderer','scene','rods','analysis']){
 if(name==='ride')vm.runInContext('const document={addEventListener(){}}',ctx)
 vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8'),ctx)
}
vm.runInContext(`
let track=[],past=[],future=[],points,tip,grade=0,turn=0,guide=false,roomStyle='living'
let $=()=>({value:'Switchfire'}),localStorage={setItem(){}}
function ui(){}function layout(){}
for(let [type,delay] of Object.entries({steel:6.3,hanging:6.3,single:5.98,wood:7.45,toy:6.98})){
 useType(type)
 track=switchfire(type)
 const shared=unpack(pack())
 assert.equal(shared.kit,type)
 assert.ok(validData(shared.t)&&route(shared.t,false,true))
 track=shared.t;refresh()
 assert.ok(match(tip))
 if(type==='wood'||type==='hanging'){
  const check=supportClearance(points)
  let lintels=0
  const rig=type==='wood'?timberRig:hangingRig
  rig(points,(a,b,w)=>{assert.ok(check(a,b,w));if(w===.07)lintels++})
  if(type==='wood')assert.ok(lintels>0)
 }
 const span=i=>Math.max(...points.map(p=>p[i]))-Math.min(...points.map(p=>p[i]))
 assert.ok(span(0)*span(1)<(profile().roll<=.12?1050:1350))
 for(let id of [1,2,3,7,8,9,12,13,14,15,16])assert.ok(track.some(p=>p[4]===id))
 simClosed=true;ride=simulate(points,true,cars,toy,profile());prepareTrains()
 assert.equal(ride.status,'complete')
 assert.equal(ride.stats.risk,'Low')
 assert.deepEqual(ride.stats.ratings,[10,10,10])
 assert.ok(ride.length>1250&&ride.length/ride.seconds>10.7)
 const crest=track.findIndex(p=>p[3]!=='lift')
 assert.ok(crest>0&&track.slice(crest,-3).every(p=>!p[3]))
 assert.ok(track.slice(-3).every(p=>p[3]==='brake'))
 const release=ride.frames.findLast(f=>f.drive==='lift')
 const brakes=ride.frames.find(f=>f.drive==='brake')
 assert.ok(brakes.t-release.t>70&&brakes.s>=ride.length-12.1)
 assert.ok(ride.frames.every(f=>f.v>0&&f.drive!=='launch'))
 assert.ok(ride.frames.filter(f=>f.t>release.t+4).every(f=>f.v>3))
 const cross=points[points.findLastIndex(p=>p[10]==='cross')-8]
 ride.starts.push(delay);timetable()
 assert.equal(ride.status,'collision')
 assert.ok(Math.hypot(ride.contact[0]-cross[0],ride.contact[1]-cross[1])<.65)
 const first=ride.hit
 ride.starts.push(delay+5);timetable()
 assert.equal(ride.stops.size,2)
 assert.equal(ride.hit,first)
 assert.equal(ride.status,'complete')
 assert.equal(focusAt(first+.01),2)
 let seen=[]
 for(let t of [first+3,first+4]){
  rideClock=t
  vehicles(0,false,([p],train)=>{assert.equal(train,2);seen.push(p)},()=>{})
 }
 assert.ok(Math.hypot(...V.diff(seen[0],seen[4]))>.1)
 ride.starts=[0,delay,30,30+delay];timetable()
 assert.equal(ride.crashes.length,2)
 assert.ok(Math.abs(ride.crashes[1].t-first-30)<.01)
 console.log(type,'two independent collisions and survivor motion passed')
}
`,ctx)
