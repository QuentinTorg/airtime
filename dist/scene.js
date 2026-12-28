// Shared 3D path. The editor uses parallel projection, the front car uses a perspective lens.
function atDistance(m){
 if(m<0&&ride?.rearOverrun||m>lengths.at(-1)&&ride?.overrun)return pointFrame(m)[0]
 m=Math.min(lengths.at(-1),Math.max(0,m))
 let lo=0,hi=points.length-1
 while(hi-lo>1){let k=(lo+hi)>>1;if(lengths[k]<m)lo=k;else hi=k}
 let a=points[lo],b=points[hi],f=(m-lengths[lo])/(lengths[hi]-lengths[lo])
 return a.slice(0,6).map((v,i)=>v+(b[i]-v)*f)
}
function night(){return light==='night'||light==='auto'&&dark}
function offset(p,r,h,f=0){
 let [forward,right,up]=basis(p)
 return V.add(V.add(V.add(p,right,r),up,h),forward,f)
}
function lens(s){
 const {eye,f:forward,r:right,u:up}=cameraFrame(s),f=rideFocal()
 function cast(q){
 let v=V.diff(q,eye),d=V.dot(v,forward)
 return [W/2+f*V.dot(v,right)/d,H*.45-f*V.dot(v,up)/d,d,f/d]
 }
 rideBackdrop({eye,f:forward,r:right,u:up},f)
 return cast
}
let forest=[],seed=332
function randomUnit(){seed=seed*16807%2147483647;return seed/2147483647}
for(let i=0;i<950;i++){let x=randomUnit()*48-24,y=randomUnit()*42-21
 if((Math.abs(x)>10||Math.abs(y)>5.3)&&Math.sin(.55*x)+Math.cos(.9*y)>.2)forest.push([x,y,0,.7+1.5*randomUnit()])}
