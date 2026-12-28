const assert=require('node:assert/strict'),run=require('./play.cjs')
run(`
function specialChoice(label){
 const container=$('#elementDialog').open?$('#elementList'):panel
 container.querySelectorAll('button').find(b=>b.textContent===label).click()
}
reset(true);catalog()
`)
assert.equal(run("$('#elementList').children.map(b=>b.textContent).join('|')"),'Loop|Half loop|Corkscrew|Barrel roll|Zero-G roll|Jump|Switch|Splash zone')
run("specialChoice('Half loop');specialChoice('↓ Down')")
assert.ok(run('plan.element===19&&hint.textContent&&!track.length'))
run("cancelPlan();for(let i=0;i<10;i++)add(0,1);add(0,0);catalog();specialChoice('Half loop')")
for(const [label,id] of [['Twist during',12],['Mirror',12],['↓ Down',13],['↑ Up',12],['Invert',19],['↓ Down',20]]){
 run("specialChoice('"+label+"')")
 assert.equal(run('plan.element'),id)
 assert.doesNotMatch(run('panel.textContent'),/Twist before|Twist after/)
 assert.equal(run('inverted(plan.path.at(-1))'),id===19||id===20)
 assert.ok(run('panel.innerHTML.includes(elements[plan.element])'))
 if(label!=='Twist during')assert.equal(run('plan.sign'),-1)
 run("acceptPlan();var savedCode=pack();undo();redo()")
 assert.ok(run('pack()===savedCode&&route(unpack(savedCode).t,false,true)'))
 run('undo();previewElement('+id+','+(label==='Twist during'?1:-1)+')')
}
run("cancelPlan();catalog();specialChoice('Barrel roll');specialChoice('180°');specialChoice('Build')")
assert.ok(run("inverted(tip)&&track.at(-1)[4]===18"))
run("catalog();specialChoice('Half loop')")
assert.ok(run("plan.element===20&&!inverted(plan.path.at(-1))"))
console.log('Eight specials, both directions, twist timing, mirror, inversion, blocked exit and sharing passed')

// Links generated before the picker was simplified must retain their rolls.
for(const [word,id] of [['AQha',7],['AQmG',8]]){
 const code='2.04.CgB1AQBw'+word+'.Half%20Loop%20Studio'
 run("loadDesign(unpack('"+code+"'))")
 assert.equal(run('track.at(-1)[4]'),id)
 assert.equal(run('pack()'),code)
 assert.ok(run('route(track,false,true)&&!inverted(tip)'))
}
