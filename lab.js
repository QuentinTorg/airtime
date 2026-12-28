const $=s=>document.querySelector(s), cv=$('canvas'),c=cv.getContext('2d'),panel=$('aside'),modes=['Classic','Contextual','Direct']
let mode=0,track=[],past=[],future=[],angle=.49,W,H,S,X,Y,A,B,points,tip,timer
let turn=0,grade=0,guide=false,hold,held=false
const turns=['Tight L','Left','Straight','Right','Tight R'],grades=['Steep ↓','Drop','Level','Climb','Steep ↑']
try{mode=Number(localStorage.airtimeMode)||0}catch{}
function say(t){hint.hidden=false;hint.textContent=t;clearTimeout(timer);timer=setTimeout(()=>hint.hidden=true,2500)}
function change(i){mode=i;try{localStorage.airtimeMode=i}catch{}menu.close();ui();fit()}
function stop(){clearTimeout(hold)}
panel.addEventListener("lostpointercapture",e=>{if(e.target===panel)stop()})
window.addEventListener('pointerup',stop);window.addEventListener('pointercancel',stop);window.addEventListener('blur',stop)
function repeat(e){
 if(e.button!==0||!e.isPrimary)return
 stop();held=false
 const pointer=e.pointerId
 hold=setTimeout(function next(){
  if(!held){
   // The piece buttons are replaced on build. Keep the release event on the panel.
   try{panel.setPointerCapture(pointer)}catch{return}
   held=true
  }
  if(!document.hidden&&valid(turn,grade)&&!ride&&!plan){
   add()
   if(valid(turn,grade))hold=setTimeout(next,245)
  }
 },430)
}
function pieceName(axis,v){
 if(axis&&Math.abs(v)===3)return v<0?'90° ↓':'90° ↑'
 if(!axis&&Math.abs(v)===3)return v<0?'45° L':'45° R'
 if(!axis&&Math.abs(v)===4)return v<0?'Left':'Right'
 return (axis?grades:turns)[v+2]
}
function icon(axis,v){
 // Project both rails and build transverse ties along the same centerline.
 let pts=Array.from({length:21},(_,i)=>{
 let t=i/20,a=Math.sign(v)*t*Math.PI/2,r=Math.abs(v)==2?13:21
 if(axis&&Math.abs(v)===3)return [28,17+Math.sign(v)*(.5-t)*26,5,0]
 if(!axis&&Math.abs(v)===3){
  a*=.5
  return [28+Math.sign(v)*(34*(1-Math.cos(a))-5),29-34*Math.sin(Math.abs(a)),4*Math.cos(a),4*Math.sin(a)]
 }
 if(axis)return [6+t*44,17+v*(.5-t)*10,0,4]
 if(!v)return [28,29-t*24,5,0]
 return [28-Math.sign(v)*r/2+Math.sign(v)*r*(1-Math.cos(a)),29-r*Math.sin(Math.abs(a))-(21-r)*t,4*Math.cos(a),4*Math.sin(a)]
 })
 let p=(i,m)=>[pts[i][0]+pts[i][2]*m,pts[i][1]+pts[i][3]*m].map(x=>x.toFixed(1)).join(',')
 return '<svg viewBox="0 0 56 34" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round"><path opacity=".66" stroke-width="1.7" d="'+[1,5,9,13,17,20].map(i=>'M'+p(i,-1.22)+'L'+p(i,1.22)).join('')+'"/><path stroke-width="2.4" d="'+[-1,1].map(m=>'M'+pts.map((_,i)=>p(i,m)).join('L')).join('')+'"/><circle cx="'+pts[0][0]+'" cy="'+pts[0][1]+'" r="3.3" fill="#ff783c" stroke="none"/></svg>'
}
function canPick(axis,v){
 if(plan?.insert){
  const d=axis?turn:v,g=axis?v:grade,h=plan.anchor[4]
  return !(Math.abs(h)===3||Math.abs(g)===3)||(!d&&h*g>=0)
 }
 return axis?valid(turn,v):valid(v,grade)}
