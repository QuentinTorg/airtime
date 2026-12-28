const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
let ctx=vm.createContext({console,Math,btoa,atob,assert})
for(let name of ['geometry','builder','physics','ride','stunts','elements','designs','renderer','scene','analysis']){
 if(name==='ride')vm.runInContext('const document={addEventListener(){}}',ctx)
 vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8'),ctx)
}
vm.runInContext(`
let track=[],past=[],future=[],points,tip,grade=0,turn=0,guide=false
let $=()=>({close(){}}),localStorage={setItem(){}}
function ui(){} function layout(){} function fit(){} function focusTip(){} function stop(){} function say(){}
function check(){
 let saved=unpack(pack()).t
 assert.ok(validData(saved))
 assert.ok(route(saved,false,true))
 assert.equal(JSON.stringify(saved),JSON.stringify(track))
}
function prep(){
 ride=simulate(points,false,cars,toy)
 ride.top=0;ride.stats=measure(ride)
 prepareTrains()
}
reset(true);previewStunt(14);assert.ok(plan);acceptPlan();check()
assert.ok(simulate(points,false).frames.some(f=>f.drive==='air'&&f.g===0))
ride=null;reset(true)
drive='launch'
for(let i=0;i<10;i++)add(0,0)
add(0,2)
previewStunt(14,20);assert.ok(plan);acceptPlan();check()
let gap=points.filter(p=>p[10]==='air')
assert.ok(gap.length>60)
let result=simulate(points,false,cars)
assert.equal(result.status,'end')
assert.ok(Math.abs(result.frames.filter(f=>f.drive==='air').length/60-3.2)<.06)
let slow=track.map((p,i)=>i<9?[0,0,0,'']:p)
assert.equal(simulate(route(slow),false,cars).status,'miss')
reset(true);previewStunt(16);acceptPlan();check();prep()
assert.ok(ride.frames.some(f=>f.drive==='water'))
assert.ok(ride.seconds>ride.raw.seconds)
rideClock=ride.raw.seconds+ride.exit.fall+.55
let debris=0;vehicles(0,false,()=>{},()=>debris++);assert.ok(debris>=12)
ride=null;reset(true)
for(let i=0;i<4;i++)add(0,0)
add(2,0);add(2,0);add(0,0);add(0,0);add(2,0)
assert.ok(valid(0,0))
add(0,0);add(0,0);check()
assert.ok(points.some(p=>p[10]==='cross'))
cars=1;prep()
let crossing=ride.frames.filter(f=>{let a=atDistance(f.s);return Math.hypot(a[0]+4,a[1]+3)<.05})
assert.ok(crossing.length>1)
ride.starts.push(crossing.at(-1).t-crossing[0].t);timetable()
assert.equal(ride.status,'collision')
rideClock=ride.hit+.1
let loose=0;vehicles(0,false,()=>loose++,()=>{});assert.equal(loose,2)
let parts=new Set()
rideClock=ride.hit+.6;debris=0;vehicles(0,false,()=>{},(p,w,c,a,part)=>{debris++;parts.add(part)});assert.ok(debris>=24)
for(let part of ['wheel','body','seat','bar'])assert.ok(parts.has(part))
rideClock=ride.hit+1.6;parts.clear();vehicles(0,false,()=>{},(p,w,c,a,part)=>parts.add(part))
assert.equal(parts.size,1);assert.ok(parts.has(null))
rideClock=ride.seconds;vehicles(0,false,()=>assert.fail('car'),()=>assert.fail('debris'))
ride=null
reset(true);cars=2
drive='launch'
for(let i=0;i<9;i++)add(0,0)
add(0,1)
previewStunt(14,13)
acceptPlan()
add(0,0)
previewStunt(16);acceptPlan()
drive='brake';for(let i=0;i<9;i++)add(0,0)
drive=''
add(4,0);add(4,0);add(0,0);add(0,0);add(4,0)
add(0,0);add(0,0)
previewStunt(15);acceptPlan()
drive='launch';add(0,0);add(0,0);add(0,1);add(0,1);add(0,2)
check();prep()
assert.equal(ride.raw.status,'end')
assert.ok(ride.exit.fall>0)
rideClock=ride.raw.seconds+ride.exit.fall+.7
parts.clear();vehicles(0,false,()=>{},(p,w,c,a,part)=>parts.add(part))
assert.ok(parts.has('wheel')&&parts.has('seat'))
rideClock=ride.seconds;vehicles(0,false,()=>assert.fail('car'),()=>assert.fail('debris'))
designName='Stunts';assert.equal(pack(),'2.02.CQC7AQDAAYf8AQAlAe5KCQEGAhyCAgAlARyCAgAlAe5IAgC7AgDAAQDF.Stunts')
ride.starts.push(11.5);timetable()
assert.ok(Math.abs(ride.hit-20.33)<.04)
showFrame=()=>{}
scrubTo(Math.floor(ride.seconds*100)/100)
assert.equal(rideClock,ride.seconds)
scrubTo(5.5)
assert.equal(rideClock,5.5)
console.log('Jump placement, airtime, speed mismatch, water, derailment, crossover, dispatch collision and sharing passed')
`,ctx)
