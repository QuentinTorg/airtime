const assert=require('node:assert/strict'),run=require('./play.cjs')
run(`
$('#newTurn').options=$('#newTurn').children
reset(true);drive='launch';add();add()
const original=pack()
function card(label){$('#elementList').children.find(b=>b.textContent===label).click()}
catalog();card('Switch')
`)
assert.ok(run('plan.element===17&&extraRails(plan.path).length===1'))
run('cancelPlan()')
assert.equal(run('pack()'),run('original'))
run("catalog();card('Switch');previewSwitch(3);$('#build').click()")
assert.ok(run("track.at(-1)[4]===17&&extraRails(points).length===1&&validData(unpack(pack()).t)"))
assert.ok(run("undo();pack()===original"))
assert.ok(run("redo();route(unpack(pack()).t,false,true)"))
run(`
const lane=extraRails(points)[0]
inspectAt(...projectPoint(lane[56]))
`)
assert.equal(run('selected'),2)
run("$('#switchStyle').value='2';changePiece('apply')")
assert.equal(run('track[2][0]'),2)
run('undo();finish();acceptPlan()')
assert.ok(run('match(tip)'))
run("startRun();dispatchTrain();scrubTo(4);dispatchTrain()")
assert.equal(run('ride.status'),'complete')
assert.equal(run('ride.routes.map(r=>r.get(2)[0].alt).join()'),'false,true,false')
assert.ok(run(`
function verifyCarLane(train,n){
 const visit=ride.routes[train].get(2)[n]
 const t=(visit.enter+visit.end)/2
 const car=carPose(t-ride.starts[train],0,train).pose
 return (car[0][1]>-3)===visit.alt
}
[0,1,2].every(i=>verifyCarLane(i,0))
`))
run("scrubTo(6);setView(1);setView(2);setView(3);setView(4);scrubTo(1);scrubTo(6)")
assert.ok(run('verifyCarLane(1,0)'))
run("editAgain();undo();add(0,3);startRun()")
assert.equal(run('ride.rest'),'station')
assert.equal(run('ride.routes[0].get(2).map(v=>v.alt).join()'),'false,true')
assert.ok(run('verifyCarLane(0,0)&&verifyCarLane(0,1)'))
run('scrubTo(14);setView(1)')
assert.equal(run("$('#powerReadout').textContent"),'Switch · B')
run('scrubTo(0);dispatchTrain()')
assert.equal(run('ride.crashes.length'),1)
assert.equal(run('ride.routes[0].get(2).length'),1)
// A train that rolls back before the rear clears cannot switch mid-pass.
run("editAgain();cars=8;track=[[1,0,0,'',17,0],[0,3,0,'',0,0]];refresh();startRun()")
assert.ok(run('ride.reversals&&ride.routes[0].get(0).length===1'))
run('editAgain()')
for(const k of [1,2,3])for(const side of [0,1]){
 run("track=[["+k+",0,0,'',17,"+side+"]];refresh()")
 assert.ok(run('JSON.stringify(unpack(pack()).t)===JSON.stringify(track)&&route(track,false,true)'))
 assert.ok(run('extraRails(points)[0].length===points.length-24'))
}
assert.ok(run(`
const blocked=lane[56].slice()
!!obstruction([blocked,station().at(-1)],switchArc(station().at(-1),3))
`))
console.log('Switch construction, alternate rails, camera, rollback, collision, sharing and history passed')
