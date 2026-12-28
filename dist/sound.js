// Ride effects only. Synthesize in short blocks using the simulated wheel travel,
// not the display frame rate. No recordings, downloads or microphone required.
const soundHz=24000
function wheelSynth(plastic,type='steel'){
 const wooden=type==='wood',single=type==='single'
 let lo=0,wind=0,mid=0,hi=0,roar=0,motor=0,phase=0,clack=0,rack=0,whine=0
 let clickAge=1,liftAge=1,attack=0,chain=0,brakes=0,launch=0,level=0
 const echo=new Float32Array(plastic?787:1319)
 let head=0
 const dt=1/soundHz, tau=2*Math.PI
 return function render(samples,frames,time){
  for(let i=0;i<samples.length;i++){
   let ix=(time+i*dt)*60,j=Math.min(frames.length-1,Math.floor(ix)),a=frames[j],b=frames[j+1]||a
   let v=Math.abs(a.v+(b.v-a.v)*(ix-j)),speed=Math.min(1.4,v/22)
   let noise=Math.random()*2-1
   lo+=.032*(noise-lo);wind+=.063*(lo-wind)
   mid+=.18*(noise-mid);hi+=.53*(noise-hi)
   roar+=(.035+.07*speed)*(mid-roar)
   level+=.002*(Math.min(1.35,.25+Math.abs(a.g)*.52+Math.abs(a.l)*.18)-level)
   chain+=.004*((a.drive==='lift'?1:0)-chain)
   brakes+=.002*((a.drive==='brake'?1:0)-brakes)
   launch+=.002*((a.drive==='launch'?1:0)-launch)
   phase=(phase+v*dt*(plastic?6.2:2.6))%1
   // Paired axle impacts, with short hollow plastic or deep steel resonances.
   clack+=v*dt/(plastic?1.5:wooden?1.03:single?6:3.8)
   if(clack>=1){clack--;clickAge=0;attack=(.65+.35*Math.random())*Math.min(1,v/9)}
   clickAge+=dt
   rack+=v*dt/(plastic?.31:.45)
   if(rack>=1){rack--;liftAge=0}
   liftAge+=dt
   let y=(plastic?1.21*(mid-lo)+.31*(hi-mid):2.25*roar+.63*mid)*Math.sqrt(speed)*level
   y*=.86+.14*Math.sin(tau*phase)
   y+=(plastic?.55:3.6)*speed*speed*wind
   if(clickAge<.09){
    let t=clickAge
    let body=plastic?Math.sin(tau*810*t)+.56*Math.sin(tau*1520*t):Math.sin(tau*98*t)+.55*Math.sin(tau*285*t)
    if(wooden)body=Math.sin(tau*167*t)+.65*Math.sin(tau*403*t)+.36*Math.sin(tau*80*t)
    y+=attack*level*(body*Math.exp(-t*(plastic?185:65))*.79+noise*Math.exp(-t*305)*.62)
   }
   if(chain>.001){
    let t=liftAge
    y+=chain*(.10*(hi-mid)+Math.exp(-t*(plastic?158:91))*(.47*noise+.55*Math.sin(tau*t*(plastic?1340:485))))
   }
   motor=(motor+dt*((plastic?285:64)+v*(plastic?24:17)))%1
   whine=(whine+dt*((plastic?1330:750)+7*v))%1
   y+=launch*(.22*Math.sin(motor*tau)+.34*mid)+brakes*(.32*(mid-lo)+.06*Math.sin(whine*tau))
   if(single)y=.65*y+speed*(.55*wind+.041*Math.sin(tau*motor))
   if(wooden)y+=.67*roar*speed+.08*noise*speed*Math.exp(-clickAge*36)
   if(a.drive==='air')y=wind*(.6+speed*1.7)
   if(a.drive==='water')y+=(.35+speed)*(.44*hi+mid)
   if(a.impact!=null){
    let t=a.impact
    y+=Math.exp(-t*6)*(2*noise+3*Math.sin((plastic?1300:480)*t/(1+t*5)))+Math.exp(-t*3)*mid
   }
   y+=echo[head]*(plastic?.22:.12);echo[head]=y;head=(head+1)%echo.length
   samples[i]=.49*y/(1+Math.abs(y))
  }
 }
}
let soundOn=true,audioCtx,stream
try{soundOn=localStorage.airtimeSound!=='off'}catch{}
function soundIcon(){
 const el=$('#soundToggle')
 el.setAttribute('aria-pressed',String(soundOn))
 el.title=soundOn?'Mute ride':'Unmute ride'
 el.setAttribute('aria-label',el.title)
}
function stopSound(){
 if(!stream)return
 clearInterval(stream.timer)
 let t=audioCtx.currentTime,vol=stream.gain.gain
 vol.cancelScheduledValues(t);vol.setTargetAtTime(0,t,.008)
 for(let node of stream.nodes)node.stop(t+.045)
 stream=null
}
function startSound(){
 stopSound()
 if(!soundOn||paused||!ride||!window.AudioContext&&!window.webkitAudioContext)return
 try{
  const ac=audioCtx??=new (window.AudioContext||window.webkitAudioContext)()
  if(ac.state==='suspended'||ac.state==='interrupted')ac.resume().catch(()=>{})
  let gain=ac.createGain(),render=wheelSynth(toy,kit()),nodes=new Set()
  gain.gain.value=0;gain.connect(ac.destination)
  let start=ac.currentTime+.035,begin=rideClock,offset=0,step=rate
  gain.gain.setTargetAtTime((seat?1:.72)/Math.sqrt(Math.max(1,step)),start,.018)
  function schedule(){
   if(!stream||stream.gain!==gain||!ride)return
   let now=ac.currentTime
   let behind=(now-start)*step-offset
   if(behind>0)offset+=behind
   while(start+offset/step<now+1.15&&begin+offset<ride.seconds){
    let len=Math.ceil(Math.min(1,ride.seconds-begin-offset)*soundHz)
    let buffer=ac.createBuffer(1,len,soundHz)
    render(buffer.getChannelData(0),ride.audioFrames||ride.frames,begin+offset)
    let node=ac.createBufferSource()
    node.buffer=buffer;node.playbackRate.value=step;node.connect(gain)
    nodes.add(node);node.onended=()=>{nodes.delete(node);node.disconnect()}
    node.start(start+offset/step)
    offset+=len/soundHz
   }
  }
  stream={gain,nodes}
  schedule();stream.timer=setInterval(schedule,250)
 }catch{stopSound();soundOn=false;soundIcon()}
}
function toggleSound(){
 soundOn=!soundOn;soundIcon()
 try{localStorage.airtimeSound=soundOn?'on':'off'}catch{}
 startSound()
}
