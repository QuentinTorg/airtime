let playback=0,rideClock=0,rate=1,paused=false,lastTick=0,seat=false
function currentFrame(){
 let frames=ride.audioFrames||ride.frames
 return frames[Math.min(frames.length-1,Math.round(rideClock*60))]
}
function startRun(){
 stop();stopCamera();hint.hidden=true
 let closed=match(tip)
 simPath=points;simClosed=closed
 let ordered=route(track,false),i=ordered.findIndex(p=>p[6]==='station')
 points=closed?ordered.slice(i):ordered
 if(closed&&i)points.push(...ordered.slice(1,i+1))
 lengths=[0];for(let j=1;j<points.length;j++)lengths.push(lengths.at(-1)+4*Math.hypot(...points[j].slice(0,3).map((v,k)=>v-points[j-1][k])))
 heat=0;analysisOpen=false;view=0
 ride=simulate(points,closed,cars,toy,profile())
 prepareTrains();rideClock=0;rate=1;paused=false;seat=false
 panel.hidden=true;direct.hidden=true;tools.hidden=true;$('#brand').hidden=true
 $('#ridebar').hidden=false;$('#hud').hidden=false;$('#result').hidden=true
 $('#speedToggle').textContent='1×';$('#scrub').max=ride.seconds
 soundIcon();fit();showFrame();play()
}
function play(){
 cancelAnimationFrame(playback);startSound();lastTick=performance.now()
 if(xrActive)return
 function step(now){
 if(!ride||paused)return
 rideClock=Math.min(ride.seconds,rideClock+Math.max(0,(now-lastTick)/1000)*rate)
 lastTick=now;showFrame();if(!paused)playback=requestAnimationFrame(step)
 }
 playback=requestAnimationFrame(step)
}
// A repeatable camera path, independent of playback speed and render rate.
// Ease out to a whole-course orbit between trains, even when scrubbing.
function cinemaFrame(){
 const t=rideClock,start=ride.starts[ride.focus],elapsed=t-start
 const end=ride.stops.get(start)??start+ride.raw.seconds
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 const phase=elapsed%16
 let handoff=start
 for(let i=0;i<ride.focus;i++){
  const other=ride.starts[i]
  handoff=Math.max(handoff,ride.stops.get(other)??other+ride.duration)
 }
 const blend=smooth((phase-1.2)/3.6)*smooth((15-phase)/3.6)*
  smooth((end-t)/2.8)*smooth((t-handoff)/2.8)
 angle=ride.cinemaAngle+(reduced.matches?0:t*.135)
 pitch=.72-.19*blend
 const [wide,x,y]=bounds()
 S=wide;X=x;Y=y
 if(!blend)return

 // Average the car centers, including the tail wrapping across the station.
 // A little look-ahead leaves space in front without whipping around bends.
 const f=frameAt(elapsed),span=(cars-1)*profile().spacing
 let u=0,v=0
 for(let i=0;i<cars;i++){
  const p=pointFrame(carPosition(f.s,i))[0]
  const [px,py]=proj(p)
  u+=px;v+=py
 }
 const ahead=proj(pointFrame(Math.min(ride.raw.length,f.s+Math.max(-5,Math.min(5,f.v*.24))))[0])
 u=.86*u/cars+.14*ahead[0]
 v=.86*v/cars+.14*ahead[1]-.22
 const height=Math.max(90,H-178),size=Math.min(A-30,height)
 const close=Math.max(wide,size/(5.2+span/4))
 // Blend in screen space to keep the train visible throughout the zoom.
 S=wide*Math.pow(close/wide,blend)
 X=(x+u*wide)*(1-blend)+A*.5*blend-u*S
 Y=(y+v*wide)*(1-blend)+(60+height*.5)*blend-v*S
}
function showFrame(){
 let f=currentFrame(),end=rideClock>=ride.seconds
 ride.focus=focusAt(rideClock)
 const dt=rideClock-ride.starts[ride.focus]
 if(seat&&(rideClock>=ride.stops.get(ride.starts[ride.focus])||ride.exit&&dt>=ride.raw.seconds+ride.exit.fall)){
  seat=false;view=0;$('#camera').hidden=false;fit()
 }
 let dispatch=$('#dispatch')
 dispatch.disabled=end||ride.starts.length>=6||ride.starts.at(-1)>rideClock
 dispatch.textContent=ride.starts.at(-1)>rideClock?'Queued':ride.starts.length>1?'＋ Train · '+ride.starts.length:'＋ Train'
 if(end)paused=true
 if(paused)stopSound()
 let tag=$('#powerReadout'),drive=({water:'Splash!',air:'Airborne',brake:'Brakes',lift:'Lift',launch:'Launch'})[f.drive]
 if(ride.passes.length){
  const p=points[indexAt(f.s)]
  if(p.alt)drive=laneAt(p,ride.focus,rideClock)===p?'Switch · A':'Switch · B'
 }
 if(ride.crashes.some(event=>rideClock>=event.t&&rideClock<event.t+1.3))drive='Collision'
 tag.hidden=!drive||end;tag.textContent=drive||''
 $('#readout').textContent=(f.v<0?'↶ ':'')+Math.round(Math.abs(f.v)*3.6)+' km/h   ·   '+f.g.toFixed(1)+' G   ·   '+rideClock.toFixed(1)+' s'
 $('#scrub').value=rideClock
 $('#pauseBtn').textContent=end?'Replay':paused?'Play':'Pause'
 $('#rideBtn').textContent=cameras[view]
 if(analysisOpen&&$('#cursor')){let x=300*rideClock/ride.seconds;$('#cursor').setAttribute('x1',x);$('#cursor').setAttribute('x2',x)}

 $('#result').hidden=!end||analysisOpen
 if(end){
 let msg={limit:'Time limit',complete:'Circuit complete',stall:liftRange()?'Stalled on the climb':'Stalled · Try a launch',end:'Off the rails',miss:'Missed landing',collision:'Train collision'}[ride.status]
 if(ride.status==='stall'&&ride.shuttle)msg=({station:'Back at station',lift:'Held by lift',buffer:'End of return track',settled:'Settled'})[ride.rest]+' · '+ride.reversals+(ride.reversals===1?' reversal':' reversals')
 if(ride.crashes.length&&ride.status!=='collision')msg+=' · '+ride.crashes.length+' collision'+(ride.crashes.length===1?'':'s')
 $('#result').innerHTML='<b>'+msg+'</b><br>'+Math.round(ride.top*3.6)+' km/h peak · '+ride.peak.toFixed(1)+' G max · '+Math.round(ride.shuttle?ride.travelled:ride.stopDistance)+' m'+(ride.lateral>.1?'<br>'+ride.lateral.toFixed(1)+' G sideways':'')+(ride.status==='miss'?'<button onclick="tuneMiss()">Retune jump</button>':'')+(ride.status==='stall'&&!ride.shuttle&&liftRange()?'<button onclick="fixLift()">Add lift &amp; retry</button>':'')
 }
 draw()
}
function pausePlay(){
 if(!ride)return
 if(rideClock>=ride.seconds)rideClock=0
 paused=!paused;showFrame();if(!paused)play()
}
function scrubTo(s){
 if(!ride)return
 paused=true
 // The slider advances by hundredths. Its last tick can fall just short of impact.
 rideClock=Number(s)>=ride.seconds-.009999?ride.seconds:Math.max(0,Number(s))
 showFrame()
}
function speedUp(){rate=rate===1?2:rate===2?4:rate===4?.5:1;$('#speedToggle').textContent=rate+'×';if(!paused){lastTick=performance.now();startSound()}}
function switchSeat(){if(analysisOpen)toggleAnalysis();setView((view+1)%5)}
function editAgain(){
 if(view===4){angle=ride.cinemaAngle;pitch=ride.cinemaPitch}
 stopSound();cancelAnimationFrame(playback);ride=null;seat=false;view=heat=0;analysisOpen=false;$('#report').hidden=true;refresh()
 panel.hidden=false;direct.hidden=false;tools.hidden=false;$('#brand').hidden=false;$('#camera').hidden=false
 $('#ridebar').hidden=true;$('#hud').hidden=true;$('#result').hidden=true
 ui();fit()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ride){paused=true;showFrame()}})

// Trace the stalled climb back to its foot, keeping the rest of the layout intact.
function liftRange(){
 let pivot=indexAt(ride.stopDistance),range=[]
 let up=j=>points[j]&&points[j-1]&&points[j][2]>points[j-1][2]+.00001
 let i=pivot;while(i>1&&up(i-1))i--
 for(;i<points.length&&up(i);i++){
   let n=points[i][8]
   if(n!=null&&!track[n][4]&&track[n][3]!=='launch')range.push(n)
 }
 return range.some(i=>track[i][3]!=='lift')?range:null
}
function fixLift(){
 let range=liftRange(),view=seat
 if(!range)return
 editAgain()
 commit(track.map((p,i)=>range.includes(i)?[...p.slice(0,3),'lift',...p.slice(4)]:p))
 startRun();if(view)switchSeat()
}
