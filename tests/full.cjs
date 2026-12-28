const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path')
const ctx={console,btoa,atob}
vm.createContext(ctx)
for(let f of ['geometry','builder','physics','elements','designs','gestures','renderer','scenery','analysis'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',f+'.js'),'utf8'),ctx)
const run=code=>vm.runInContext(code,ctx)
run(`
let points,tip,turn=0,grade=0,track=starter(),guide=false,past=[],future=[]
function ui(){} function layout(){} function fit(){} function focusTip(){} function stop(){} function say(){} function draw(){}
const localStorage={setItem(){},getItem(){return null}},$=()=>({});designName='Round Trip 🎢 #1.'
refresh()
`)
for(let id=1;id<=11;id++){
 assert.ok(run(`specialArc([0,0,8,0,0,0,''],${id}).every(p=>basis(p).flat().every(Number.isFinite))`))
 assert.ok(run(`specialArc([0,0,8,0,0,0,''],${id}).at(-1).slice(0,3).every(Number.isInteger)`))
}
assert.equal(run('toy=true;track=toyDemo();refresh();match(tip)'),true)
assert.ok(run('route(unpack(pack()).t,false,true)'))
assert.equal(run('unpack(pack()).name'),'Round Trip 🎢 #1.')
assert.equal(run('cars=2;unpack(pack()).cars'),2)
assert.equal(run('unpack(pack()).toy'),true)
assert.equal(run('unpack(pack()).room'),'bedroom')
assert.equal(run("roomStyle='living';unpack(pack()).room"),'living')
assert.equal(run("unpack(pack().replace('3.12l','2.12')).toy"),true)
assert.equal(run("unpack(pack().replace('3.12l','1.1')).toy"),true)
assert.equal(run("toy=false;unpack(pack()).toy"),false)
assert.equal(run("unpack(pack()).room"),undefined)
run("toy=true")
assert.equal(run('simulate(points,true,4,true).status'),'complete')
assert.ok(run('track=towerDemo();refresh();match(tip)&&route(unpack(pack()).t,false,true)'))
assert.equal(run('simulate(points,true,4,true).status'),'complete')
assert.equal(run('reset(true);backwards=true;refresh();add(0,0);add();backwards=false;refresh();finish();acceptPlan();match(tip)'),true)
assert.ok(run('route(track,false,true)'))
run(`let pointers=new Map(),angle=.49,pitch=.69,S=20,X=150,Y=160
function dist(){let [a,b]=pointers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
function proj([x,y,z]){return [x*Math.cos(angle)-y*Math.sin(angle),Math.sin(pitch)*(x*Math.sin(angle)+y*Math.cos(angle))-Math.cos(pitch)*z]}
function fingers(x,y,d,a){for(let i of [-1,1])pointers.set(i,{clientX:x+i*d*Math.cos(a),clientY:y+i*d*Math.sin(a)})}
fingers(80,140,50,0);beginGesture();fingers(80,140,70,.02);moveGesture()`)
assert.ok(run('Math.abs(S-28)<1e-5&&angle===.49'))
assert.ok(run('Math.abs(X+S*proj(gesture.anchor)[0]-80)<.01'))
assert.ok(run('beginGesture();fingers(80,140,73,.45);moveGesture();Math.abs(S-28)<1e-5&&angle>.85'))
assert.ok(run('beginGesture();fingers(80,198,73,.45);moveGesture();pitch>.9'))
console.log('Gestures, links, grade, toy route and 11 special elements passed')
// Share links override the receiving device's kit, but not its stored room preference.
run("const location={hash:''};localStorage.airtimeRoom='bedroom';roomStyle='living';toy=true;cars=4;track=towerDemo();location.hash='#ride='+pack();toy=false;initDesign()")
assert.ok(run("toy&&cars===4&&roomStyle==='living'&&localStorage.airtimeRoom==='bedroom'"))
run("toy=false;location.hash='#ride='+pack();toy=true;initDesign()")
assert.ok(run("!toy&&cars===4&&roomStyle==='bedroom'"))
console.log('Toy room and steel links open across opposite device settings')
