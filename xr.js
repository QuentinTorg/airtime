// Immersive mode owns its animation clock. The editor, ride and meshes stay shared.
let xrPending=false
if(typeof navigator!=='undefined'&&navigator.xr){
 const checkVR=()=>navigator.xr.isSessionSupported('immersive-vr').then(ok=>{
  for(const button of document.querySelectorAll('[data-vr]'))button.hidden=!ok
 }).catch(()=>{})
 checkVR()
 navigator.xr.addEventListener('devicechange',checkVR)
}
async function enterVR(){
 if(xrPending||xrActive)return
 xrPending=true
 let session,gl,originalMode=mode
 function restore(){
  if(!xrActive)return
  xrActive=false
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  mode=originalMode
  if(ride){paused=true;showFrame()}else ui()
  fit()
 }
 try{
  session=await navigator.xr.requestSession('immersive-vr')
  xrActive=true
  session.addEventListener('end',restore)
  stopCamera();stop();menu.close();cancelAnimationFrame(playback);stopSound()
  mode=0
  if(!ride)ui()
  gl=document.createElement('canvas').getContext('webgl',{xrCompatible:true,alpha:false,antialias:true})
  if(!gl)throw Error('WebGL unavailable')
  if(gl.makeXRCompatible)await gl.makeXRCompatible()
  const space=await session.requestReferenceSpace('local')
  if(!xrActive)return
  const layer=new XRWebGLLayer(session,gl)
  session.updateRenderState({baseLayer:layer,depthNear:.045,depthFar:5000})
  runVR(session,gl,layer,space)
 }catch(error){
  if(session)await session.end().catch(()=>{})
  restore()
  if(error.name!=='NotAllowedError'){console.warn(error);say('VR unavailable on this device')}
 }finally{xrPending=false}
}

// Express head, eyes and input rays in metres relative to the initial horizontal gaze.
function xrSpace(matrix){
 const origin=matrix.slice(12,15)
 const back=V.unit(Math.hypot(matrix[8],matrix[10])>.01?[matrix[8],0,matrix[10]]:[-matrix[2],0,matrix[0]])
 const right=[back[2],0,-back[0]]
 const vector=v=>[V.dot(v,right),v[1],V.dot(v,back)]
 return m=>({eye:vector(V.diff(m.slice(12,15),origin)),r:vector(m.slice(0,3)),
  u:vector(m.slice(4,7)),f:vector([-m[8],-m[9],-m[10]])})
}
function xrTable(path){
 let lo=[Infinity,Infinity,0],hi=[-Infinity,-Infinity,0]
 for(const p of allRails(path))for(let j=0;j<3;j++){
  lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])
 }
 const span=Math.max(8,hi[0]-lo[0]+4,hi[1]-lo[1]+4)
 return {center:V.add(lo,V.diff(hi,lo),.5),span,meters:Math.min(1.12/span,.52/(hi[2]+1)),yaw:0,at:[0,-.16,-1.35]}
}
function xrCamera(local,rig,meters,at,projection){
 const map=([x,y,z])=>V.add(V.add(rig.r.map(n=>n*x),rig.u,y),rig.f,-z)
 return {eye:V.add(rig.eye,map(V.diff(local.eye,at)),1/meters),
  f:map(local.f),r:map(local.r),u:map(local.u),projection}
}

