// The station is the only fixed section. Every other piece, including the demo, is editable.
let bank=0,drive='',ride=null,plan=null,lengths=[],storageOK=true
let activeId=null,backwards=false,toy=false,designName='Untitled',light='auto',selected=-1
// Profiles tune the same track solver, so swapping trains never rewrites pieces.
const types={
 steel:{name:'Steel',spacing:2.8,roll:.12,drag:.002,launch:8,limit:24},
 toy:{name:'Toy set',spacing:2.3,roll:.16,drag:.0024,launch:8,limit:24},
 wood:{name:'Wooden',spacing:2.8,roll:.19,drag:.0026,launch:7,limit:22},
 hanging:{name:'Inverted',spacing:2.8,roll:.12,drag:.002,launch:8,limit:24},
 single:{name:'Single rail',spacing:2.3,roll:.1,drag:.0018,launch:10,limit:28}
}
let outdoor='steel'
function trainLength(n){return Number.isInteger(n)&&n>=1&&n<=8?n:4}
function kit(){return toy?'toy':outdoor}
function profile(){return types[kit()]}
function useType(name){toy=name==='toy';outdoor=['wood','single','hanging'].includes(name)?name:'steel'}
const trackKey='airtime.design.1',units=['','lift','launch','brake']
const station=()=>Array.from({length:25},(_,i)=>[-8+i/8,-3,1,0,0,0,'station'])
function starter(){
 const out=[]
 function put(n,d,g,b=0,p=''){while(n--)out.push([d,g,b,p])}
 put(5,0,1,0,'lift');put(1,0,0,0,'lift')
 put(5,0,-1);put(1,0,0,1);put(2,1,0,1);put(5,0,0)
 return out
}
function loadTrack(){
 try{
 let t=JSON.parse(localStorage.getItem(trackKey))
 if(validData(t))return t
 }catch{storageOK=false}
 return starter()
}
function saveTrack(){
 if(typeof location!=='undefined'&&location.hash.startsWith('#ride=')){history.replaceState(null,'',location.pathname+location.search);shared=false}

 try{localStorage.airtimeCars=cars;localStorage.setItem(trackKey,JSON.stringify(track));localStorage.setItem('airtime.meta',JSON.stringify([designName,toy,kit(),activeId]));storageOK=true;$('#saveInfo').textContent='Autosaved on this device'}
 catch{$('#saveInfo').textContent='Storage unavailable';if(storageOK)say('Storage full · Keep this tab open');storageOK=false}
}
function nextPiece(p,d,g,b=bank,power=drive){return extend(p,d,g,b*Math.PI/6,power)}
function match(p){let q=points[0];return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<1e-5&&Math.cos(p[3]-q[3])>.999999&&equal(p[4]-q[4])&&equal(1-Math.cos(p[5]-q[5]))}
const equal=n=>Math.abs(n)<1e-6
let checks=new Map()
function problem(d,g,b=bank){
 if(Math.abs(tip[4])===3||Math.abs(g)===3){
  if(d)return 'Choose Straight for vertical track.'
  if(tip[4]*g<0)return 'Level out before reversing slope.'
 }
 let key=[d,g,b].join()
 if(!checks.has(key))checks.set(key,obstruction(points,nextPiece(tip,d,g,b)))
 return checks.get(key)
}
function valid(d,g){return !problem(d,g)}
function refresh(historyStep=false){
 checks.clear();plan=null;selected=-1;points=route(track,backwards)
 tip=points.at(-1)
 if(historyStep&&!match(tip)&&!valid(turn,grade)){
  // Keep as many of the active controls as the restored endpoint permits.
  for(const [d,g,b] of [[0,grade,bank],[turn,0,bank],[0,0,bank],[0,0,0]]){
   if(!problem(d,g,b)){turn=d;grade=g;bank=b;break}
  }
 }
 measurePath()
 ui();layout()
}
function measurePath(){
 lengths=[0]
 for(let i=1;i<points.length;i++){
 let p=points[i],q=points[i-1]
 lengths.push(lengths.at(-1)+4*Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]))
 }
}
function commit(t){
 if(typeof validData==='function'&&!validData(t)){stop();say('Track limit reached · Save this design');return}

 past.push({track,backwards});if(past.length>200)past.shift()
 track=t;future=[];refresh();saveTrack();focusTip()
}
function reset(empty=false){stop();stash();activeId=null;backwards=false;designName=empty?'Untitled':'Pine Run';turn=grade=bank=0;drive='';guide=false;commit(empty?[]:starter());fit()}
function reopen(){if(match(tip)&&track.length){
 let p=track.at(-1);backwards=!!p[5];[turn,grade,bank,drive]=p
 if(p[4])turn=0
 commit(track.slice(0,-1))
 if(p[4])previewElement(p[4],p[0])
}}
function stepHistory(from,to){
 if(ride)return
 stop()
 if(plan){cancelPlan();return}
 let entry=from.pop()
 // A loaded layout has no edit history. Peel off its last placed piece.
 if(!entry&&from===past&&track.length)entry={track:track.slice(0,-1),backwards:!!track.at(-1)[5]}
 if(!entry)return
 backwards=entry.backwards
 to.push({track,backwards})
 track=entry.track
 refresh(true);saveTrack();focusTip()
}
function undo(){stepHistory(past,future)}
function redo(){stepHistory(future,past)}
function buildSpec(d=turn,g=grade){return [d,g,bank,drive,0,+backwards]}
function add(d=turn,g=grade){
 if(ride||plan||!valid(d,g)){stop();return}
 turn=d;grade=g;commit([...track,buildSpec()])
 if(!valid(d,g))stop()
}
function setBank(n){if(!plan?.insert&&problem(turn,grade,n)&&n!==0){say(problem(turn,grade,n));return}bank=n;if(plan?.insert)return updateInsert();ui();layout();focusTip()}
function power(n){drive=units[n];$('#driveMenu').close();if(plan?.insert)return updateInsert();ui();layout()}
function cancelPlan(){if(plan?.insert)return endInsert(false);plan=null;ui();fit()}
function acceptPlan(){
 const pieces=plan.pieces.map(p=>[...p.slice(0,4),p[4]||0,+backwards,...p.slice(6)])
 if(plan.element){
  turn=bank=0
  grade=plan.path.at(-1)[4]
  if(!followsSlope(plan.element))drive=''
 }
 commit((plan.prefix||track).concat(pieces));fit()
}
// Find a short level return. Check whole candidates against rail clearance before showing one.
// Near the station a height change may need to start before the last turn.
// Only offer to regrade plain, unpowered straights on the active end.
function adjustApproach(){
 const base=points[0],delta=base[2]-tip[2]
 if(tip[4]||tip[5]||!delta||Math.hypot(base[0]-tip[0],base[1]-tip[1])>6)return false
 const plain=p=>p&&!!p[5]===backwards&&!p[1]&&!p[2]&&!p[3]&&!p[4]
 let end=track.length
 while(end>0&&end>track.length-3&&plain(track[end-1])&&track[end-1][0])end--
 const g=Math.sign(delta),count=Math.round(Math.abs(delta)*2)
 if(!count||count>6||!equal(delta-g*count/2))return false
 const start=end-count-1
 if(start<0||track.slice(start,end).some(p=>!plain(p)||p[0]))return false
 const prefix=track.slice(0,start),anchor=route(prefix,backwards).at(-1)
 if(anchor[4]||anchor[5])return false
 const revised=track.slice(start).map((p,i)=>i<count?[0,g,0,'',0,+backwards]:p)
 // The approach now ends level. Look for a short turn and straight to join.
 const level=route(prefix.concat(revised),backwards).at(-1)
 for(const d of [0,-2,2,-4,4,-3,3]){
  const path=revised.slice()
  let p=level
  if(d){path.push([d,0,0,'',0,+backwards]);p=pieceArc(p,path.at(-1)).at(-1)}
  if(Math.cos(p[3]-base[3])<.999999)continue
  for(let n=0;n<=6;n++){
   if(match(p)){
    const candidate=prefix.concat(path)
    if(!validData(candidate))return false
    const full=route(candidate,backwards,true)
    if(!full)break
    const preview=full.slice(full.findIndex(q=>q[8]===start))
    const test=backwards?null:simulate(full,true,cars,toy,profile())
    const fast=test?.frames.some(f=>f.s>lengths.at(-1)&&Math.abs(f.l)>2.5)
    plan={prefix,anchor,pieces:path,path:preview,fast,notice:(g<0?'Lower':'Raise')+' approach '+Math.abs(delta*4)+' m'}
    ui();fit();return true
   }
   path.push([0,0,0,'',0,+backwards]);p=pieceArc(p,path.at(-1)).at(-1)
  }
 }
 return false
}
function finish(){
 let root=tip,lead=[],base=points[0]
 if(base[4]||Math.abs(bankTrim(base))>1e-6){say('Level and unbank the other end first');return}
 const local=p=>[(p[0]-base[0])*Math.cos(base[3])+(p[1]-base[1])*Math.sin(base[3]),(p[1]-base[1])*Math.cos(base[3])-(p[0]-base[0])*Math.sin(base[3])]
 if(root[4]||Math.abs(bankTrim(root))>1e-6||!equal(root[2]-base[2])){
  // Try short grade corrections before seeking a planar return.
  let best=null
  for(let g of [0,1,-1,2,-2])for(let n=0;n<=22;n++){
   if(Math.abs(root[4])===3&&g*root[4]<0)continue
   let p=root,path=[]
   for(let j=0;j<n;j++){p=nextPiece(p,0,g,0,'').at(-1);path.push([0,g,0,g>0?'lift':''])}
   p=nextPiece(p,0,0,0,'').at(-1);path.push([0,0,0,''])
   if(equal(p[2]-base[2])&&(!best||path.length<best.path.length))best={p,path}
  }
  if(!best){say('Level out near '+Math.round(base[2]*4)+' m first');return}
  root=best.p;lead=best.path
 }
 if(inverted(root)!==inverted(base)){
  const roll=[1,0,0,'',18]
  lead.push(roll);root=pieceArc(root,roll).at(-1)
 }
 let tries=0,visited=0
 function tryPath(path){
 let all=points.slice(),extra=[]
 for(let spec of path){
 let arc=pieceArc(all.at(-1),spec)
 if(obstruction(all,arc))return false
 all.push(...arc);extra.push(...arc)
 }
 if(!match(all.at(-1)))return false
 let test=backwards?null:simulate(all,true,cars,toy,profile())
 let fast=test&&test.frames.some(f=>f.s>lengths.at(-1)&&Math.abs(f.l)>2.5)
 plan={pieces:path,path:extra,fast};ui();fit();return true
 }
 // Enumerate bounded paths with at most three curves and two straight runs.
 let straight=n=>Array.from({length:n},()=>[0,0,0,''])
 function search(p,path,depth,limit){
 if(++visited>45000)return false
 let [lx,ly]=local(p),dx=-lx,dy=-ly
 if(Math.cos(p[3]-base[3])>.999999&&equal(dy)&&dx>-.001&&dx<80&&++tries<120){
 let candidate=lead.concat(path,straight(Math.round(dx/stride(p[3]))))
 if(candidate.length&&tryPath(candidate))return true
 }
 if(depth===limit||tries>=120)return false
 for(let d of (stride(p[3]-base[3])>1?[3,-3]:[1,-1,2,-2])){
 let end=nextPiece(p,d,0,0,'').at(-1)
 if(depth===limit-1&&Math.cos(end[3]-base[3])<.999999)continue
 let nmax=depth===0?Math.min(60,Math.ceil(Math.hypot(dx,dy))+7):12
 for(let n=0;n<=nmax;n++){
 let q=end.slice();q[0]+=n*stride(p[3])*Math.cos(p[3]);q[1]+=n*stride(p[3])*Math.sin(p[3])
 if(search(q,path.concat(straight(n),[[d,0,0,'']]),depth+1,limit))return true
 }
 }
 return false
 }
 let [rx,ry]=local(root);if(Math.cos(root[3]-base[3])>.999999&&equal(ry)&&rx>0&&rx<78){
 for(let d of [1,-1,2,-2]){
 let pair=[[d,0,0,''],[d,0,0,'']]
 if(tryPath(lead.concat(pair,straight(Math.round(rx)),pair)))return
 }
 }
 for(let depth=0;depth<=(stride(root[3]-base[3])>1?4:3);depth++)if(search(root,[],0,depth))return
 if(!adjustApproach())say('No clear return · Try a turn or undo')
}

function stash(){
 if(!track.length)return
 try{
 let saved=JSON.parse(localStorage.getItem('airtime.shelf')||'[]')
 let code=JSON.stringify(track)
 saved=saved.filter(item=>JSON.stringify(item.t)!==code)
 saved.unshift({t:track,date:Date.now(),toy,kit:kit(),cars,name:designName})
 localStorage.setItem('airtime.shelf',JSON.stringify(saved.slice(0,8)))
 }catch{}
}
function openMenu(){
 if(plan?.insert)endInsert(false)
 syncMenu()
 let list=[]
 try{list=JSON.parse(localStorage.getItem('airtime.shelf')||'[]')}catch{}
 showRecent(list)
 menu.showModal();menu.scrollTop=0
}
function restore(i){
 let saved=JSON.parse(localStorage.getItem('airtime.shelf')||'[]')[i]
 if(!saved)return
 requestOpen('recent',saved)
}