function pick(axis,v){
 if(!canPick(axis,v)){
 say(plan?.insert?'Straighten or level out first':axis?problem(turn,v):problem(v,grade))
 return
 }
 if(axis)grade=v;else turn=v
 hint.hidden=true;if(plan?.insert)return updateInsert()
 ui();layout();focusTip()
}
function levelStraight(){if(!problem(0,0,0)){turn=grade=bank=0;ui();layout();focusTip()}}
function diff(p){let h=Math.round(4*(p[2]-points[0][2]));return h?Math.abs(h)+' m '+(h>0?'above':'below'):'Same height'}
let buildGhost=null
function ui(){
 $('nav').innerHTML=modes.map((n,i)=>'<button class="'+(mode==i?'active':'')+'" onclick="change('+i+')">'+n+'</button>').join('')
 tools.children[0].disabled=!past.length&&!track.length&&!plan;tools.children[1].disabled=!!plan?.insert||!future.length
 let closed=match(tip),ok=!plan&&!closed&&valid(turn,grade)
 buildGhost=plan?plan.path||null:mode!==2&&ok?pieceArc(tip,buildSpec()):null
 let end=buildGhost?.at(-1),done=end&&match(end)
 let row=axis=>'<div class=row role=group aria-label="'+(axis?'Slope':'Direction')+'">'+(axis?[-3,-2,-1,0,1,2,3]:[-2,-4,-3,0,3,4,2]).map(v=>{
 const rolling=axis&&followsSlope(plan?.element)
 let on=(axis?rolling?plan.slope:grade:Math.abs(turn)===1?turn*4:turn)==v,can=rolling||canPick(axis,v)
 let action=rolling?'previewElement(plan.element,plan.sign,'+v+')':'pick('+axis+','+v+')'
 if(mode==1&&!can&&!on&&v!==0)return ''
 return '<button class="piece '+(on?'active':'')+'" aria-pressed="'+on+'" '+(!can?'aria-disabled="true"':'')+' onclick="'+action+'">'+icon(axis,v)+pieceName(axis,v)+'</button>'
 }).join('')+'</div>'
 const upside=inverted(plan?.insert?plan.anchor:tip)
 const flip=plan?.insert?'':'<button id=halfRoll title="Half roll '+(upside?'upright':'upside down')+'" class="'+(upside?'inverted':'')+'" onclick="previewElement(18,1,grade)"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15a9 9 0 1 1 18 0m-4-4 4 4 2-5"/><g transform="rotate('+(upside?180:0)+' 12 15)"><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M8 17h8m-10 3h12"/></g></svg>180°</button>'
 let opts='<div class="row aux" role="group" aria-label="Bank angle">'+[-1,0,1].map(n=>'<button title="'+['Bank left','Unbank','Bank right'][n+1]+'" aria-pressed="'+(bank===n)+'" class="'+(bank===n?'active':'')+'" onclick="setBank('+n+')"><svg viewBox="0 0 40 20" aria-hidden="true"><g transform="rotate('+(n*27+(upside?180:0))+' 20 10)" stroke="currentColor" stroke-width="2.5"><path d="M6 11h28"/><circle cx="9" cy="8" r="2"/><circle cx="31" cy="8" r="2"/></g></svg></button>').join('')+flip+'<button id=powerBtn class="'+(drive?'active':'')+'" onclick="openDrive()">'+(drive?drive[0].toUpperCase()+drive.slice(1):'Power')+' ▾</button></div>'
 if(plan?.insert){
  const label='Insert '+(plan.after?'after':'before')+' #'+(plan.index+1)
  panel.innerHTML='<div class="split insertStatus"><b>'+label+'</b><small role=status class="'+(plan.warning?'warn':'')+'">'+plan.note+'</small></div>'+
   row(0)+row(1)+opts+'<div class=row><button onclick="cancelPlan()">Cancel</button><button id=build '+(plan.candidate?'':'disabled')+' onclick="endInsert(true)">＋ Insert</button></div>'
  direct.innerHTML=''
  return
 }
 let info=(backwards?'<button id=backStop onclick="flipEnd()">← Backward · Switch end</button>':'')+'<button id=height aria-expanded="'+guide+'" onclick="guide=!guide;ui();layout();focusTip()"><span><small>'+(backwards?'End':points[0][8]!=null?'Target':'Start')+'</small>'+Math.round(points[0][2]*4)+' m</span><span><small>'+(upside?'Inverted':'Track end')+'</small>'+Math.round(tip[2]*4)+' m</span><span><small>'+(closed?'Complete':mode==2?'Now':'After build')+'</small><b>'+(closed?'Joined':mode==2?diff(tip):ok?diff(end):'Blocked')+'</b></span>'+(guide?'−':'+')+'</button>'
 let dx=points[0][0]-tip[0],dy=points[0][1]-tip[1],a=tip[3]
 let forward=Math.round(dx*Math.cos(a)+dy*Math.sin(a)),side=Math.round(dy*Math.cos(a)-dx*Math.sin(a))
 function gap(n,pos,neg){return n?Math.abs(n)+(Math.abs(n)==1?' square ':' squares ')+(n>0?pos:neg):''}
 let offsets=[gap(forward,'ahead','behind'),gap(side,'right','left')].filter(Boolean).join(', ')
 if(guide)info+='<div id=guide>Target '+(offsets?'from the train · '+offsets:'on this grid point')+'<br>'+diff(tip)+' · '+(equal(Math.cos(a-points[0][3])-1)?'Heading aligned':'Needs '+['alignment','45° left','a left turn','135° left','two turns','135° right','a right turn','45° right'][(Math.round((a-points[0][3])*4/Math.PI)%8+8)%8])+(tip[4]?' · Level out':'')+(inverted(tip)!==inverted(points[0])?' · Needs half roll':'')+'</div>'
 let actions='<div class=row id=actions><button id=runTest onclick="startRun()">▶ Test</button>'
 let place='<button id=build '+(!ok?'disabled':'')+' onpointerdown="repeat(event)" onclick="if(!held||!event.detail)add();held=false">'+(done?'Join station':'＋ Build')+'</button>'
 let assist='<button id=special onclick="catalog()"><svg aria-hidden="true" viewBox="0 0 24 22"><path d="M1 18h11C24 18 22 3 12 3S0 18 12 18h11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>Special</button><button id=last onclick="finish()">Finish</button>'
 let invalid=ok?'':'<div id=desc>'+problem(turn,grade)+(!problem(0,0,0)?' <button onclick="levelStraight()">Level out</button>':' Try Undo.')+'</div>'
 if(plan?.element)panel.innerHTML='<div class=split><b>'+elements[plan.element]+'</b><small>'+(plan.note||(plan.pieces.length>1?'Includes transition':'Preview'))+'</small></div>'+(plan.element===17?switchOptions(plan.sign):twistOptions(plan.element,plan.sign))+(followsSlope(plan.element)?row(1):'')+(plan.element===14?'<div class="row jumpSize"><button aria-label="Shorten gap" onclick="previewStunt(14,plan.sign-1)" '+(plan.sign===1?'disabled':'')+'>−</button><b>'+plan.sign+' blank'+(plan.sign===1?'':'s')+'</b><button aria-label="Extend gap" onclick="previewStunt(14,plan.sign+1)" '+(plan.sign===20?'disabled':'')+'>＋</button></div>':'')+'<div class=row><button onclick="cancelPlan()">Cancel</button>'+([1,2,3,4,5,7,8,9,11,12,13,18].includes(plan.element)?'<button onclick="previewElement(plan.element,-plan.sign)">Mirror</button>':'')+'<button id=build onclick="acceptPlan()">Build</button></div>'
 else if(plan)panel.innerHTML=(plan.fast?'<div class=warn>Fast return · Brake before the turn</div>':'')+'<div class=split><b>Return to station</b><small>'+(plan.notice||plan.pieces.length+' pieces')+'</small></div><div class=row><button onclick="cancelPlan()">Cancel</button><button id=build onclick="acceptPlan()">Join station</button></div>'
 else if(closed)panel.innerHTML=info+actions+'<button onclick="reopen()">Reopen</button></div>'
 else panel.innerHTML=info+(mode===2?'':row(0)+row(1))+opts+invalid+actions+assist+(mode===2?'<button onclick="focusTip()">Focus</button>':place)+'</div>'
 direct.innerHTML=mode==2&&!closed&&!plan?[[0,-1],[0,0],[0,1],[1,1],[1,0],[1,-1]].map(([axis,v],i)=>{
 let a=[-150,-90,-30,30,90,150][i]*Math.PI/180,d=axis?0:v*4,g=axis?v:tip[4]
 return valid(d,g)?'<button aria-label="'+(axis?grades:turns)[v+2]+'" style="left:'+(65*Math.cos(a)-24)+'px;top:'+(65*Math.sin(a)-24)+'px" onclick="add('+d+','+g+')">'+icon(axis,v)+'</button>':''
 }).join(''):''
}
const systemTheme=matchMedia('(prefers-color-scheme: dark)'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
let theme='system',dark=false
try{theme=localStorage.airtimeTheme||'system'}catch{}
function applyTheme(){
 dark=theme==='dark'||theme==='system'&&systemTheme.matches
 document.documentElement.classList.toggle('dark',dark)
 document.querySelectorAll('[data-theme]').forEach(b=>{
 let on=b.dataset.theme===theme
 b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)
 })
 draw()
}
function chooseTheme(value){theme=value;try{localStorage.airtimeTheme=value}catch{}applyTheme()}
systemTheme.addEventListener('change',applyTheme)
let following=false,pitch=.69,targetPitch=pitch,targetAngle=angle,frame=0,fitted=true,spaceBelow=0
function stopCamera(){
 if(frame)cancelAnimationFrame(frame)
 frame=0;targetAngle=angle;targetPitch=pitch
}
function layout(){
 W=cv.clientWidth;H=cv.clientHeight
 let r=Math.min(2,devicePixelRatio)
 if(cv.width!==Math.floor(W*r)||cv.height!==Math.floor(H*r)){cv.width=W*r;cv.height=H*r;c.scale(r,r)}
 if(ride){A=analysisOpen&&W>800?W-345:W;B=H-104-(analysisOpen&&W<=800&&H>550?205:0);draw();return}
 let side=panel.offsetLeft>50
 A=side?panel.offsetLeft:W;B=side?H:panel.offsetTop
 spaceBelow=side&&H<=540?58:0;B-=spaceBelow
 draw()
}
function proj([x,y,z]){return [x*Math.cos(angle)-y*Math.sin(angle),Math.sin(pitch)*(x*Math.sin(angle)+y*Math.cos(angle))-Math.cos(pitch)*z]}
function projectPoint(p){let [x,y]=proj(p);return [X+x*S,Y+y*S]}
function bounds(){
 let path=ride?points.concat(ride.bounds||[]):buildGhost?points.concat(buildGhost):points
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
 for(let p of allRails(path)){let [x,y]=proj(p);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
 let pad=mode==2&&!ride&&!plan?92:20,top=pad===92?pad+58:ride&&W<=960&&H>540?119:96
 let scale=Math.max(.5,Math.min(Math.max(40,A-2*pad)/(r-l+1.5),Math.max(40,B-top-pad)/(b-t+1.5)))
 let shift=0
 if(ride&&toy&&!analysisOpen){
  scale*=W<H?.88:.79
  shift=Math.max(0,B-top-pad)*.085
 }
 return [scale,A/2-(l+r)*scale/2,(B+top-pad)/2-(t+b)*scale/2+shift]
}
function fit(){
 stopCamera();layout();fitted=true;[S,X,Y]=bounds();draw()
 if(mode==2&&!ride&&!plan)focusTip()
}
function orbit(quarter){
 if(frame)cancelAnimationFrame(frame)
 if(quarter)targetAngle+=Math.PI/2
 else targetPitch=targetPitch>1.1?.69:Math.PI/2
 const start=performance.now(),a=angle,p=pitch,s=S,x=X,y=Y
 const [cx,cy]=following?projectPoint(tip):[A/2,(B+60)/2],h=tip[2],u=(cx-X)/S,v=((cy-Y)/S+Math.cos(p)*h)/Math.sin(p)
 const pivot=[u*Math.cos(a)+v*Math.sin(a),v*Math.cos(a)-u*Math.sin(a),h]
 function tick(now){
 let t=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/520)),k=t*t*(3-2*t)
 angle=a+(targetAngle-a)*k;pitch=p+(targetPitch-p)*k
 if(fitted){
 let [n,xx,yy]=bounds()
 S=s+(n-s)*k;X=x+(xx-x)*k;Y=y+(yy-y)*k
 }else{
 let [px,py]=proj(pivot);X=cx-px*S;Y=cy-py*S
 if(following&&buildGhost){
 let [ex,ey]=projectPoint(buildGhost.at(-1))
 X+=Math.max(20-ex,Math.min(0,A-20-ex))
 Y+=Math.max(80-ey,Math.min(0,B-20-ey))
 }
 }
 draw()
 frame=t<1?requestAnimationFrame(tick):0
 }
 frame=requestAnimationFrame(tick)
}
function focusTip(){
 stopCamera();following=true;fitted=false
 let [x,y]=projectPoint(tip),m=mode==2?94:44
 let [u,v]=buildGhost?projectPoint(buildGhost.at(-1)):[x,y]
 if(Math.abs(u-x)>A-2*m||Math.abs(v-y)>B-2*m-58){
 let f=Math.min(1,(A-2*m)/Math.max(1,Math.abs(u-x)),(B-2*m-58)/Math.max(1,Math.abs(v-y)))
 if(f>0&&f<1&&mode!=2){S*=f*.97;return focusTip()}
 }
 X+=Math.max(m-Math.min(x,u),Math.min(0,A-m-Math.max(x,u)))
 Y+=Math.max(m+58-Math.min(y,v),Math.min(0,B-m-Math.max(y,v)))
 draw()
}
function zoom(f){stopCamera();following=false;fitted=false;let n=Math.min(160,Math.max(4,S*f));X=A/2+(X-A/2)*n/S;Y=B/2+(Y-B/2)*n/S;S=n;draw()}
function line(ps,color,w,fill=false){c.beginPath();for(let p of ps)c.lineTo(...p);if(fill){c.fillStyle=color;c.fill()}else{c.lineWidth=w;c.strokeStyle=color;c.stroke()}}
function world(ps,col,w){line(ps.map(projectPoint),col,w)}
function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
var xrActive=false
function draw(){
 if(!S||xrActive)return
 let overhead=pitch>1.1
 let button=$('#tilt')
 button.textContent=overhead?'3D':'Top'
 button.classList.toggle('active',overhead)
 
 c.lineJoin='round';c.lineCap='round'
 if(ride){
  if(view===4)cinemaFrame()
  scene(seat,currentFrame().s,null)
  if(!seat&&rideClock>=ride.seconds&&!(ride.status==='stall'&&ride.shuttle)&&['end','miss','collision','stall'].includes(ride.status)){
   const p=ride.status==='collision'?ride.contact:ride.status==='end'?ride.bounds.at(-1):atDistance(ride.stopDistance)
   if(p){
    let [x,y]=projectPoint(p)
    c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.arc(x,y,15,0,2*Math.PI);c.stroke()
    c.strokeStyle='#d74622';c.lineWidth=3;c.stroke()
    line([[x-6,y-25],[x,y-18],[x+6,y-25]],'#d74622',0,true)
   }
  }
  return
 }
 const end=buildGhost||[tip]
 scene(false,10,selected<0?buildGhost:null)
 const marker=p=>projectPoint(kit()==='hanging'?offset(p,0,.64):p)
 if(plan?.insert){
  const [x,y]=marker(plan.marker)
  if(plan.returnMarker){
   const [u,v]=marker(plan.returnMarker)
   dot(u,v,7,'white');dot(u,v,4,'#05857b')
  }
  dot(x,y,8,'white');dot(x,y,5,plan.candidate?'#ce197f':'#c13c20')
  return
 }
 let [sx,sy]=marker(points[0]),[tx,ty]=marker(tip)
 if(guide&&!match(tip)){
 c.setLineDash([6,5]);line([[sx,sy],projectPoint([tip[0],tip[1],points[0][2]]),[tx,ty]],dark?'#abfceb':'#153c55',2);c.setLineDash([])
 }
 c.font="bold 12px system-ui";c.textAlign="center"
 function tag(x,y,t,color){
 let w=c.measureText(t).width+18
 x=Math.max(w/2+2,Math.min(A-w/2-2,x))
 c.fillStyle=color;c.beginPath();c.roundRect(x-w/2,y-36,w,23,8);c.fill();c.fillStyle="white";c.fillText(t,x,y-20)
 }
 dot(sx,sy,6,'#193641');dot(sx,sy,3,'white')
 if(sx>0&&sx<A&&sy>34&&sy<B)tag(sx,sy,(backwards||points[0][8]!=null?'Target':'Start')+' · '+Math.round(points[0][2]*4)+' m','#193641')
 if(mode!=2&&!match(tip)&&Math.hypot(tx-sx,ty-sy)>85){
 let [ex,ey]=marker(end.at(-1))
 let below=ey<ty&&Math.abs(tx-ex)<52&&ty+38<B
 tag(tx,ty+(below?49:0),Math.round(tip[2]*4)+' m','#08685e')
 }
 if(match(tip)||selected>=0)return
 let [x,y]=marker(end.at(-1));dot(x,y,8,'white');dot(x,y,5,'#007f84')
 direct.style.left=x+'px';direct.style.top=y+'px'
}
let pointers=new Map(),dist=()=>{let [a,b]=pointers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
cv.onpointerdown=e=>{if(seat)return;stopCamera();following=false;fitted=false;cv.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)
 tapStart=pointers.size===1&&e.button===0?[e.clientX,e.clientY]:null
 if(pointers.size===2)beginGesture()}
