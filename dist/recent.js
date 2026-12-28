// Draw only the route, skipping the simulation, scenery mesh and clearance solver.
function drawRecent(canvas,item){
 const path=route(item.t)
 if(!path?.length)return false
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const type=item.toy?'toy':item.kit
 const rail=({toy:'#1258b7',wood:'#8a431f',single:'#623caf',hanging:'#007879'})[type]||'#db4113'
 const sky=c.createLinearGradient(0,0,0,h*.74)
 sky.addColorStop(0,type==='toy'?'#ffbc60':'#88d6fa')
 sky.addColorStop(1,'#fff4c2')
 c.fillStyle=sky;c.fillRect(0,0,w,h)
 c.fillStyle='#fffad3';c.beginPath();c.arc(34,27,16,0,7);c.fill()
 c.fillStyle=type==='toy'?'#ffd490':'#b2db91';c.fillRect(0,h*.67,w,h*.33)
 // Choose the angle that fills the landscape frame best without cropping.
 let best=0,view
 for(const yaw of [.39,-.39,1.18,-1.18]){
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  const a=Math.cos(yaw),b=Math.sin(yaw)
  for(const [x,y,z] of allRails(path)){
   const u=x*a-y*b,v=(x*b+y*a)*.44
   x0=Math.min(x0,u);x1=Math.max(x1,u)
   y0=Math.min(y0,v-.9*z);y1=Math.max(y1,v)
  }
  const scale=Math.min((w-26)/(x1-x0),(h-20)/(y1-y0))
  const area=scale*scale*(x1-x0)*(y1-y0)
  if(area>best){best=area;view={a,b,scale,cx:(x1+x0)/2,cy:(y1+y0)/2}}
 }
 if(!view)return false
 const {a,b,scale,cx,cy}=view
 c.lineCap='round';c.lineJoin='round'
 const stroke=(col,width)=>{c.strokeStyle=col;c.lineWidth=width;c.stroke()}
 const pts=[]
 let prev=-100
 c.beginPath()
 for(const segment of [path,...extraRails(path)]){
 pts.push(null)
 for(const point of segment){
  const [x,y,z]=point,kind=point[10]
  if(kind==='air'){pts.push(null);continue}
  const u=w/2+(x*a-y*b-cx)*scale,v=h/2+((x*b+y*a)*.44-cy)*scale,t=v-.9*z*scale
  if(Math.abs(u-prev)>10&&v>t+3){
   c.moveTo(u,v);c.lineTo(u,t);prev=u
  }
  const last=pts.at(-1)
  if(!last||Math.abs(last[0]-u)+Math.abs(last[1]-t)>.7)pts.push([u,t])
 }
 }
 stroke('#2b465a99',2)
 c.beginPath()
 let pen=false
 for(const p of pts){
  if(!p){pen=false;continue}
  if(pen)c.lineTo(...p)
  else c.moveTo(...p)
  pen=true
 }
 const width=path.length>500?3.7:5.5
 stroke('#fff8de',width+1.6);stroke(rail,width)
 return true
}

const recentImages=new Map()
function showRecent(list){
 const shelf=$('#shelf')
 shelf.innerHTML=list.length?'<summary>Recent coasters · '+list.length+'</summary>'+list.map((item,i)=>{
  const label=types[item.toy?'toy':item.kit]?.name||'Steel'
  const date=new Date(item.date).toLocaleString(undefined,{month:'short',day:'numeric'})
  return '<button onclick="restore('+i+')"><canvas width="216" height="120" aria-hidden="true"></canvas><span><strong>'+escapeName(item.name||'Untitled')+'</strong><small>'+label+' · '+item.t.length+' '+(item.t.length===1?'piece':'pieces')+' · '+date+'</small></span></button>'
 }).join(''):''
 let index=0,queued=false
 function schedule(){
  if(queued||!shelf.open||index>=list.length)return
  queued=true
  requestAnimationFrame(()=>{
   queued=false
   if(shelf.ontoggle!==schedule||!menu.open||!shelf.open)return
   const canvas=shelf.querySelectorAll('canvas')[index],item=list[index++]
   try{
    const key=JSON.stringify([item.kit,item.toy,item.t])
    let image=recentImages.get(key)
    if(!image){
     image=document.createElement('canvas')
     image.width=canvas.width;image.height=canvas.height
     if(drawRecent(image,item)){
      recentImages.set(key,image)
      if(recentImages.size>8)recentImages.delete(recentImages.keys().next().value)
     }else image=null
    }
    if(image)canvas.getContext('2d').drawImage(image,0,0)
    else canvas.hidden=true
   }catch{canvas.hidden=true}
   schedule()
  })
 }
 shelf.ontoggle=schedule
 schedule()
}
