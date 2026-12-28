const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
let faces=0
const ctx={W:800,H:420,light:'day',night:()=>false,points:[[-15,-34,4],[25,77,33]],toy:true,c:{fillRect(){},closePath(){},stroke(){}},line(ps){assert(ps.flat().every(Number.isFinite));faces++}}
vm.createContext(ctx)
for(let f of ['renderer','scenery'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'),ctx)
const run=q=>vm.runInContext(q,ctx)
for(let room of ['bedroom','living','outside']){
 ctx.toy=room!=='outside'
 let world=run("roomStyle='"+room+"';buildScenery()")
 for(let b of world.boxes)assert(b.faces.some(([face,col,axis])=>axis!==2&&face.every(p=>Math.abs(p[axis])>13)||axis===2&&face.every(p=>p[axis]>14)))
 let cached
 if(ctx.toy){
  Object.assign(ctx,{angle:0,pitch:0,S:10,X:400,Y:210,projectPoint:()=>[400,210]})
  ctx.c.createLinearGradient=()=>({addColorStop(){}})
  for(let i=0;i<16;i++)for(let p of [.35,.69,Math.PI/2]){
    ctx.angle=i*Math.PI/8;ctx.pitch=p;faces=0
    run('roomOverview()')
    assert(faces>0)
  }
 }
 for(let yaw=0;yaw<12;yaw++)for(let pitch of [0,1.57,3.14,4.71]){
  ctx.t=yaw*Math.PI/6;ctx.a=pitch
  faces=0
  run(`{let r=[-Math.sin(t),Math.cos(t),0],f=[Math.cos(t)*Math.cos(a),Math.sin(t)*Math.cos(a),Math.sin(a)]
  rideBackdrop({r,f,u:V.cross(f,r),eye:[1,21,10]},420)}`)
  if(cached)assert.equal(cached,run('backdrop'))
  cached=run('backdrop')
  if(ctx.toy)assert(faces>0)
 }
}
console.log('Fixed scenery through 144 camera orientations passed')