cv.onpointermove=e=>{let p=pointers.get(e.pointerId);if(!p)return;pointers.set(e.pointerId,e)
 if(tapStart&&Math.hypot(e.clientX-tapStart[0],e.clientY-tapStart[1])>6)tapStart=null
 if(pointers.size===2)moveGesture();else if(e.shiftKey||e.buttons===2){
 let old=projectPoint(tip);angle+=(e.clientX-p.clientX)*.009;pitch=Math.max(.18,Math.min(Math.PI/2,pitch+(e.clientY-p.clientY)*.007))
 let now=projectPoint(tip);X+=old[0]-now[0];Y+=old[1]-now[1];draw()
 }else{X+=e.clientX-p.clientX;Y+=e.clientY-p.clientY;draw()}}
cv.oncontextmenu=e=>e.preventDefault()
cv.onpointerup=cv.onpointercancel=e=>{
 pointers.delete(e.pointerId)
 if(tapStart&&e.type==='pointerup'&&!ride&&!plan)inspectAt(...tapStart)
 tapStart=null;if(pointers.size===2)beginGesture()
}
cv.onwheel=e=>{if(seat)return;e.preventDefault();zoom(e.deltaY>0?.9:1.1)}
onresize=fit;onkeydown=e=>{if($('dialog[open]'))return;if(ride){if(e.code==='Escape')editAgain();else if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();pausePlay()}return}if(plan){if(e.code==='Escape')cancelPlan();return}if(e.code=='Space'&&mode!=2&&e.target.tagName!=='BUTTON'){e.preventDefault();add()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='z'){e.preventDefault();e.shiftKey?redo():undo()}}
function openDrive(){
 for(let [i,b] of Array.from($('#driveMenu').querySelectorAll('button')).slice(1).entries()){
 b.classList.toggle('active',drive===units[i])
 b.setAttribute('aria-pressed',drive===units[i])
 }
 $('#driveMenu').showModal()
}
track=loadTrack();initDesign();applyTheme();refresh();fit()

// Opening another fragment in this tab wouldn't normally reload the app.
window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#ride='))location.reload()})
