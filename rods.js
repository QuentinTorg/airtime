// The two rail beams and their bracing share one rig in the WebGL and Canvas renderers.
// Broad phase in plan view. In each nearby sampled train frame, clip the
// complete support segment against the car body, seat and wheel envelope.
const clearanceCache=new WeakMap(),rigCache=new WeakMap()
function supportClearance(path){
 if(path.layout)path=path.layout
 if(clearanceCache.has(path))return clearanceCache.get(path)
 const cells=new Map()
 for(let p of allRails(path)){
  let key=Math.floor(p[0])*65536+Math.floor(p[1])
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push([p,...basis(p)])
 }
 function clear(a,b,r,hits=null,headroom=.56){
  const d=V.diff(b,a),z0=Math.min(a[2],b[2])-1-r,z1=Math.max(a[2],b[2])+1+r
  const minX=Math.min(a[0],b[0])-.85-r,maxX=Math.max(a[0],b[0])+.85+r,minY=Math.min(a[1],b[1])-.85-r,maxY=Math.max(a[1],b[1])+.85+r
  const x1=Math.floor(Math.max(a[0],b[0])+1+r),y1=Math.floor(Math.max(a[1],b[1])+1+r)
  for(let x=Math.floor(Math.min(a[0],b[0])-1-r);x<=x1;x++)
   for(let y=Math.floor(Math.min(a[1],b[1])-1-r);y<=y1;y++){
    let nearby=cells.get(x*65536+y)
    if(!nearby)continue
    for(let frame of nearby){
     let p=frame[0]
     if(p[2]<z0||p[2]>z1)continue
     if(p[0]<minX||p[0]>maxX||p[1]<minY||p[1]>maxY)continue
     let lo=0,hi=1
     for(let j=1;j<=3;j++){
      let e=frame[j],v=V.dot(e,d)
      let q=(a[0]-p[0])*e[0]+(a[1]-p[1])*e[1]+(a[2]-p[2])*e[2]-(j===3?(headroom-.02)/2:0)
      let extent=(j===1?.405:j===2?.335:(headroom+.02)/2)+r
      if(Math.abs(v)<1e-9){if(Math.abs(q)>extent){lo=2;break}continue}
      let extentSigned=v<0?-extent:extent
      let t=(-extentSigned-q)/v,u=(extentSigned-q)/v
      if(t>lo)lo=t
      if(u<hi)hi=u
      if(lo>hi)break
     }
     if(lo<=hi){
      if(!hits)return false
      hits.push({lo,hi,p})
     }
    }
   }
  return !hits?.length
 }
 clearanceCache.set(path,clear)
 return clear
}
// Inverted runs need the crossbar on the spine side, above the riders.
// Only emit a complete frame after checking both legs against nearby rails.
function overheadPost(p,clear,emit,color,cap,w=.05){
 const mid=offset(p,0,-.22)
 for(const width of [.73,1.05,1.4]){
  const ends=[-width,width].map(k=>V.add(mid,[-Math.sin(p[3]),Math.cos(p[3]),0],k))
  const feet=ends.map(([x,y])=>[x,y,.02])
  if(!clear(...ends,w,null,.94)||feet.some((f,i)=>!clear(f,ends[i],w,null,.94)))continue
  for(let i=0;i<2;i++)emit(feet[i],ends[i],w,color)
  emit(...ends,w,cap)
  emit(mid,offset(p,0,-.09),w,cap)
  break
 }
}
function invertedRun(p){return inverted(p)&&p[7]==null&&(!p[10]||p[10]==='switch')}
function steelPost(path,p){
 if(invertedRun(p))return false
 if(p[7]!=null&&p[10]!=='slope')return false
 let bottom=[p[0],p[1],0],mid=offset(p,0,-.1),clear=supportClearance(path)
 return clear(bottom,mid,.055,null,.94)&&clear(bottom,[p[0],p[1],.08],.135,null,.94)
}
function toyRig(path,emit,socket){
 let cache=rigCache.get(path)
 if(!cache){cache=[];rigCache.set(path,cache)}
 let slot=+!!socket
 if(!cache[slot]){
  let commands=[]
  assembleRig(path,(...args)=>commands.push([0,args]),socket?(...args)=>commands.push([1,args]):null)
  cache[slot]=commands
 }
 for(let [joint,args] of cache[slot])(joint?socket:emit)(...args)
}
function assembleRig(path,emit,socket){
 const clear=supportClearance(path)
 function rod(a,b,r,...args){if(clear(a,b,r))emit(a,b,r,...args)}
 const red='#cc3034',steel='#677e88',blue='#154f84',yellow='#ffcb25',hub='#135681',green='#22916e'
 let last=null,step=path.length>1400?24:12
 const z=(p,h)=>[p[0],p[1],h]
 function joint(p,i,angle,foot=false){
  if(!clear(p,p,.125))return
  let col=i%4===0?green:hub
  if(socket)return socket(p,foot?green:hub,foot,
   [Math.cos(angle),Math.sin(angle),0],[0,0,1],[-Math.sin(angle),Math.cos(angle),0])
  // Preserve the radial silhouette even without GPU instancing.
  let x=Math.cos(angle),y=Math.sin(angle)
  for(let j=0;j<(foot?5:8);j++){
   let a=j*Math.PI/4,d=.12*Math.cos(a)
   rod(p,[p[0]+x*d,p[1]+y*d,p[2]+.12*Math.sin(a)],.025,col,4)
  }
 }
 for(let i=0;i<path.length;i+=step){
  let p=path[i],top=p[2]-.205
  if(p[10]==='air'||p[10]==='water'||p[10]==='cross'||p[7]!=null&&Math.abs(p[7])>.18||top<.06){last=null;continue}
  if(invertedRun(p)){overheadPost(p,clear,rod,steel,blue,.028);last=null;continue}
  // Skip the whole bay if a lower train would pass through a leg.

  let n=Math.min(12,Math.max(1,Math.round(top/1.38)))
  let width=p[6]==='lift'?.54:.42
  let side=k=>[p[0]-Math.sin(p[3])*width*k,p[1]+Math.cos(p[3])*width*k,0]
  let at=(k,j)=>z(side(k),.045+(top-.045)*j/n)
  if([-1,1].some(k=>!clear(at(k,0),at(k,n),.035))){last=null;continue}
  for(let k of [-1,1]){
   let foot=at(k,0),cap=at(k,n)
   rod(foot,cap,.022,steel,5)
   rod(cap,offset(p,k*.21,-.156),.028,blue,5)
   for(let j=0;j<=n;j++){
    let node=at(k,j);joint(node,i+j,p[3],j===0)
    if(j&&(top-.045)/n>.32&&socket){
     for(let end of [node[2]-.12,at(k,j-1)[2]+.12])
      rod(z(node,end-.023),z(node,end+.023),.034,'#98a6ab',6)
    }
    if(last&&Math.hypot(last.x-p[0],last.y-p[1])<2.7){
     let a=Math.round(j*last.n/n),q=last.at(k,a)
     if(j===0||j===n||j%2===0)rod(node,q,.019,j===0?steel:blue,4)
     if(j&&k===1){
      rod(node,last.at(k,Math.round((j-1)*last.n/n)),.021,red,5)
      if((i/step+j)%2===0)rod(at(k,j-1),q,.018,red,4)
     }else if(j&&k===-1)rod(at(k,j-1),q,.016,red,4)
    }
   }
  }
  for(let j=0;j<=n;j++){
   rod(at(-1,j),at(1,j),.019,j%2?steel:yellow,4)
   if(j)rod(at(j%2?1:-1,j-1),at(j%2?-1:1,j),.018,red,4)
  }
  if(p[6]==='lift'&&i%24===0&&p[4]>0){
   // Keep the top joint above the raised rear camera even on a steep lift.
   let crown=z(p,p[2]+1.02*Math.hypot(1,p[4]/2))
   if([-1,1].every(k=>clear(at(k,n),z(side(k),p[2]+.58),.024)&&clear(z(side(k),p[2]+.58),crown,.026))){
   for(let k of [-1,1]){
    let post=z(side(k),p[2]+.58)
    rod(at(k,n),post,.024,steel);rod(post,crown,.026,blue);joint(post,1,p[3]+Math.PI/2)
   }
   rod(crown,z(p,crown[2]+.47),.023,yellow);joint(crown,1,p[3]+Math.PI/2)
   }
  }
  last={n,at,x:p[0],y:p[1]}
 }
}

