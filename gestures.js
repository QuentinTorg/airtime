let gesture=null,snapViews=true,tapStart=null
function beginGesture(){
 let [a,b]=pointers.values(),x=(a.clientX+b.clientX)/2,y=(a.clientY+b.clientY)/2
 let u=(x-X)/S,v=((y-Y)/S+tip[2]*Math.cos(pitch))/Math.sin(pitch)
 gesture={x,y,d:Math.max(1,dist()),a:Math.atan2(a.clientY-b.clientY,a.clientX-b.clientX),angle,pitch,S,
 anchor:[u*Math.cos(angle)+v*Math.sin(angle),v*Math.cos(angle)-u*Math.sin(angle),tip[2]]}
}
function moveGesture(){
 let [a,b]=pointers.values(),g=gesture,x=(a.clientX+b.clientX)/2,y=(a.clientY+b.clientY)/2
 let theta=Math.atan2(a.clientY-b.clientY,a.clientX-b.clientX)-g.a
 theta=Math.atan2(Math.sin(theta),Math.cos(theta))
 let scale=Math.log(Math.max(.01,dist()/g.d)),dy=y-g.y
 let weights=[Math.abs(theta)/.1,Math.abs(scale)/.085,Math.abs(dy)/17]
 if(g.lock==null){if(Math.max(...weights)<1)return;g.lock=weights.indexOf(Math.max(...weights))}
 let damp=(n,i,t)=>g.lock===i?n:Math.sign(n)*Math.max(0,Math.abs(n)-t)
 angle=g.angle+damp(theta,0,.24)
 if(snapViews){let target=.49+Math.round((angle-.49)/(Math.PI/2))*Math.PI/2;if(Math.abs(target-angle)<.05)angle=target}
 S=Math.max(3,Math.min(160,g.S*Math.exp(damp(scale,1,.22))))
 pitch=Math.min(Math.PI/2,Math.max(.2,g.pitch+damp(dy,2,60)*.005))
 let p=proj(g.anchor);X=g.x-p[0]*S;Y=g.y-p[1]*S;draw()
}
