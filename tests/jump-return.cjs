const assert=require('node:assert/strict'),run=require('./play.cjs')
const code='2.04.AQB1FAB6AQB1AQBwAQAHBAAgAgAbChxjAQAlAxyZAYwUBgAlAgAbARxjAYc_AQAlAgAjMwAlAQAj.Off%20the%20rails'
run(`loadDesign(unpack('${code}'));const original=pack();finish()`)
assert.equal(run('plan.notice'),'Lower approach 2 m')
assert.ok(run('plan.anchor[8]===106&&plan.path.every(p=>p[8]>=107)'))
assert.equal(run('cancelPlan();pack()'),code)
run('finish();acceptPlan()')
assert.ok(run('match(tip)&&route(unpack(pack()).t,false,true)'))
assert.ok(run('simulate(points,true,4).status==="complete"'))
assert.equal(run('undo();pack()'),code)
assert.ok(run('redo();match(tip)'))
// The player can make the same connection by hand using ordinary pieces.
run('undo();$("#newTurn").options=$("#newTurn").children;inspectPiece(107);$("#newSlope").value="-1";changePiece("apply");add(-2,0);add(0,0)')
assert.ok(run('match(tip)'))
run(`reset(true);drive='launch';for(let i=0;i<8;i++)add(0,0);drive='';add(0,3);startRun()`)
assert.ok(run('ride.exit.horizontal<1e-6'))
run('const apex=ride.exit.v/9.81,topPose=flying(apex)')
assert.ok(run('flying(apex+.2)[0][2]<topPose[0][2]'))
for(const offset of [-.2,0,.2]){
 assert.ok(run(`flying(apex+${offset}).slice(1).every((v,i)=>V.dot(v,topPose[i+1])>.9999)&&topPose[1][2]>.9999`))
}
assert.ok(run('carPose(ride.raw.seconds+apex+.2,0).pose[1][2]>.9999'))
assert.ok(run('view=1;rideClock=ride.raw.seconds+apex+.2;cameraFrame(ride.raw.stopDistance).f[2]>.99'))
console.log('Station approach, manual join, undo, tail-first fall and front seat passed')
