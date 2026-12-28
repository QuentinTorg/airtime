const libraryKey='airtime.library.2'
let books=[],shared=false
function validData(t){
 if(!Array.isArray(t))return false
 let previous=[0,0],count=0
 for(let p of t){
  if(!Array.isArray(p))return false
  if(p[4]>=18&&(Math.abs(p[0])!==1||p[1]||p[2]||p.length>6))return false
  if(p[4]===17&&(![1,2,3].includes(p[0])||p[1]||p[2]||p[3]||p.length>6))return false
  const side=p[5]?1:0
  count+=p[4]===17?224:p[4]?144:p[0]?48:Math.abs(p[1])===3||Math.abs(previous[side])===3?32:8
  previous[side]=followsSlope(p[4])?previous[side]:p[1]
 }
 if(count>16000)return false
 return Array.isArray(t)&&t.length<=2000&&t.every(p=>Array.isArray(p)&&p.length>=4&&p.length<=(p[4]>=14?7:6)&&(p[4]!==14||p[0]>=1&&p[0]<=20&&!p[5]&&Number.isInteger(p[6])&&p[6]>=40&&p[6]<=1500)&&p.slice(0,3).every((v,i)=>Number.isInteger(v)&&Math.abs(v)<=(p[4]===14&&i===0?20:[4,3,1][i]))&&units.includes(p[3])&&(p[4]==null||Number.isInteger(p[4])&&p[4]>=0&&p[4]<elements.length)&&(p[5]==null||[0,1].includes(p[5])))
}
function flipEnd(){
 menu.close();if(match(tip)){say('Reopen the circuit first');return}
 backwards=!backwards;turn=grade=bank=0;drive='';refresh();fit()
}
function chooseRoom(value){roomStyle=value;try{localStorage.airtimeRoom=value}catch{}}
function syncMenu(){
 $('#draftName').textContent=designName
 $('#switchInfo').textContent=profile().name+' · Vertical lift'
 $('#roomOptions').hidden=!toy
 $('#roomChoice').value=roomStyle
 $('#switchEnd').textContent=backwards?'Build forward':'Build backward'
 $('#switchEnd').disabled=match(tip)
 library();$('#fileMsg').textContent='';$('#linkField').hidden=true;$('#copyLabel').textContent='Copy link'
 for(let b of document.querySelectorAll('[data-kit]')){let on=b.dataset.kit===kit();b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let b of document.querySelectorAll('[data-light]'))b.classList.toggle('active',b.dataset.light===light)
 $('#snapCheck').checked=snapViews;$('#trainCount').value=cars
}
function selectKit(name){
 useType(name);saveTrack();syncMenu();menu.close();draw()
 say(profile().name+(track.some(p=>p[4]===14)?' · Retest jumps':''))
}
function lighting(value){light=value;try{localStorage.airtimeLight=value}catch{}syncMenu();draw()}
function escapeName(str){return String(str).replace(/[&<>"']/g,s=>'&#'+s.charCodeAt(0)+';')}
let nameAction,copyTimer
const currentBook=()=>books.find(item=>item.id===activeId)
const bookId=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
function snapshot(name,id=bookId()){return {id,name,t:track,toy,kit:kit(),cars}}
function isSaved(){
 const item=currentBook()
 return !!item&&item.name===designName&&item.kit===kit()&&item.cars===cars&&JSON.stringify(item.t)===JSON.stringify(track)
}
function library(){
 $('#fileCount').textContent='· '+books.length
 $('#fileList').innerHTML=books.map((item,i)=>'<div class=row><button onclick="openDesign('+i+')">'+escapeName(item.name)+'<small>'+(item.toy?'Toy':types[item.kit]?.name||'Steel')+' · '+item.t.length+' pieces</small></button></div>').join('')||'<small>No saved coasters yet</small>'
 const saved=isSaved()
 $('#saveDesign').disabled=saved
 $('#saveInfo').textContent=!storageOK?'Storage unavailable':saved?'Saved on this device':shared?'Shared coaster':'Draft autosaved'
}
function writeBooks(next){
 try{localStorage.setItem(libraryKey,JSON.stringify(next))}
 catch{return false}
 books=next
 return true
}
function uniqueName(base,copy=false){
 if(!copy&&!books.some(b=>b.name===base))return base
 for(let n=1;;n++){
  const suffix=' copy'+(n===1?'':' '+n)
  const name=base.slice(0,50-suffix.length).trimEnd()+suffix
  if(!books.some(b=>b.name===name))return name
 }
}
function askName(action){
 nameAction=action
 const rename=action==='rename',input=$('#coasterName')
 $('#nameTitle').textContent=rename?'Rename coaster':action==='copy'?'Save as':'Save coaster'
 $('#nameSubmit').textContent=rename?'Rename':'Save'
 $('#nameError').textContent=''
 input.value=rename?designName:uniqueName(designName,action==='copy')
 $('#nameDialog').showModal()
 input.focus();input.select?.()
}
function savedAs(name,id){
 designName=name;activeId=id
 saveTrack();syncMenu()
}
function saveCurrent(){
 if(!currentBook())return askName('save')
 if(!writeBooks([snapshot(designName,activeId),...books.filter(item=>item.id!==activeId)])){
  $('#fileMsg').textContent='Storage full · Download a file instead'
  return
 }
 savedAs(designName,activeId)
}
function submitName(){
 const name=$('#coasterName').value.trim(),rename=nameAction==='rename'
 const error=$('#nameError')
 if(!name){error.textContent='Enter a name';return}
 if(books.some(item=>item.name===name&&(!rename||item.id!==activeId))){
  error.textContent='Name already in use';return
 }
 const id=rename?activeId:bookId()
 if(!rename||currentBook()){
  const next=rename?books.map(b=>b.id===id?{...b,name}:b):[snapshot(name,id),...books]
  if(!writeBooks(next)){error.textContent='Storage full · Download a file instead';return}
 }
 $('#nameDialog').close()
 savedAs(name,id)
}
function openDesign(i){
 const item=books[i]
 if(!route(item.t,false,true)){$('#fileMsg').textContent='Cannot open this layout';return}
 requestOpen('saved',item)
}
function loadDesign(item,id=null){
 if(!item||!validData(item.t)||!route(item.t,false,true))throw Error('Invalid design')
 stash();backwards=false;useType(item.toy?'toy':item.kit);cars=trainLength(item.cars);designName=String(item.name||'Untitled').slice(0,50)
 activeId=id;bank=grade=turn=0;drive='';past=[];future=[];track=item.t;refresh();saveTrack();fit()
}
// A 16-bit instruction plus a repeat count. Links are self-contained.
function pack(){
 let data=[]
 for(let [d,g,b,p,id=0,r=0,speed=0] of track){
 let w=(d+2)+5*(g+2+5*(b+1+3*(units.indexOf(p)+4*(id+12*r))))
 if(Math.abs(d)>2||Math.abs(g)>2||id>=12)w=7200+d+4+9*(g+3+7*(b+1+3*(units.indexOf(p)+4*(id+14*r))))
 if(id===14)w=30000+speed*20+d-1
 if(id>=18)w=61010+16*(id-18)+4*units.indexOf(p)+2*Number(d<0)+r
 if(id===17)w=61004+2*(d-1)+r
 if(id===15||id===16)w=61000+(id-15)*2+r
 if(data.length&&data.at(-2)===(w>>8)&&data.at(-1)===(w&255)&&data.at(-3)<255)data[data.length-3]++
 else data.push(1,w>>8,w&255)
 }
 // v1 and v2 already carry the kit. Add a room suffix only for indoor designs.
 const prefix=toy?'3.1'+cars+(roomStyle==='living'?'l':'b'):outdoor==='steel'?'2.0'+cars:'4.'+outdoor[0]+cars
 return prefix+'.'+btoa(String.fromCharCode(...data)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')+'.'+encodeURIComponent(designName)
}
function unpack(code){
 let [version,kind,encoded,...title]=code.split('.')
 if(encoded.length>10000||!(version==='4'&&/^[wsh][1-8]$/.test(kind)||version==='1'&&/^[01]$/.test(kind)||version==='2'&&/^[01][1-8]$/.test(kind)||version==='3'&&/^1[1-8][bl]$/.test(kind)))throw Error()
 let bytes=atob(encoded.replaceAll('-','+').replaceAll('_','/')),t=[]
 if(bytes.length%3)throw Error()
 for(let i=0;i<bytes.length;i+=3){
 let w=bytes.charCodeAt(i+1)*256+bytes.charCodeAt(i+2),n=bytes.charCodeAt(i)
 let pop=k=>{let v=w%k;w=Math.floor(w/k);return v}
 let special=w>=30000,custom
 if(special){
  if(w<61000)custom=[1+w%20,0,0,'',14,0,Math.floor((w-30000)/20)]
  else if(w<61004)custom=[1,0,0,'',15+Math.floor((w-61000)/2),w%2,0]
  else if(w<61010)custom=[1+Math.floor((w-61004)/2),0,0,'',17,w%2]
  else if(w<61058){
   const code=w-61010
   custom=[code&2?-1:1,0,0,units[(code>>2)&3],18+(code>>4),code&1]
  }
  else throw Error()
  w=0
 }
 let extended=w>=7200
 if(extended)w-=7200
 let piece=custom|| (extended?[pop(9)-4,pop(7)-3,pop(3)-1,units[pop(4)],pop(14),pop(2)]:[pop(5)-2,pop(5)-2,pop(3)-1,units[pop(4)],pop(12),pop(2)])
 if(!n||w||t.length+n>2000)throw Error()
 while(n--)t.push(piece)
 }
 return {name:decodeURIComponent(title.join('.')).slice(0,50),toy:kind[0]==='1',kit:kind[0]==='h'?'hanging':kind[0]==='w'?'wood':kind[0]==='s'?'single':kind[0]==='1'?'toy':'steel',room:version==='3'?(kind[2]==='l'?'living':'bedroom'):undefined,cars:Number(kind[1])||4,t}
}
async function shareDesign(){
 let url=location.origin+location.pathname+'#ride='+pack(),field=$('#linkField')
 field.hidden=true;clearTimeout(copyTimer)
 try{
  await navigator.clipboard.writeText(url)
  $('#copyLabel').textContent='Copied ✓'
  copyTimer=setTimeout(()=>$('#copyLabel').textContent='Copy link',1800)
 }catch{field.value=url;field.hidden=false;field.focus();field.select?.()}
}
function exportDesign(){
 let a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,name:designName,toy,kit:kit(),cars,t:track})],{type:'application/json'}))
 a.download=designName.replace(/[^a-zA-Z0-9_-]/g,'-')+'.airtime.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function importDesign(el){
 try{if(!el.files[0]||el.files[0].size>300000)throw Error()
 let item=JSON.parse(await el.files[0].text());if(item.version!==1)throw Error()
 if(!validData(item.t)||!route(item.t,false,true))throw Error()
 requestOpen('import',item)}catch{$('#fileMsg').textContent='Choose an Airtime design file'}finally{el.value=''}
}
function initDesign(){
 try{
 roomStyle=localStorage.airtimeRoom==='living'?'living':'bedroom'
 let [name,indoor,style,id]=JSON.parse(localStorage.getItem('airtime.meta')||'["Pine Run",false]')
 designName=name;useType(indoor?'toy':style);light=localStorage.airtimeLight||'auto';snapViews=localStorage.airtimeSnap!=='off'
 cars=trainLength(+localStorage.airtimeCars);books=JSON.parse(localStorage.getItem(libraryKey)||'[]').filter(i=>validData(i.t))
 if(books.some(i=>!i.id)){
  books=books.map(i=>i.id?i:{...i,id:bookId()})
  writeBooks(books)
 }
 activeId=books.some(b=>b.id===id)?id:null
 }catch{}
 if(typeof location!=='undefined'&&location.hash.startsWith('#ride=')){
 try{let item=unpack(location.hash.slice(6));if(!validData(item.t)||!route(item.t,false,true))throw Error()
 stash();activeId=null;track=item.t;designName=item.name;useType(item.toy?'toy':item.kit);roomStyle=item.room||roomStyle;cars=item.cars;shared=true;if(toy&&designName==='Tower Run'){angle=-.53;pitch=.35}if(designName==='Switchfire')frameSwitchfire();say('Opened · '+designName)}
 catch{say('Invalid link · Restored your draft')}
 }
}
function inspectAt(x,y){
 let dist=25,index=-1
 for(let p of allRails(points)){
 let [u,v]=projectPoint(kit()==='hanging'?offset(p,0,.64):p),d=Math.hypot(x-u,y-v)
 if(d<dist&&p[8]!=null){index=p[8];dist=d}
 }
 if(index<0)return
 inspectPiece(index)
}
function inspectPiece(index){
 selected=index;let piece=track[index]
 $('#switchEdit').hidden=piece[4]!==17
 if(piece[4]===17)$('#switchStyle').value=piece[0]
 $('#jumpTune').hidden=piece[4]!==14
 $('#powerLabel').hidden=[14,15,16,17].includes(piece[4])
 if(piece[4]===14)setupGap(index)
 $('#pieceLabel').textContent=(elements[piece[4]]||pieceName(0,piece[0]))+' · '+(index+1)
 $('#editShape').hidden=!!piece[4]
 for(let opt of $('#newTurn').options)if(Math.abs(+opt.value)===1)opt.hidden=+opt.value!==piece[0]
 $('#newTurn').value=piece[0];$('#newSlope').value=piece[1];$('#newBank').value=piece[2]
 $('#newPower').disabled=[14,15,16,17].includes(piece[4]);$('#newPower').value=piece[3];$('#editHint').textContent=''
 draw();$('#pieceEdit').showModal()
}
// Track instructions are relative. Splicing one and replaying the sequence
// moves only the rest of that build end. The saved track stays untouched.
function beginInsert(after){
 const piece=track[selected],side=!!piece[5]
 // Before and after refer to travel order, even on the rear branch.
 const slot=selected+Number(after!==side)
 const prefix=track.slice(0,slot)
 const anchor=route(prefix,side).at(-1)
 plan={insert:true,index:selected,after,slot,side,anchor,closed:match(tip),
       controls:[turn,grade,bank,drive],original:points}
 $('#pieceEdit').close()
 turn=0;grade=anchor[4];bank=Math.round(bankTrim(anchor)*6/Math.PI)
 drive=piece[4]?'':piece[3]
 updateInsert()
}
// Balance a short insertion on an opposing straight. Only extend unpowered
// return track, without removing or rewriting any original instructions.
function closeInsertion(candidate,path,start,side){
 const a=path[0],b=path.at(-1)
 if(!equal(a[4]-b[4])||!equal(1-Math.cos(a[5]-b[5]))||Math.cos(a[3]-b[3])<.999999)return
 const sign=side===backwards?1:-1
 const dx=(a[0]-b[0])*sign,dy=(a[1]-b[1])*sign,dz=(a[2]-b[2])*sign
 const n=Math.round(Math.max(Math.abs(dx),Math.abs(dy))),g=Math.round(2*dz)
 if(n<1||n>2||Math.abs(g)>2||!equal(g/2-dz))return
 const ends=new Map()
 for(const p of path)if(p[8]!=null&&(sign===1||!ends.has(p[8])))ends.set(p[8],p)
 const plain=p=>p&&!p[0]&&!p[1]&&!p[2]&&!p[3]&&!p[4]&&!!p[5]===side
 for(let i=candidate.length-1;i>start;i--){
  if(!plain(candidate[i])||!plain(candidate[i-1]))continue
  const angle=ends.get(i)[3],span=n*stride(angle)*sign
  if(!equal(dx-span*Math.cos(angle))||!equal(dy-span*Math.sin(angle)))continue
  const result=candidate.slice()
  result.splice(i,0,...Array.from({length:n},(_,j)=>[0,j?0:g,0,'',0,+side]))
  if(!validData(result))return
  const fitted=route(result,backwards,true)
  if(fitted)return {candidate:result,path:fitted,index:i,count:n}
  return
 }
}
function updateInsert(){
 const {slot,side,anchor,closed,original}=plan
 const next=track.slice(slot).find(p=>!!p[5]===side)
 const added=[[turn,grade,bank,drive,0,+side]]
 // A loop needs a level entry. Keep that transition in the same undo step.
 if(next?.[4]&&next[4]!==14&&(bank||grade&&!followsSlope(next[4]))){
  added.push([0,followsSlope(next[4])?grade:0,0,'',0,+side])
 }
 let candidate=track.slice()
 candidate.splice(slot,0,...added)
 const limit=!validData(candidate)
 let path=limit?null:route(candidate,backwards)
 const balance=closed&&path&&!turn&&closeInsertion(candidate,path,slot+added.length,side)
 if(balance){candidate=balance.candidate;path=balance.path}
 const low=path?.some(p=>p[2]<.24)
 const clear=path&&!low&&(balance||route(candidate,backwards,true))
 plan.candidate=clear?candidate:null
 // Keep even a colliding proposal visible so the conflict is easy to find.
 points=path||original;tip=points.at(-1);measurePath()
 selected=path?slot:-1
 plan.marker=path?points.find(p=>p[8]===slot):anchor
 plan.returnMarker=balance?points.find(p=>p[8]===balance.index):null
 plan.warning=limit?'Track limit reached':!path?'Check the adjoining slope':low?'Below ground':!clear?'Track blocked':closed&&!match(tip)?'Opens circuit':''
 plan.note=plan.warning||(balance?'Auto-fit · +'+balance.count+' on return':added.length>1?'Includes transition':match(tip)?'Circuit joined':'')
 ui();if(fitted)fit();else layout()
}
function endInsert(apply){
 const {candidate,controls,warning,slot}=plan
 if(apply&&!candidate)return
 const [d,g,b,p]=controls
 turn=d;grade=g;bank=b;drive=p
 plan=null
 if(apply){
  commit(candidate)
  if(warning)say('Circuit open · Try Finish')
  else if(candidate.slice(slot+1).some(p=>p[4]===14))say('Retest jumps')
 }else refresh()
 fit()
}
function changePiece(kind){
 let t=track.slice(),s=t[selected].slice(),back=!!s[5]
 if(kind==='trim')t=t.filter((p,i)=>i<selected||!!p[5]!==back)
 else if(kind==='remove')t.splice(selected,1)
 else{
 if(!s[4]){s[0]=+$('#newTurn').value;s[1]=+$('#newSlope').value;s[2]=+$('#newBank').value}
 if(s[4]===17)s[0]=+$('#switchStyle').value
 if(s[4]===14){
  if(!gapSpeed){$('#editHint').textContent='Check the approach speed first';return}
  s[0]=Number($('#gapSlider').value);s[6]=gapSpeed
 }
 s[3]=$('#newPower').value;t[selected]=s
 }
 const after=route(t,backwards,true)
 if(kind==='apply'&&s[4]===14&&after&&match(tip)&&!match(after.at(-1))){
  $('#editHint').textContent='This would open the circuit · Try another length';return
 }
 if(!after){$('#editHint').textContent='Track blocked · Try a different shape';return}
 $('#pieceEdit').close();commit(t);fit()
}
function toyDemo(){
 const run=(n,...spec)=>Array.from({length:n},()=>spec)
 return [...run(5,0,0,0,'launch'),[1,0,0,'',1],...run(3,0,0,0,'brake'),[1,0,1,''],[1,0,1,''],...run(14,0,0,0,''),[1,0,0,''],[0,0,0,''],[1,0,0,'']]
}
function towerDemo(){
 const run=(n,...p)=>Array.from({length:n},()=>p)
 return [...run(6,0,2,0,'lift'),...run(5,0,0,0,'lift'),[2,0,0,''],[2,0,0,''],...run(5,0,-2,0,''),...run(2,0,-1,0,''),[0,0,0,''],[-1,0,0,'',1],...run(7,0,0,0,'brake'),[2,0,0,''],[0,0,0,''],[2,0,0,''],...run(4,0,0,0,'')]
}
// One lift. Higher resistance calls for a taller crest and deeper valleys.
// Distances are in builder pieces, with descent measured in half-height steps.
function switchfire(type){
 const {tower,half,dive}=({
  steel: {tower:13,half:4,dive:6},
  single:{tower:12,half:4,dive:5},
  wood:  {tower:18,half:6,dive:9},
  toy:   {tower:17,half:6,dive:8}
 })[type==='hanging'?'steel':type]
 const track=[]
 function line(n,g=0,b=0,d=0,power=''){
  for(let i=0;i<n;i++)track.push([d,g,b,power])
 }
 function special(id,side=1){track.push([side,0,0,'',id])}
 function bend(side,g=0){line(1,g,0,3*side)}
 function arc(side,n=1){line(1,0,side);line(n,0,side,4*side);line(1)}
 function descend(steps,side,flat){
  // Ease into and out of the valley along longer diagonal transitions.
  bend(side,-1);line(steps-3,-1);bend(-side);line(flat)
 }
 for(let grade of [1,2,3,2,1,0])line(grade===3?tower:1,grade,0,0,'lift')

 descend(12,-1,2);special(1)
 // Take the reversals diagonally to stretch the pullouts.
 descend(half,1,1);bend(-1);special(12)
 bend(-1);bend(1);special(13);bend(1)
 line(1);arc(1,2)
 descend(dive,-1,3);bend(-1);special(7)
 bend(1,-1);bend(-1);special(8);bend(1)

 // A second loop leads through the infield and back beneath the upper track.
 line(2);special(1,-1);line(1);special(3)
 line(2);arc(1,2)
 if(type==='wood'||type==='toy'){line(2,-1);line(2)}
 special(2,-1)
 line(1,0,1);line(1,-1,1,4);line(2,-1);line(1);arc(1)
 special(9)

 // Use the actual coast speed to place the receiver.
 const approach=route(track)
 const takeoff=n=>simulate(approach,false,n,type==='toy',types[type]).frames.at(-1).v
 // Extra rolling resistance makes the wooden jump sensitive to train length.
 // Aim the showcase landing midway between its shortest and longest trains.
 const speed=Math.round((type==='wood'?(takeoff(1)+takeoff(8))/2:takeoff(4))*10)
 track.push([4,0,0,'',14,0,speed])
 line(1)
 const [x,y,z]=route(track).at(-1).slice(0,3).map(v=>Math.round(v*2)/2)
 line(x+1);arc(-1,2);line(1);arc(-1);line(1);special(15)
 // Cross at x=4, pass beneath the lift and spiral down to lake level.
 const down=2*(z-2.5)
 line(y+7-down);line(down,-1);line(1);arc(-1)
 special(3);arc(-1);arc(-1)
 line(1,0,-1);line(1,-1,-1,-4);line(1);arc(-1)
 special(16);arc(-1);line(2);arc(-1)
 line(3,0,0,0,'brake')
 return track
}
function frameSwitchfire(){
 angle=innerHeight>innerWidth?2.04:2.55
 pitch=.68
}
// Keep the original shared steel ride byte-for-byte, including its jump speed.
const afterburnCode='2.04.AQB1FAB6AQB1AQBwAQAHAhwyAQAgBgAlAQFQARxyAQAgARyBAQAlARyBAT_vARyBARx7AULjARx7AQAlAQAMAhw7AQAlARx4AwAgARx7AwAlARyBAQhaARxyARyBAQmGARx7AgAlAQFSAQAlAQOqAgAlAQAMAhw7AQAlAQJ8AQAMARwyAgAgAQAlAQAMARw7AQAlAQqyAQAMAhw7ARwyAxw7AQAlAYK3DwAlAQAMAhw7AgAlAQAMARw7AgAlAe5IBgAlAQAgAQAlAQAMARw7AQAlAQOqAQAMARw7AQAlAQAMARw7AQAlAQAMARwyAQAlAQAMARw7AQAlAe5KAQAMARw7AgAlAQAMARw7AQAlAwEG.Afterburn'
const examples={
 blank:()=>({name:'Untitled',kit:kit(),cars,t:[]}),
 switchfire:()=>({name:'Switchfire',kit:kit(),cars:4,t:switchfire(kit())}),
 afterburn:()=>unpack(afterburnCode),
 pine:()=>({name:'Pine Run',kit:'steel',cars:4,t:starter()}),
 tabletop:()=>({name:'Tabletop Twist',kit:'toy',cars:4,t:toyDemo()}),
 tower:()=>({name:'Tower Run',kit:'toy',cars:4,t:towerDemo()})
}
let pendingExample=null
function chooseExample(id){
 requestOpen(id,examples[id]())
}
function requestOpen(id,item){
 pendingExample={id,item}
 if(!plan&&(isSaved()||!track.length&&!future.length&&designName==='Untitled')){confirmExample(false);return}
 $('#replaceTitle').textContent=id==='blank'?'Start a new coaster?':(['saved','import','recent'].includes(id)?'Open ':'Edit ')+item.name+'?'
 $('#replaceWarning').textContent='This replaces the current draft of “'+designName+'”.'
 $('#replaceError').textContent=''
 $('#replaceDraft').showModal()
}
function confirmExample(keep){
 if(!pendingExample)return
 const {id,item}=pendingExample
 if(keep){
  if(!writeBooks([snapshot(uniqueName(designName)),...books])){
   $('#replaceError').textContent='Couldn’t save a copy. Download a file instead.'
   return
  }
 }
 if($('#replaceDraft').open)$('#replaceDraft').close()
 pendingExample=null
 menu.close()
 stopCamera()
 if(id==='switchfire')frameSwitchfire()
 else if(id==='tower'){angle=-.53;pitch=.35}
 else{angle=.49;pitch=.69}
 guide=false
 loadDesign(item,id==='saved'?item.id:null)
 if(keep)say('Copy saved in My coasters')
}
