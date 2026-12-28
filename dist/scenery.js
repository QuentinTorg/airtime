// Project fixed world geometry through the same lens as the train.
// Clip in camera space before division so a passing wall never flips across the view.
let roomStyle='bedroom',backdrop
function sceneryModel(){
 const key=[toy,roomStyle,night(),light].join()
 if(!backdrop||backdrop.path!==points||backdrop.key!==key)
  backdrop={path:points,key,...buildScenery()}
 return backdrop
}
// The two walls nearest the viewer are cut away. Foreground furniture fades
// with its wall so that it never sits between the camera and the train.
function roomOverview(){
 const model=sceneryModel()
 const {origin,scale,layers,boxes}=model
 const key=[W,H,S,X,Y,angle,pitch].join()
 if(model.cache&&model.frame===key){c.drawImage(model.cache,0,0,W,H);return}
 let sn=Math.sin(angle),cs=Math.cos(angle),sp=Math.sin(pitch),cp=Math.cos(pitch)
 let [ox,oy]=projectPoint(origin),m=S*scale
 let axis=[sn,cs,-sn,-cs],eye=[cp*sn,cp*cs,sp]
 const project=([x,y,z])=>[ox+m*(cs*x-sn*y),oy+m*(sp*(sn*x+cs*y)-cp*z)]
 const paint=(face,color)=>{
  let path=face.map(project)
  if(path.every(p=>p[0]<-2)||path.every(p=>p[0]>W+2)||path.every(p=>p[1]<-2)||path.every(p=>p[1]>H+2))return
  line(path,color,0,true)
  c.closePath();c.strokeStyle=color;c.lineWidth=.65;c.stroke()
 }
 let grad=c.createLinearGradient(0,0,0,H)
 grad.addColorStop(0,night()?'#222337':'#aecdd3')
 grad.addColorStop(1,night()?'#34354a':'#e1e7d9')
 c.fillStyle=grad;c.fillRect(0,0,W,H)
 for(let i=0;i<4;i++){
  if(axis[i]<=0)continue
  let x=[1,0,-1,0][i],y=[0,1,0,-1][i]
  let end=(k,z)=>[25*(x-k*y),25*(y+k*x),z]
  paint([end(-1,0),end(1,0),end(1,-.55),end(-1,-.55)],'#956039')
 }
 for(let [face,col,wall] of layers){
  if(wall===-2||wall>=0&&axis[wall]>=0)continue
  paint(face,col)
 }
 const visible=boxes.filter(b=>b.wall>=0&&axis[b.wall]<0)
 visible.sort((a,b)=>a.wall===b.wall?a.order-b.order:axis[a.wall]-axis[b.wall])
 for(let b of visible){
  c.globalAlpha=Math.min(1,-axis[b.wall]*7)
  for(let [face,col,a,sign] of b.faces)if(sign*eye[a]>1e-6)paint(face,col)
 }
 c.globalAlpha=1
 if(night()||light==='dusk'){
  c.fillStyle=night()?'#17204677':'#ff925422';c.fillRect(0,0,W,H)
 }
 // Cache only stationary views. The train and controls remain live.
 if(typeof OffscreenCanvas!=='undefined'&&view!==4&&!frame&&cv.width*cv.height<=5000000){
  if(!model.cache||model.cache.width!==cv.width||model.cache.height!==cv.height)
   model.cache=new OffscreenCanvas(cv.width,cv.height)
  model.cache.getContext('2d').drawImage(cv,0,0)
  model.frame=key
 }
}
function rideBackdrop(camera,focal){
 let {eye,f,r,u}=camera
 let {origin,scale,layers,boxes,sky}=sceneryModel()
 let e=V.diff(eye,origin).map(x=>x/scale)
 c.fillStyle=sky;c.fillRect(0,0,W,H)
 function paint(face,color){
  let ps=[],near=.0001
  for(let v of face){
   let d=V.diff(v,e)
   ps.push([V.dot(d,r),V.dot(d,u),V.dot(d,f)])
  }
  let clip=[],a=ps.at(-1)
  for(let b of ps){
   if((a[2]>near)!==(b[2]>near))clip.push(V.add(a,V.diff(b,a),(near-a[2])/(b[2]-a[2])))
   if(b[2]>near)clip.push(b)
   a=b
  }
  if(clip.length<3)return
  let pts=clip.map(([x,y,z])=>[W*.5+focal*x/z,H*.45-focal*y/z])
  if(pts.every(p=>p[0]<0)||pts.every(p=>p[0]>W)||pts.every(p=>p[1]<0)||pts.every(p=>p[1]>H))return
  line(pts,color,0,true)
  c.closePath();c.strokeStyle=color;c.lineWidth=.65;c.stroke()
 }
 for(let [face,col] of layers)paint(face,col)
 for(let b of boxes)b.d=b.center.reduce((d,x,i)=>d+(x-e[i])**2,0)
 boxes.sort((a,b)=>b.d-a.d)
 for(let b of boxes)for(let [face,col,axis,sign,limit] of b.faces)
  if(sign*(e[axis]-limit)>0)paint(face,col)
 if(night()&&toy){c.fillStyle='#17204677';c.fillRect(0,0,W,H)}
 else if(light==='dusk'){c.fillStyle='#ff925422';c.fillRect(0,0,W,H)}
}
function buildScenery(){
 let lo=[Infinity,Infinity,0],hi=[-Infinity,-Infinity,0]
 for(let p of points.some(p=>p.alt)?allRails(points):points)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}
 let origin=lo.map((x,i)=>(hi[i]+x)/2);origin[2]=0
 let scale=Math.max(1,(hi[0]-lo[0])/26,(hi[1]-lo[1])/26,(hi[2]+2)/14)
 let layers=[],boxes=[],dark=night(),sun=light==='dusk'
 let wall=-2
 const add=(face,c)=>layers.push([face,c,wall])
 const plane=(x,y,w,h,z,c)=>add([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],c)
 let sky=dark?'#15264d':sun?'#ffca98':'#a0dafa'
 if(!toy){
  // Concentric ridges, fixed peaks and foothills. No camera-relative scaling.
  for(let band=0;band<3;band++){
   let radius=[185,122,85][band]
   function ridge(i,z){
    let a=i*Math.PI/64
    let h=17-4*band+4*Math.sin(5*a+band)+3*Math.cos(11*a-band)+1.6*Math.sin(23*a+band)+Math.sin(41*a)
    return [radius*Math.cos(a),radius*Math.sin(a),z??h]
   }
   for(let i=0;i<128;i++){
    let a=ridge(i),b=ridge(i+1)
    let palette=dark?['#334870','#293955','#1b3845']:sun?['#b98c92','#9a7582','#596976']:['#91b4cd','#6d9fa4','#508878']
    add([a,b,ridge(i+1,-60),ridge(i,-60)],palette[band])
    if(!band&&a[2]>20&&b[2]>20)add([a,b,ridge(i+1,19.5),ridge(i,19.5)],dark?'#6683a7':'#edf7ff')
   }
  }
  plane(-58,-58,116,116,-.01,dark?'#1b3b37':sun?'#af9c52':'#82b860')
  return {layers,boxes,origin,scale,sky}
 }
 const living=roomStyle==='living',cream='#fff2d7',wood='#a56640',deep='#674538'
 sky=cream
 const shade=(col,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(col.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')
 function block(x,y,z,w,l,h,col){
  let center=[x,y,z],size=[w,l,h],faces=[]
  for(let a=0;a<3;a++)for(let s of [-1,1]){
   let limit=center[a]+s*size[a]/2
   let face=[[-1,-1],[1,-1],[1,1],[-1,1]].map(uv=>center.map((v,i)=>i===a?limit:v+size[i]*uv[(i+2-a)%3]/2))
   faces.push([face,shade(col,a===2?s>0?1:.58:a===1?.85:.94),a,s,limit])
  }
  boxes.push({faces,center,wall,order:boxes.length})
 }
 plane(-25,-25,50,50,20,'#ffefd8')
 wall=-1
 plane(-25,-25,50,50,-.02,'#ce925b')
 for(let i=-25;i<25;i+=2)plane(-25,i,50,1.92,-.019,i%4===-1?'#e3af78':'#eabd85')
 // Low-pile rug with woven borders around the clear play area.
 const trim=living?'#477f78':'#456897', field=living?'#e7dab2':'#f3daa8'
 plane(-15.3,-14,31,28.6,-.016,'#bb8655')
 for(let [a,col] of [[0,trim],[.18,cream],[.32,trim],[.73,cream],[.85,trim],[.95,field]])
  plane(-15.5+a,-14+a,31-2*a,28-2*a,-.01,col)
 for(let k of [-1,1]){
  for(let j=-13;j<=13;j++)plane(k<0?-15.95:15.51,j+.1,.44,.55,-.012,cream)
  for(let j=-14;j<=14;j++){
   let y=13.48*k
   add([[j-.32,y,0],[j,y-.16,0],[j+.32,y,0],[j,y+.16,0]],cream)
  }
 }
 for(let i=0;i<4;i++){
  wall=i
  let a=i*Math.PI/2,cs=Math.round(Math.cos(a)),sn=Math.round(Math.sin(a))
  let P=(x,z,d=0)=>[(25-d)*cs-x*sn,(25-d)*sn+x*cs,z]
  function panel(x,z,w,h,col){add([P(x,z),P(x+w,z),P(x+w,z+h),P(x,z+h)],col)}
  function disc(x,z,r,col){add(Array.from({length:36},(_,j)=>P(x+r*Math.cos(j*Math.PI/18),z+r*Math.sin(j*Math.PI/18))),col)}
  function item(x,d,z,w,l,h,col){
   let [X,Y]=P(x,z,d);block(X,Y,z,cs?l:w,cs?w:l,h,col)
  }
  panel(-25,0,50,20,living?['#e4bf99','#679f95','#eed4ad','#e4bf99'][i]:['#84b4c6','#46748c','#a2c7ce','#93bbcb'][i])
  panel(-25,0,50,.9,cream);panel(-25,19.4,50,.6,cream)
  if(i===0||i===1){
   panel(-9,5,18,12.5,cream);panel(-8.6,5.4,17.2,11.7,dark?'#263577':sky)
   disc(-4.8,14.2,1.45,dark?'#fffae2':'#ffe48d')
   for(let j=0;j<10;j++){
    let x=-8.5+j*1.7
    add([P(x,5.4),P(x+.85,7.4+Math.cos(j*3)),P(x+1.7,5.4)],dark?'#183745':'#599888')
   }
   for(let j of [-3,2.8])panel(j,5.2,.27,12,cream)
   panel(-9,11,18,.28,cream)
   panel(-12,17.6,24,.3,deep)
   for(let k of [-1,1])for(let j=0;j<6;j++)panel(k*9.3-1.8+j*.6,3.1,.62,14.5,shade(living?'#48877e':'#e98b45',j%2?.83:1))
   item(0,.45,5,18.7,.9,.34,cream)
  }else{
   // Framed landscape and orbit prints.
   for(let x of [-7,6]){
    panel(x-4.7,9,9.4,8,deep);panel(x-4.42,9.3,8.84,7.4,cream)
    panel(x-3.95,9.8,7.9,6.4,x<0?'#28465f':'#ef9768')
    disc(x,13,2,x<0?'#ffba50':'#ffe2a2')
    if(x<0)add([P(x-3.6,11.9),P(x+3.6,14.5),P(x+3.6,14),P(x-3.6,11.4)],cream)
    else add([P(x-3.95,9.8),P(x-1.2,13.4),P(x+1,11.2),P(x+2.1,12.6),P(x+3.95,9.8)],'#24676a')
   }
  }
  if(i===3){
   add([P(-18,0),P(12,0),P(12,0,10.5),P(-10.6,0,10.5),P(-10.6,0,6),P(-18,0,6)],'#b37b50')
   let fabric=living?'#207976':'#325d9e'
   item(0,1,3.5,21,1.4,7,living?fabric:wood)
   item(0,5,1,20,9,2,living?fabric:deep)
   item(0,5,2.6,20,9,1.4,living?fabric:cream)
   if(living){
    for(let k of [-1,1])item(10*k,4.6,3,2,8.6,4,fabric)
    for(let j=-1;j<=1;j++){
     item(j*6,2.6,4.7,5.9,2,5,'#38958a')
     item(j*6,6.2,2.9,5.9,5,1.4,'#50ac99')
    }
   }else{
    item(0,7,3.2,20.2,6.5,1.2,fabric)
    for(let j=0;j<3;j++)item(0,4.5+j*.58,3.84,20.2,.23,.08,'#81bfdf')
    item(0,9.45,3.84,20.2,.25,.08,'#81bfdf')
   }
   for(let k of [-1,1])item(5.7*k,living?4:2.8,living?5:3.9,living?3.2:7.4,2.4,living?3.1:1.45,living?'#f6bd58':cream)
   item(-15,2.7,2,5,5,4,wood);item(-15,2.7,5.4,.45,.45,3,deep)
   item(-15,2.7,7.5,3.8,3.8,2.6,'#ffcf69')
  }
  if(i===2||i===0){
   let x=i===0?15:-14
   add([P(x-4.5,0),P(x+4.5,0),P(x+4.5,0,4),P(x-4.5,0,4)],'#b37b50')
   item(x,1.6,5,8,3,10,deep)
   for(let j=0;j<4;j++){
    item(x,1.8,.3+j*2.5,8,3.4,.3,wood)
    for(let k=0;k<9;k++){
     let h=1.3+.7*Math.abs(Math.sin(j*2+k*8))
     item(x-3+k*.75,3,.46+j*2.5+h/2,.65,1,h,['#d84c3a','#68bebb','#f5bd4d',cream,'#31527c'][(j+3*k)%5])
    }
   }
   item(x,1.8,10,8.3,3.6,.34,wood)
  }
 }
 wall=-2
 block(0,0,19.1,4,4,1,'#fff7cd')
 return {origin,scale,sky,layers,boxes}
}