// Keep the column above and below each passing train. The lintel runs
// across the lower track, even when the upper deck crosses at an angle.
function framedPost(top,clear,emit,wood){
 const foot=[top[0],top[1],.025],h=top[2]-foot[2]
 if(h<.05)return
 const w=wood?.045:.055,post=wood?'#935330':'#425d6a',cap=wood?'#d69958':'#70919f'
 const hits=[]
 const safe=(a,b,r)=>clear(a,b,r,null,.94)
 if(clear(foot,top,w,hits,.94)){emit(foot,top,w,post);return}
 const at=z=>[top[0],top[1],z]
 let cursor=foot[2]
 hits.sort((a,b)=>a.lo-b.lo)
 for(let i=0;i<hits.length;i++){
  const hit=hits[i]
  let hi=hit.hi
  while(i+1<hits.length&&hits[i+1].lo<hi+.2/h)hi=Math.max(hi,hits[++i].hi)
  const base=foot[2]+h*hit.lo-.17,roof=foot[2]+h*hi+.09
  if(roof>top[2])return
  const p=hit.p,normal=[-Math.sin(p[3]),Math.cos(p[3]),0]
  const center=V.add(at(roof),normal,V.dot(V.diff(p,top),normal))
  for(const width of [.64,.86,1.12,1.45]){
   const edge=(k,z)=>V.add([center[0],center[1],z],normal,k*width)
   const left=edge(-1,roof),right=edge(1,roof)
   if(!safe(left,right,.07)||![-1,1].every(k=>safe(edge(k,cursor),edge(k,roof),w)))continue
   emit(left,right,.07,cap)
   for(const k of [-1,1]){
    emit(edge(k,cursor),edge(k,roof),w,post)
    const a=edge(k,Math.max(cursor,roof-.36)),b=edge(k*.55,roof)
    if(safe(a,b,.036))emit(a,b,.036,cap)
   }
   if(wood&&base>cursor+.2&&safe(edge(-1,base),edge(1,base),.04)){
    emit(edge(-1,base),edge(1,base),.04,post)
    if(safe(at(cursor),at(base),w))emit(at(cursor),at(base),w,post)
   }
   cursor=roof
   break
  }
 }
 if(top[2]>cursor+.02&&safe(at(cursor),top,w))emit(at(cursor),top,w,post)
}

