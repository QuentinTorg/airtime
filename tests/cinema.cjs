const assert=require('node:assert/strict')
const run=require('./play.cjs')
const {simulate}=require('../dist/physics.js')

// A car is still on chain after the nose crests. The chain must freewheel
// once gravity accelerates the train past its speed, even with cars engaged.
const hill=[[0,0,1],[10,0,11,0,0,0,'lift'],[20,0,1]]
const crest=40*Math.SQRT2
const long=simulate(hill,false,8)
assert.equal(long.status,'end')
assert.ok(long.frames.some(f=>f.s>crest+3&&f.drive==='lift'))
assert.ok(long.frames.some(f=>f.s<crest+19&&f.s>crest&&f.v>5&&!f.drive))
assert.ok(long.frames.every(f=>f.s>crest+19.6?f.drive!=='lift':true))
assert.ok(long.frames.every((f,i)=>f.drive!=='lift'||long.frames[i+1].v<=4.501))

for(const type of run('Object.keys(types)')){
 run("useType('"+type+"');track=switchfire(kit());refresh()")
 for(let n=1;n<=8;n++){
  run('cars='+n)
  assert.equal(run('unpack(pack()).cars'),n)
  assert.equal(run('simulate(points,true,cars,toy,profile()).status'),'complete',type+' '+n)
 }
}
run("useType('steel');track=switchfire(kit());refresh();saveTrack();cars=2;initDesign();syncMenu()")
assert.equal(run('cars'),8)
assert.equal(run('trainLength(9)'),4)
run("startRun();setView(4)")
assert.equal(run('ride.status'),'complete')
for(const [w,h] of [[390,844],[844,390],[1280,800]]){
 run('W=A='+w+';H='+h+';B=H-104;rideClock=0;cinemaFrame()')
 const wide=run('S')
 run('rideClock=6;cinemaFrame()')
 assert.ok(run('S')>wide*1.5)
 const close=run('[S,X,Y,angle,pitch].join()')
 assert.ok(run(`(()=>{
  for(let t=0;t<ride.seconds;t+=.37){
   rideClock=t;cinemaFrame()
   for(let i=0;i<cars;i++){
    const [x,y]=projectPoint(atDistance(carPosition(frameAt(t).s,i)))
    if(!(x>=0&&x<=W&&y>=0&&y<=H-100))return false
   }
  }
  return true
 })()`))
 assert.equal(run('rideClock=6;cinemaFrame();[S,X,Y,angle,pitch].join()'),close)
}
run("ride.starts.push(15);timetable();rideClock=ride.duration;ride.focus=focusAt(rideClock);cinemaFrame()")
assert.ok(run('ride.focus===1&&S===bounds()[0]'))
run('setView(0)')
assert.ok(run('angle===ride.cinemaAngle&&pitch===ride.cinemaPitch'))
console.log('Train-length links, lift release, showcase circuits, Cinema framing and seeking passed')
