const assert=require('node:assert/strict'),run=require('./play.cjs')
run(`
$('#newTurn').options=$('#newTurn').children
const demo='2.04.BgC7Ae5iAgAlARx6AQAlAe5SBAAbAQAlAQAmAQAlAQAmCwAlAQAm.Hang%20Time'
function smooth(arc){
 for(let i=1;i<arc.length;i++){
  const prev=basis(arc[i-1]),now=basis(arc[i])
  if(now.some((axis,j)=>V.dot(axis,prev[j])<.96))return false
 }
 return true
}
function selectOption(label){panel.querySelectorAll('button').find(b=>b.textContent===label).click()}
reset(true);$('#halfRoll').click()
`)
assert.ok(run('plan.element===18&&inverted(plan.path.at(-1))'))
run("selectOption('360°')")
assert.ok(run('plan.element===3&&!inverted(plan.path.at(-1))'))
run("selectOption('180°');selectOption('Mirror');$('#build').click()")
assert.ok(run('inverted(tip)&&inverted(buildGhost.at(-1))&&smooth(points)'))
run("setBank(1);add(4,1);add(0,0);setBank(0);add();const invertedTrack=pack()")
assert.ok(run('inverted(tip)&&smooth(points)&&route(unpack(pack()).t,false,true)'))
run("$('#halfRoll').click();acceptPlan()")
assert.ok(run('!inverted(tip)&&smooth(points)'))
assert.ok(run('undo();inverted(tip)&&pack()===invertedTrack'))
assert.ok(run('redo();!inverted(tip)'))
run('reset(true);previewElement(12);selectOption("Invert");acceptPlan();add(0,0);add();add();add();add()')
assert.ok(run('track[0][4]===19&&inverted(tip)&&smooth(points)'))
run('previewElement(13);selectOption("Upright");acceptPlan()')
assert.ok(run('track.at(-1)[4]===20&&!inverted(tip)&&smooth(points)&&route(unpack(pack()).t,false,true)'))
run('reset(true);previewElement(18);acceptPlan();add();finish()')
assert.ok(run('plan.pieces.some(p=>p[4]===18)'))
assert.ok(run('acceptPlan();match(tip)&&route(unpack(pack()).t,false,true)'))
for(const id of [18,19,20])for(const sign of [-1,1])for(const side of [0,1]){
 run("track=[["+sign+",0,0,'launch',"+id+","+side+"]]")
 assert.ok(run('JSON.stringify(track)===JSON.stringify(unpack(pack()).t)'))
}
assert.ok(run(`
[-3,-2,-1,0,1,2,3].every(g=>[0,Math.PI].every(b=>{
 const p=[0,0,20,Math.PI/4,g,b,'',gradeAngle(g,Math.SQRT2)]
 const arc=specialArc(p,18,-1)
 return smooth([p,...arc])&&inverted(p)!==inverted(arc.at(-1))&&arc.at(-1)[4]===g
}))
`))
run("loadDesign(unpack(demo));inspectPiece(7);beginInsert(true)")
assert.ok(run('bank===0&&inverted(plan.anchor)&&plan.candidate&&inverted(plan.marker)'))
run('cancelPlan();startRun()')
assert.equal(run('ride.status'),'complete')
assert.ok(run('ride.frames.some(f=>Math.abs(f.g+1)<.01)'))
run('scrubTo(7);setView(1)')
assert.ok(run('cameraFrame(currentFrame().s).u[2]<-.9'))
run('setView(2);setView(3);setView(4);editAgain()')
assert.equal(run('pack()'),run('demo'))
console.log('Persistent inversion, half loops, rolls, banking, finish, insertion, sharing and ride passed')
run('reset(true);previewElement(18);acceptPlan();previewSwitch(1);acceptPlan()')
assert.ok(run('inverted(tip)&&extraRails(points)[0].every(inverted)&&route(unpack(pack()).t,false,true)'))
assert.ok(run('problem(0,-1).includes("clearance")'))
console.log('Inverted switch routing geometry and rider clearance passed')