function runVR(session,gl,layer,space){
 const render=makeRenderer(gl),pad=xrPanel(gl)
 let table,base,last,wasSeated=false,grab=null,model=null,extra=false
 let manual=false,ending=false
 const held=new Set()
 function fitTable(){table=xrTable(points);grab=null;manual=false}
 function center(){base=null;held.clear();fitTable()}
 function pause(){if(ride&&!paused)pausePlay()}
 function seatView(n){
  if(!ride)startRun()
  if(rideClock>=ride.seconds)rideClock=0
  setView(n)
  if(paused)pausePlay()
 }
 function exit(){ending=true;session.end()}
 if(ride){
  if(analysisOpen)toggleAnalysis()
  seatView(view===2?2:1)
  startSound()
 }
 space.addEventListener('reset',center)
 session.addEventListener('visibilitychange',()=>{
  last=null
  if(session.visibilityState!=='visible'){pause();held.clear()}
 })
 session.addEventListener('squeezestart',e=>held.add(e.inputSource))
 session.addEventListener('squeezeend',e=>held.delete(e.inputSource))
 session.addEventListener('inputsourceschange',e=>{for(const source of e.removed)held.delete(source)})
 function pose(frame,source,grip=false){
  const p=frame.getPose(grip&&source.gripSpace||source.targetRaySpace,space)
  return p&&base(p.transform.matrix)
 }
 session.addEventListener('select',e=>{
  if(!base||session.visibilityState!=='visible')return
  if(seat&&!paused){pause();return}
  const ray=pose(e.frame,e.inputSource)
  if(ray)pad.click(ray)
 })
 function move(frame){
  const hands=Array.from(held,s=>pose(frame,s,true)?.eye).filter(Boolean).slice(0,2)
  if(!hands.length){grab=null;return}
  const [a,b]=hands,d=b?V.diff(b,a):[1,0,0]
  const mid=b?V.add(a,d,.5):a,len=Math.max(.06,Math.hypot(...d)),yaw=Math.atan2(d[2],d[0])
  if(grab?.n===hands.length){
   const scale=Math.min(.35,Math.max(.0001,grab.meters*len/grab.len))
   const angle=yaw-grab.yaw,c=Math.cos(angle),s=Math.sin(angle)
   const [x,y,z]=V.diff(grab.at,grab.mid)
   table.at=V.add(mid,[c*x-s*z,y,s*x+c*z],scale/grab.meters)
   table.meters=scale;table.yaw=grab.rotation-angle;manual=true
  }else grab={n:hands.length,mid,len,yaw,at:table.at,meters:table.meters,rotation:table.yaw}
 }
 function controls(){
  const btn=(label,action,on=false)=>({label,action,on})
  const bottom=[btn('Fit',center),btn('Exit VR',exit)]
  let title='Grip to move  ·  Two grips to rotate and scale  ·  Trigger pauses ride',rows=[]
  if(ride){
   extra=false
   const end=rideClock>=ride.seconds
   title=end?$('#result').querySelector('b')?.textContent||'Finished':$('#readout').textContent
   rows.push([btn(end?'Replay':paused?'Resume':'Pause',pausePlay,true),
    ...(seat?[btn('Table',()=>setView(0))]:[btn('Front',()=>seatView(1)),btn('Rear',()=>seatView(2))])],
    [btn('Edit',editAgain),...bottom])
  }else if(plan){
   title=plan.notice||plan.note||(plan.fast?'Fast return · Brake before the turn':'Preview')
   rows.push([btn('Cancel',cancelPlan),btn('Build',acceptPlan,true)],bottom)
  }else{
   const closed=match(tip)
   if(!closed&&!valid(turn,grade))title=problem(turn,grade)
   if(closed)title='Circuit complete'
   else if(extra){
    rows.push([['Loop',1],['Barrel roll',3],['Corkscrew',2],['Half roll',18]].map(([name,id])=>btn(name,()=>{extra=false;previewElement(id,1,grade)})),
     [btn('Half loop',()=>{extra=false;previewElement(inverted(tip)?20:19)}),btn('Twisting half loop',()=>{extra=false;previewElement(inverted(tip)?13:12)}),btn('Back',()=>extra=false)])
   }else{
    for(const axis of [0,1])rows.push((axis?[-3,-2,-1,0,1,2,3]:[-2,-4,-3,0,3,4,2]).map(v=>
     btn(pieceName(axis,v),canPick(axis,v)?()=>pick(axis,v):null,(axis?grade:turn)===v)))
    rows.push([...[-1,0,1].map(n=>btn(['Bank L','Flat','Bank R'][n+1],()=>setBank(n),bank===n)),
     ...units.map((u,i)=>btn(['Coast','Lift','Launch','Brake'][i],()=>power(i),drive===u))])
   }
   rows.push([btn('Undo',past.length||track.length?undo:null),btn('Redo',future.length?redo:null),
    ...(closed?[btn('Reopen',reopen)]:extra?[]:[btn('Specials',()=>extra=true),btn('Finish',finish),btn('Build',valid(turn,grade)?()=>add():null,true)])],
    [btn('Test',startRun),btn('Ride',()=>seatView(1)),...bottom])
  }
  pad.paint(!ride&&!hint.hidden?hint.textContent:title,rows)
 }
 function tick(time,frame){
  try{
   const head=frame.getViewerPose(space)
   if(gl.isContextLost()){exit();return}
   if(!head||session.visibilityState==='hidden'){last=null;pause();return}
   if(ride&&!paused){
    rideClock=Math.min(ride.seconds,rideClock+Math.min(.1,Math.max(0,(time-(last??time))/1000))*rate)
    showFrame()
   }
   last=time
   if(!base||!!seat!==wasSeated){base=xrSpace(head.transform.matrix);wasSeated=!!seat;grab=null}
   if(model!==points){
    model=points
    if(!manual)fitTable()
    else{
     const next=xrTable(points),d=V.diff(next.center,table.center)
     const c=Math.cos(table.yaw),s=Math.sin(table.yaw)
     table.at=V.add(table.at,[c*d[0]+s*d[1],d[2],-s*d[0]+c*d[1]],table.meters)
     table.center=next.center;table.span=next.span;grab=null
    }
   }
   if(!seat)move(frame)
   const show=!seat||paused,rays=[]
   if(show){
    controls()
    for(const source of session.inputSources){
     const ray=pose(frame,source)
     if(ray)rays.push(ray)
    }
   }
   const s=ride?currentFrame().s:10,c=Math.cos(table.yaw),sn=Math.sin(table.yaw)
   const rig=seat?cameraFrame(s,true):{eye:table.center,r:[c,sn,0],u:[0,0,1],f:[sn,-c,0]}
   const meters=seat?4:table.meters,at=seat?[0,0,0]:table.at
   const sky=seat?sceneryModel().sky:'#102731'
   gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer)
   gl.clearColor(...[1,3,5].map(i=>parseInt(sky.slice(i,i+2),16)/255),1)
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   for(const [i,eye] of head.views.entries()){
    const vp=layer.getViewport(eye)
    gl.viewport(vp.x,vp.y,vp.width,vp.height)
    const local=base(eye.transform.matrix),projection=eye.projectionMatrix
    const camera=xrCamera(local,rig,meters,at,projection)
    if(!render(!!seat,s,ride?null:buildGhost,{camera,meters,table,second:i>0}))throw Error('Lost VR context')
    if(show)pad.draw(local,projection,rays)
   }
  }catch(err){console.warn(err);exit();return}
  finally{if(xrActive&&!ending)session.requestAnimationFrame(tick)}
 }
 session.requestAnimationFrame(tick)
}

