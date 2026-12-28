let view=0,heat=0,analysisOpen=false,cars=4,simPath,simClosed
const cameras=['Front seat','Back seat','Chase','Cinema','Overview']
const mapNames=['Track','Speed','Vertical G','Side G']
function indexAt(m){
 let a=0,b=lengths.length-1
 while(b-a>1){let i=(a+b)>>1;if(lengths[i]<m)a=i;else b=i}
 return b
}
function measure(run){
 let air=0,side=0,high=0,low=0,jerk=0,exposure=0,prev=run.frames[0],peakRisk=0,hot=prev,maxSpeed=prev
 let cells=[]
 for(let f of run.frames){
  let dt=f.t-prev.t
  if(f.g<.15)air+=dt
  if(Math.abs(f.l)>side)side=Math.abs(f.l)
  if(f.g>high){high=f.g;hot=f}
  if(Math.abs(f.v)>Math.abs(maxSpeed.v))maxSpeed=f
  low=Math.min(low,f.g)
  exposure=Math.max(0,exposure+(f.g>4?f.g-4:-.8)*dt);peakRisk=Math.max(peakRisk,exposure)
  jerk=Math.max(jerk,dt>.01?Math.abs(f.g-prev.g)/dt:0)
  const i=indexAt(f.s)
  if(!cells[i]||Math.abs(f.v)>Math.abs(cells[i].v))cells[i]=f
  prev=f
 }
 let excitement=run.top*.17+air*.7+Math.min(2,run.seconds/18)+Math.min(3,high*.42)
 let intensity=Math.min(10,run.top*.08+Math.max(0,high-1)*.82+side*.89-low*.46)
 let nausea=Math.min(10,side*1.28+intensity*.28+Math.min(1.4,jerk/95))
 // Apply the intensity penalty to the raw score before clipping to the scale.
 excitement=Math.min(10,Math.max(0,excitement-Math.max(0,intensity-8)*.8))
 return {air,side,high,low,jerk,hot,maxSpeed,cells,ratings:[excitement,intensity,nausea],risk:peakRisk>2?'High':peakRisk>.55?'Medium':'Low'}
}
function colorAt(i){
 if(!heat||!ride)return ''
 let f=ride.stats.cells[i]||ride.stats.cells[i-1]||ride.stats.cells[i+1]
 if(!f)return '#84949e'
 let v=heat===1?Math.abs(f.v)/Math.max(1,ride.top):heat===2?Math.abs(f.g-1)/4:Math.abs(f.l)/2.5
 return ['#217ad0','#00adad','#f6c23c','#ff8830','#df234e'][Math.min(4,Math.floor(v*5))]
}
function setView(n){
 if(n===4&&view!==4){ride.cinemaAngle=angle;ride.cinemaPitch=pitch}
 if(view===4&&n!==4){angle=ride.cinemaAngle;pitch=ride.cinemaPitch}
 stopCamera();view=n;seat=n===1||n===2||n===3
 $('#camera').hidden=seat||n===4
 $('#rideBtn').textContent=cameras[n]
 if(!seat)fit()
 showFrame()
}
function chart(){
 let data=ride.frames,k=['v','v','g','l'][heat],mul=heat<=1?3.6:1
 let lo=0,hi=1
 for(let f of data){lo=Math.min(lo,f[k]*mul);hi=Math.max(hi,f[k]*mul)}
 let path='',step=Math.max(1,Math.floor(data.length/400))
 for(let i=0;i<data.length;i+=step){let f=data[i];path+=(i?'L':'M')+(300*f.t/ride.seconds).toFixed(1)+','+(60-55*(f[k]*mul-lo)/(hi-lo)).toFixed(1)}
 $('#plot').innerHTML='<svg viewBox="0 0 300 65" preserveAspectRatio="none"><path d="'+path+'" fill="none" stroke="#66e1cf" stroke-width="2"/><line id=cursor y1="0" y2="65" stroke="#ff9565" stroke-width="2"/></svg>'
}
function plotSeek(e){let r=$('#plot').getBoundingClientRect();scrubTo(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*ride.seconds)}
function setMetric(n){heat=n;chart();$('#mapMetric').textContent=mapNames[n]+' ▾';$('#legend').textContent=['','0 → '+Math.round(ride.top*3.6)+' km/h','1 G → ±4 G from rest','0 → 2.5 G'][heat];showFrame()}
function toggleAnalysis(){
 analysisOpen=!analysisOpen
 $('#report').hidden=!analysisOpen
 if(analysisOpen){
 paused=true;setView(0);let r=ride.stats
 $('#scores').innerHTML=r.ratings.map((x,i)=>'<span>'+['Excitement','Intensity','Nausea'][i]+'<b>'+x.toFixed(1)+'</b></span>').join('')
 $('#peakJump').textContent='Peak '+Math.round(ride.top*3.6)+' km/h'
 $('#forceJump').textContent='Peak '+r.high.toFixed(1)+' G'
 $('#numbers').textContent=r.low.toFixed(1)+' to '+r.high.toFixed(1)+' G · '+r.air.toFixed(1)+'s air · '+r.side.toFixed(1)+' G side'
 $('#risk').textContent='Blackout risk '+r.risk.toLowerCase()+' · Game estimate'
 setMetric(1)
 }else{heat=0;fit();showFrame()}
}