let previousPath,trees
// A fixed world-space shoreline, independent of the track pitch and camera roll.
const lakeHeight=.14
function lakePoint(p,j,k=1,h=lakeHeight){
 const a=j*TAU/48,scale=1+.07*Math.sin(3*a)+.046*Math.cos(5*a)
 return offset(p,Math.sin(a)*k*3.1*scale,h,Math.cos(a)*k*2.3*stride(p[3])*scale)
}
function lakeCenter(path,i){
 return path[i][10]==='water'&&path[i-8]?.[10]==='water'&&path[i-9]?.[10]!=='water'
}
function clearTrees(path){
 if(previousPath===path)return trees
 previousPath=path
 const rails=allRails(path)
 const lakes=path.filter((p,i)=>lakeCenter(path,i))
 trees=forest.filter(([x,y,,h])=>!lakes.some(p=>Math.hypot(x-p[0],y-p[1])<4.1+h*.3)&&
  !rails.some(p=>(x-p[0])**2+(y-p[1])**2<(1.48+h*.29)**2))
 return trees
}
// Faceted evergreens in track coordinates, including the undersides seen from below.
function pine([x,y,,height],dark,face){
 const h=height*.82
 for(let [bottom,top,radius,colors] of [
  [0,.33,.034,['#875537','#633b27','#714429']],
  [.2,.78,.29,dark?['#186155','#165347','#267562']:['#438f4c','#217150','#328451']],
  [.48,1,.22,dark?['#227666','#186155','#298678']:['#74b957','#278357','#54a455']]]){
  const ring=(j,z)=>[x+Math.cos(j*TAU/6)*radius*h,y+Math.sin(j*TAU/6)*radius*h,z*h]
  for(let j=0;j<6;j++){
   let a=ring(j,bottom),b=ring(j+1,bottom)
   if(!bottom)face([a,b,ring(j+1,top),ring(j,top)],colors[j>>1])
   else{
    face([a,b,[x,y,top*h]],colors[j>>1])
    face([a,b,[x,y,(bottom-.055)*h]],colors[1])
   }
  }
 }
}
function scene(first,s,ghost){
 let dark=night(),sun=light==='dusk'
 let cast=first?lens(s):p=>[...projectPoint(p),p[2]*Math.sin(pitch)+(p[0]*Math.sin(angle)+p[1]*Math.cos(angle))*Math.cos(pitch),S]
 if(!first){
 if(toy&&ride)roomOverview()
 else{
 let grad=c.createLinearGradient(0,0,0,H);grad.addColorStop(0,toy?(dark?'#624543':'#f9dca5'):dark?'#1f403d':sun?'#ffcc85':'#c3e394');grad.addColorStop(1,toy?(dark?'#3e3136':'#d9a769'):dark?'#10282b':sun?'#b08362':'#9acf83');c.fillStyle=grad;c.fillRect(0,0,W,H)
 if(toy){
 for(let j=-48;j<48;j++){
 world([[-70,j+.22,0],[70,j+.22,0]],'#7936120c',S*.34)
 if(j%3===0)world([[-70,j,0],[70,j,0]],'#7942153a',1.2)
 }}
 }
 if(!ride){
 let n=1+Math.ceil((W+H)/S/Math.sin(pitch)),cx=-X/S,cy=-Y/S/Math.sin(pitch),xx=Math.floor(cx*Math.cos(angle)+cy*Math.sin(angle)),yy=Math.floor(cy*Math.cos(angle)-cx*Math.sin(angle))
 for(let i=-n;i<=n;i+=Math.max(1,Math.floor(10/S))){world([[xx+i,yy-n,0],[xx+i,yy+n,0]],dark?'#8ac7b832':'#ffffff55',1);world([[xx-n,yy+i,0],[xx+n,yy+i,0]],dark?'#8ac7b832':'#ffffff55',1)}
 }
 let shadow=[]
 for(let p of points){
  if(p[10]==='air'){if(shadow.length>1)world(shadow,'#173f3b25',S*.44);shadow=[]}
  else shadow.push([p[0]+p[2]*.13,p[1]+p[2]*.075,0])
 }
 if(shadow.length>1)world(shadow,'#173f3b25',S*.44)
 }
 clearTrees(points)
 if(first&&!toy&&drawMesh(first,s,ghost))return
 let queue=[]
 function visible(p){return !first||p[2]>.055}
 function enqueue(p,fn,shift=0){if(visible(p))queue.push([(first?-p[2]:p[2])+shift,fn])}
 function stroke(a,b,col,w){
 if(!visible(a)||!visible(b))return
 line([a,b],col,Math.max(.6,w*(a[3]+b[3])*.5))
 }
 // Clip a support in world space, then project both of its widths.
 // Split long depth spans so the painter can layer rails between sections.
 function support(a,b,radius,col){
  let l=cast(a),r=cast(b)
  if(!first){enqueue(l,()=>stroke(l,r,col,2*radius),-.24);return}
  if(l[2]>r[2]){[a,b]=[b,a];[l,r]=[r,l]}
  if(r[2]<.09||l[2]>80)return
  if(l[2]<.09)l=cast(V.add(a,V.diff(b,a),(.09-l[2])/(r[2]-l[2])))
  const dx=r[0]-l[0],dy=r[1]-l[1],length=Math.hypot(dx,dy)
  if(!Number.isFinite(length)||length<.01)return
  const nx=-dy/length,ny=dx/length
  let start=l
  const count=Math.min(16,Math.max(1,Math.ceil(Math.log(r[2]/l[2])/Math.log(1.4))))
  for(let j=1;j<=count;j++){
   const t=j/count,scale=l[3]+t*(r[3]-l[3])
   const end=[l[0]+dx*t,l[1]+dy*t,rideFocal()/scale,scale]
   const margin=Math.max(1,start[3]*radius)
   if(Math.max(start[0],end[0])>=-margin&&Math.min(start[0],end[0])<=W+margin&&
      Math.max(start[1],end[1])>=-margin&&Math.min(start[1],end[1])<=H+margin){
    const edge=(p,k)=>[p[0]+nx*k*Math.max(.35,radius*p[3]),p[1]+ny*k*Math.max(.35,radius*p[3])]
    const poly=[edge(start,-1),edge(start,1),edge(end,1),edge(end,-1)]
    enqueue([0,0,(start[2]+end[2])/2],()=>line(poly,col,0,true))
   }
   start=end
  }
 }
 function face(ps,col){if(ps.every(visible))line(ps,col,0,true)}
 let toyIndex=0;for(let t of trees){if(toy&&toyIndex++%14)continue
 if(toy&&ride){let {origin,scale}=backdrop;if(Math.max(Math.abs(t[0]-origin[0]),Math.abs(t[1]-origin[1]))>13*scale)continue}
 if(first&&!toy){
  pine(t,dark,(verts,col)=>{
   let ps=verts.map(cast)
   if(ps.every(visible))enqueue([0,0,ps.reduce((v,q)=>v+q[2],0)/ps.length],()=>face(ps,col))
  })
  continue
 }
 let foot=cast(t),[x,y,d,m]=foot,h=m*t[3]
 if(!visible(foot)||x<-h||x>W+h||y<-h||y>H+h)continue
 if(toy){
 let n=Math.round(Math.abs(t[0]*3))%4,j=cast([t[0]+Math.sin(t[1])*t[3],t[1]+Math.cos(t[1])*t[3],.03])
 if(!visible(j)||first&&d<1)continue
 let col=['#e63d45','#2780cf','#7253c7','#0c9978'][n]
 const point=t=>foot.map((v,i)=>v+(j[i]-v)*t)
 stroke(foot,j,col,.076)
 stroke(point(.13),point(.87),col,.122)
 for(let v of [0,1]){
  let dir=v?-1:1
  stroke(point(v),point(v+.044*dir),col,.145)
  stroke(point(v+.105*dir),point(v+.13*dir),col,.149)
 }
 stroke(point(.15),point(.85),'#ffffff50',.033)
 continue
 }
 if(!first){c.fillStyle='#25482c30';c.beginPath();c.ellipse(x+h*.13,y,h*.36,h*.145,0,0,7);c.fill()}
 enqueue(foot,()=>{
 let p=cast([t[0],t[1],t[3]])
 if(!visible(p))return
 let dx=p[0]-x,dy=p[1]-y
 if(!first&&pitch>1.28){
  let top=[x,y+dy]
  for(let i=0;i<6;i++){
   let edge=a=>[x+Math.cos(a)*h*.28,y+Math.sin(a)*h*.28]
   line([top,edge(i*Math.PI/3),edge((i+1)*Math.PI/3)],(dark?['#237866','#16574c','#3d9580']:['#4d9e51','#268354','#77b858'])[i>>1],0,true)
  }
  return
 }
 stroke(foot,p,'#845435',.095)
 for(let j=0;j<2;j++){
 let k=.74+.26*j,w=h*(.31-.08*j),v=k-.55
 let a=[x+k*dx,y+k*dy],b=[x+v*dx,y+v*dy]
 let edge=[b[0],b[1]+.125*h]
 line([a,[b[0]-w,b[1]],edge,[b[0]+w,b[1]]],dark?'#186155':j?'#278357':'#217152',0,true)
 line([a,[b[0]-w,b[1]],edge],dark?'#278575':j?'#74b957':'#4b9f4e',0,true)
 }
 })
 }
 if(!first||toy){
  queue.sort((a,b)=>a[0]-b[0]);for(let item of queue)item[1]();queue=[]
  if(drawMesh(first,s,ghost))return
 }
 // Clip broad water polygons at the eye so the lake stays visible on entry.
 function lakeFace(ps,col){
  if(first){
   const near=.06,clipped=[]
   let a=ps.at(-1),d=cast(a)[2]
   for(let b of ps){
    let e=cast(b)[2]
    if((d>near)!==(e>near))clipped.push(V.add(a,V.diff(b,a),(near-d)/(e-d)))
    if(e>near)clipped.push(b)
    a=b;d=e
   }
   ps=clipped
  }
  if(ps.length>=3)face(ps.map(cast),col)
 }
 const wood=kit()==='wood',single=kit()==='single',hanging=kit()==='hanging'
 if(!toy)(wood?timberRig:hanging?hangingRig:bridgeRig)(points,support)
 function rails(arr,preview){
 let last
 for(let i=0;i<arr.length;i++){
 let p=arr[i],height=hanging?.64:0,mid=cast(hanging?offset(p,0,height):p)
 let l=cast(offset(p,-.21,height)),r=cast(offset(p,.21,height)),center=cast(offset(p,0,hanging?.76:-.09)),prev=last
 last=[l,r,center]
 if((p[9]?arr[i-1]:p)?.[10]==='air'){
  if(!ride&&i%2&&prev)stroke(prev[2],center,'#ffe67b',.05)
  continue
 }
 if(lakeCenter(arr,i)){
  for(let [k,col] of [[1.08,'#93b577'],[1.035,'#efd592'],[1,'#9dece1'],[.96,'#37bec9'],[.78,'#149ab9']]){
   lakeFace(Array.from({length:48},(_,j)=>lakePoint(p,j,k)),col)
  }
  for(let j=0;j<36;j++){
   let v=lakePoint(p,j*13,.2+.7*((j*.37)%1))
   stroke(cast(v),cast(V.add(v,[.12,.04,0])),'#a3eff1',.012)
  }
 }
 if(!toy&&!wood&&!hanging&&!preview&&i%8===0&&steelPost(arr,p)){
  const base=[p[0],p[1],0],head=offset(p,0,-.1),col=dark?'#8aaab0':'#354e56'
  support(base,head,.055,col)
  for(let k of [-1,1])support(head,offset(p,k*.21,0),.04,col)
  if(!first){
   const foot=cast(base)
   enqueue(foot,()=>dot(foot[0],foot[1],Math.min(24,foot[3]*.11),'#75868a'),-.25)
  }
 }
 if(!visible(mid)||first&&mid[2]>55)continue
 let driveColor={lift:'#ffd243',brake:'#e24752',launch:'#17bff6'}[p[6]]
 if(!prev)continue
 enqueue(mid,()=>{
 let tone=p[8]===selected?'#e838a3':p[10]==='switch'&&!heat?(p.alt?'#f49122':'#048b9b'):colorAt((arr.offset||0)+i),col=preview?'#087b86':tone||(toy?'#1d64ab':'#ab341c'),highlight=preview?'#94fff0':tone||(toy?'#21608c':'#ff843d')
 if(p[10]==='water'&&!tone){col='#137b90';highlight='#69cbd1'}
 if(p[6]==='station'&&!preview){
 for(let side of [-1,1]){let q=arr[i-1]
 face([cast(offset(q,side*.31,-.02)),cast(offset(p,side*.31,-.02)),cast(offset(p,side*.76,-.02)),cast(offset(q,side*.76,-.02))],i%2?'#c78d55':'#e2ae6e')
 stroke(cast(offset(q,side*.7,.16)),cast(offset(p,side*.7,.16)),'#f7f1ca',.043)
 if(i%4===0)stroke(cast(offset(p,side*.7,.16)),cast(offset(p,side*.7,0)),'#f7f1ca',.045)
 }}
 if(hanging){
  let rail=preview?'#28daca':tone||'#0dbab8'
  stroke(prev[2],center,driveColor||tone||'#085778',.115)
  for(let k=0;k<2;k++)stroke(prev[k],k?r:l,rail,.087)
  if(i%2===0){stroke(l,r,'#137b94',.065);stroke(mid,center,'#137b94',.075)}
  return
 }
 if(single){
  stroke(prev[2],center,tone||'#443180',.265)
  stroke(cast(arr[i-1]),mid,driveColor||tone||(preview?'#25deca':'#a78afa'),.18)
  return
 }
 if(wood&&!preview&&!tone){col='#894620';highlight='#efbc7d'}
 stroke(prev[2],center,driveColor||col,driveColor?.16:.095)
 if(i%2===0)stroke(l,r,preview?'#daffff':p[10]==='water'?'#217e9c':toy?'#ffd026':wood?'#c17c39':'#e65024',toy?.05:.073)
 if(toy&&!preview)for(let k of [-1,1]){
 let v=cast(offset(p,k*.2,-.15))
 stroke(v,cast(offset(arr[i-1],k*.2,-.15)),'#214867',.042)
 if(i%4===0){
 let at=(x,y)=>cast(offset(p,k*.21,y-.15,x))
 stroke(at(-.13,-.04),at(.13,-.04),'#d89812',.023)
 for(let a=0;a<5;a++){
  let t=a*Math.PI/4
  for(let side of [-1,1])stroke(v,at(.133*Math.cos(t)-side*.027*Math.sin(t),.133*Math.sin(t)+side*.027*Math.cos(t)),'#ffcb1d',.023)
 }
 stroke(at(0,-.01),at(0,.01),'#ffd43a',.084)
 }else if(i%2===0)stroke(v,k>0?r:l,'#17825b',.046)
 }
 for(let j=0;j<2;j++){
 let q=j?r:l
 if(first){
 // Draw a rail as a ribbon with a continuous crown, avoiding rings at each joint.
 let old=arr[i-1],side=j?.21:-.21
 for(let [width,h,color] of [[.047,0,col],[.031,.016,highlight]]){
 face([cast(offset(old,side-width,h)),cast(offset(old,side+width,h)),cast(offset(p,side+width,h)),cast(offset(p,side-width,h))],color)
 }
 }else{stroke(prev[j],q,col,.093);stroke(prev[j],q,highlight,.051)}
 }
 if(driveColor&&i%2===0)stroke(cast(offset(p,-.064,-.045)),cast(offset(p,.064,-.045)),'#263a44',.044)
 },preview?10000:.04)
 }
 }
 if(toy)toyRig(points,support)
 rails(points,false)
 for(const lane of extraRails(points)){
  if(toy)toyRig(lane,support)
  else (wood?timberRig:hanging?hangingRig:bridgeRig)(lane,support)
  rails(lane,false)
 }
 if(ghost){
  const preview=[plan?.anchor||tip,...ghost]
  rails(preview,true)
  for(const lane of extraRails(preview))rails(lane,true)
 }
 vehicles(s,first,([p,f,r,u],train)=>{
 let q=(x,y,z)=>cast(V.add(V.add(V.add(p,f,x),r,y),u,z))
 enqueue(cast(p),()=>{
 if(hanging){
  const paint=carPaint(train)
  stroke(q(0,-.245,.54),q(0,.245,.54),'#17374e',.105)
  for(let y of [-.155,.155]){
   stroke(q(-.1,y,.54),q(-.1,y,.28),'#354e64',.072)
   face([q(-.11,y-.12,.13),q(-.11,y+.12,.13),q(-.11,y+.12,.43),q(-.11,y-.12,.43)],paint)
   stroke(q(-.07,y,.15),q(.09,y,.15),paint,.165)
   for(let side of [-.08,.08])stroke(q(-.08,y+side,.38),q(.098,y+side,.21),'#ffdf77',.036)
  }
  return
 }
 for(let k of [-1,1]){
 face([q(-.32,.29*k,.07),q(.32,.29*k,.07),q(.32,.29*k,.36),q(-.32,.29*k,.36)],'#0e6293')
 face([q(.32*k,-.29,.07),q(.32*k,.29,.07),q(.32*k,.29,.36),q(.32*k,-.29,.36)],'#104165')
 }
 face([q(-.32,-.29,.36),q(.32,-.29,.36),q(.32,.29,.36),q(-.32,.29,.36)],train?'#ff6374':wood?'#be4336':single?'#9aea36':toy?'#ff9e2a':'#4ad0e6')
 stroke(q(-.12,-.16,.45),q(-.12,.16,.45),'#173d55',.2)
 stroke(q(.24,-.21,.38),q(.24,.21,.38),'#f9faf5',.06)
 },.55)
 },(p,w,col,a,part)=>{
  const v=cast(p)
  enqueue(v,()=>{
   let size=Math.max(1,v[3]*w)
   if(part==='wheel'){dot(v[0],v[1],size,col);dot(v[0],v[1],size*.4,'#e1eef1')}
   else if(part){
    c.save();c.translate(v[0],v[1]);c.rotate(a);c.fillStyle=col
    c.fillRect(-size,-size*.4,2*size,size*(part==='bar'?.25:.85))
    if(part==='seat')c.fillRect(-size,-size,size*.46,size)
    c.restore()
   }else dot(v[0],v[1],size,col)
  },.6)
 })
 queue.sort((a,b)=>a[0]-b[0]);for(let item of queue)item[1]()
}