// The textured controls and trigger hit test use the same tilted rectangle.
function xrPanel(gl){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=480
 const ctx=canvas.getContext('2d'),center=[0,-.45,-.76],up=V.unit([0,.76,-.45])
 const normal=[0,-up[2],up[1]],width=.88,height=width*480/1024
 function uv(ray){
  const dot=V.dot(ray.f,normal)
  if(dot>=-.001)return [-1,-1]
  const t=V.dot(V.diff(center,ray.eye),normal)/dot
  if(t<0)return [-1,-1]
  const hit=V.diff(V.add(ray.eye,ray.f,t),center)
  return [.5+hit[0]/width,.5-V.dot(hit,up)/height]
 }
 const program=gl.createProgram()
 function shader(type,source){
  const sh=gl.createShader(type)
  gl.shaderSource(sh,source);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(program,sh)
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec2 corner;
 uniform vec3 eye,r,u,f,center,vertical;
 uniform float width;
 uniform mat4 projection;
 varying vec2 uv;
 void main(){
  uv=corner;
  vec3 v=center-eye+vec3(width*(corner.x-.5),0.,0.)+vertical*(.5-corner.y);
  gl_Position=projection*vec4(dot(v,r),dot(v,u),-dot(v,f),1.);
 }`)
 shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying vec2 uv;
 uniform sampler2D panel;
 uniform vec2 a,b;
 void main(){
  vec2 aspect=vec2(1.,.46875);
  float d=min(length((uv-a)*aspect),length((uv-b)*aspect));
  gl_FragColor=d<.009?vec4(1.,.87,.28,1.):d<.013?vec4(.05,.12,.14,1.):texture2D(panel,uv);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const loc=name=>gl.getUniformLocation(program,name),corner=gl.getAttribLocation(program,'corner')
 gl.uniform3fv(loc('center'),center);gl.uniform3fv(loc('vertical'),up.map(n=>n*height))
 gl.uniform1f(loc('width'),width)
 const buffer=gl.createBuffer(),texture=gl.createTexture()
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,0,1,1,0,1,1]),gl.STATIC_DRAW)
 gl.bindTexture(gl.TEXTURE_2D,texture)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
 let previous='',buttons=[]
 function paint(title,rows){
  const key=JSON.stringify([title,rows],(k,v)=>typeof v==='function'?true:v)
  if(previous===key)return
  previous=key;buttons=[]
  ctx.fillStyle='#102731';ctx.fillRect(0,0,1024,480)
  ctx.fillStyle='#d9f7f0';ctx.font='bold 28px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(title,512,36,980)
  const h=Math.min(110,400/rows.length)
  rows.forEach((row,j)=>row.forEach(({label,action,on},i)=>{
   const w=1000/row.length,x=16+i*w,y=72+j*h
   ctx.fillStyle=!action?'#1a343e':on?'#097a6a':'#345763'
   ctx.beginPath();ctx.roundRect(x,y,w-8,h-8,14);ctx.fill()
   ctx.fillStyle=action?'white':'#86a1a7'
   ctx.fillText(label,x+w/2-4,y+h/2-4,w-18)
   if(action)buttons.push({x,y,w:w-8,h:h-8,action})
  }))
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas)
 }
 function click(ray){
  const [u,v]=uv(ray),x=u*1024,y=v*480
  const hit=buttons.find(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h)
  if(hit){previous='';buttons=[];hint.hidden=true;hit.action()}
 }
 function draw(local,projection,rays){
  gl.disable(gl.DEPTH_TEST);gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0)
  for(const k of ['eye','r','u','f'])gl.uniform3fv(loc(k),local[k])
  gl.uniformMatrix4fv(loc('projection'),false,projection)
  for(const [i,key] of ['a','b'].entries())gl.uniform2fv(loc(key),rays[i]?uv(rays[i]):[-1,-1])
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  gl.disableVertexAttribArray(corner);gl.enable(gl.DEPTH_TEST)
 }
 return {paint,click,draw}
}