// A cantilever carries the guide rail from above, leaving the seats free.
const gantries=new WeakMap()
function hangingRig(path,emit){
 if(!gantries.has(path)){
  const clear=supportClearance(path),beams=[]
  for(let i=0;i<path.length;i+=16){
   const p=path[i]
   if(invertedRun(p)){
    const rail=offset(p,0,.76),foot=[rail[0],rail[1],0]
    if(clear(foot,rail,.05))beams.push([foot,rail,.05,'#28435d'])
    continue
   }
   if(p[10]==='air'||p[10]==='cross'||basis(p)[2][2]<.62)continue
   const crown=offset(p,0,.81)
   for(const k of [1,-1,1.45,-1.45]){
    const end=offset(p,k*.75,.81),base=[end[0],end[1],0]
    if(!clear(base,end,.057,null,.71)||!clear(end,crown,.052,null,.71))continue
    beams.push([base,end,.057,'#28435d'],[end,crown,.052,'#395e79'])
    const a=[end[0],end[1],end[2]-.38],b=offset(p,k*.43,.81)
    if(clear(a,b,.038,null,.71))beams.push([a,b,.038,'#62869d'])
    break
   }
  }
  gantries.set(path,beams)
 }
 for(const beam of gantries.get(path))emit(...beam)
}

// Build trestles once per layout. Screen each leg and brace against the
// same banked car envelope used by the other coaster types.
const trestles=new WeakMap()
function timberRig(path,emit){
 if(!trestles.has(path)){
  const clear=supportClearance(path),beams=[]
  const add=(a,b,w,c)=>{if(clear(a,b,w,null,.94))beams.push([a,b,w,c])}
  let last=null
  for(let i=0;i<path.length;i+=path.length>2400?12:6){
   const p=path[i]
   if(invertedRun(p)){
    if(i%12===0)overheadPost(p,clear,(...b)=>beams.push(b),'#935330','#d69958')
    last=null;continue
   }
   if(p[10]==='air'||p[10]==='cross'||p[10]==='water'||p[2]<.29||basis(p)[2][2]<.62){last=null;continue}
   const n=Math.min(16,Math.max(1,Math.round(p[2]/1.14)))
   const at=(k,j)=>{
    let q=offset(p,k*.245,-.155)
    q[2]=.025+Math.max(.01,q[2]-.025)*j/n
    return q
   }
   const near=last&&Math.hypot(...V.diff(last.p,p))<2.5
   for(let k of [-1,1]){
    framedPost(at(k,n),clear,(...beam)=>beams.push(beam),true)
    if(!near)continue
    for(let j=1;j<=n;j++){
     let b=Math.round(j*last.n/n),a=Math.round((j-1)*last.n/n)
     add(at(k,j),last.at(k,b),.038,'#ca8950')
     add(at(k,j-1),last.at(k,b),.029,'#ae6a3b')
     add(at(k,j),last.at(k,a),.027,'#d49960')
    }
   }
   for(let j=1;j<=n;j++){
    add(at(-1,j),at(1,j),.038,'#81472c')
    add(at(-1,j-1),at(1,j),.03,'#b87542')
   }
   last={p,n,at}
  }
  trestles.set(path,beams)
 }
 for(let b of trestles.get(path))emit(...b)
}

// A blocked steel pier gets a portal instead of an empty span.
const bridgeFrames=new WeakMap()
function bridgeRig(path,emit){
 if(!bridgeFrames.has(path)){
  const beams=[],clear=supportClearance(path)
  for(let i=0;i<path.length;i+=8){
   const p=path[i]
   if(invertedRun(p)){
    if(i%16===0)overheadPost(p,clear,(...b)=>beams.push(b),'#425d6a','#70919f')
    continue
   }
   if((p[7]!=null&&p[10]!=='slope')||steelPost(path,p))continue
   framedPost(offset(p,0,-.1),clear,(...beam)=>beams.push(beam),false)
  }
  bridgeFrames.set(path,beams)
 }
 for(const beam of bridgeFrames.get(path))emit(...beam)
}
