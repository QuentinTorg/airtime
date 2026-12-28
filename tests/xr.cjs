// Exercise the actual editor and renderer with two simulated views and a tracked ray.
const run=require('./play.cjs'),assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const app=run('globalThis')
const listeners={},source={targetRaySpace:{}}
let next,time=0,draws=0,projectionCount=0,textures=0,ended=false
const session={
 visibilityState:'visible',inputSources:[source],
 updateRenderState({baseLayer}){assert.ok(baseLayer)},
 requestReferenceSpace:async()=>({addEventListener(){}}),
 requestAnimationFrame(fn){next=fn},
 addEventListener(name,fn){listeners[name]=fn},
 async end(){ended=true;listeners.end()}
}
const matrix=(x=0,y=0,z=0)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1])
const views=[-.032,.032].map(x=>({projectionMatrix:matrix(),transform:{matrix:matrix(x)}}))
let ray=matrix()
const frame={
 getViewerPose:()=>({views,transform:{matrix:matrix()}}),
 getPose:()=>({transform:{matrix:ray}})
}
const gl=new Proxy({
 getShaderParameter:()=>true,getProgramParameter:()=>true,isContextLost:()=>false,
 getExtension:()=>null,uniformMatrix4fv(){projectionCount++},
 bufferData(_,data){assert.ok(data.every(Number.isFinite))},
 uniform3fv(_,data){assert.ok(data.every(Number.isFinite))},
 drawArrays(){draws++},texImage2D(){textures++}
},{get:(o,k)=>o[k]||(()=>{})})
const create=app.document.createElement
app.document.createElement=t=>{
 if(t!=='canvas')return create(t)
 const canvas=createCanvas(1024,480),get=canvas.getContext.bind(canvas)
 canvas.getContext=k=>k==='webgl'?gl:get(k)
 return canvas
}
app.XRWebGLLayer=class{getViewport(){return {x:0,y:0,width:100,height:100}}}
app.navigator={xr:{requestSession:async()=>session}}
function tick(){
 const before=draws
 next(time+=16,frame)
 assert.ok(!ended&&draws>before)
}
function select(x,y){
 const h=(240-y)*.88/1024
 ray=matrix()
 ray.set([(.5-x/1024)*.88,.45-h*.76/Math.hypot(.76,.45),.76+h*.45/Math.hypot(.76,.45)],8)
 listeners.select({frame,inputSource:source});if(ended)return
 tick()
}
async function test(){
 run('reset(true);mode=2;ui()')
 await run('enterVR()')
 tick()
 assert.equal(projectionCount,4)
 tick()
 assert.equal(textures,1)
 select(650,190) // climb
 assert.equal(run('grade'),1)
 select(646,267) // lift
 assert.equal(run('drive'),'lift')
 select(910,350) // build
 assert.equal(run('track.length'),1)
 select(95,350) // undo
 assert.equal(run('track.length'),0)
 select(300,350) // redo
 assert.equal(run('track.length'),1)
 listeners.squeezestart({inputSource:source});tick()
 ray=matrix(.2);tick()
 listeners.squeezeend({inputSource:source})
 select(387,430) // ride
 assert.ok(run('seat&&!paused'))
 const before=run('rideClock')
 tick()
 assert.ok(Math.abs(run('rideClock')-before-.016)<.0001)
 select(0,0)
 assert.ok(run('paused'))
 select(748,120) // table
 assert.ok(run('!seat&&paused'))
 select(840,120) // rear
 assert.ok(run('seat&&view===2&&!paused'))
 session.visibilityState='hidden';listeners.visibilitychange();tickHidden()
 session.visibilityState='visible';tick()
 assert.ok(run('paused'))
 select(160,235) // edit
 assert.ok(run('!ride'))
 select(890,430)
 assert.ok(ended&&run('!xrActive&&mode===2&&track.length===1'))
 // Re-enter from a running toy coaster and close via the headset.
 ended=false
 run("useType('toy');refresh();startRun()")
 await run('enterVR()')
 tick()
 assert.ok(run('seat&&toy&&sceneryModel().boxes.length>0'))
 await session.end()
 assert.ok(run('!xrActive&&paused&&ride&&mode===2'))
 run('editAgain()')
 const stereo=run(`[-.032,.032].map(x=>{
  const rig={eye:[0,0,0],r:[0,1,0],f:[1,0,0],u:[0,0,1]}
  return xrCamera({eye:[x,0,0],r:[1,0,0],u:[0,1,0],f:[0,0,-1]},rig,4,[0,0,0]).eye[1]
 })`)
 assert.ok(Math.abs(4*(stereo[1]-stereo[0])-.064)<1e-6)
 console.log('VR build, ride, pause, return and exit passed')
}
function tickHidden(){next(time+=500,frame)}
test().catch(e=>{console.error(e);process.exitCode=1})
