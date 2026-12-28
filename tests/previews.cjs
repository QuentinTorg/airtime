// Rebuild the menu art from the same editable pieces as the examples.
const fs=require('node:fs'),vm=require('node:vm'),{createCanvas}=require('@napi-rs/canvas')
const dir=__dirname+'/../dist/'
const ctx=vm.createContext({atob,btoa,Math})
for(const file of ['geometry','builder','physics','stunts','elements','designs'])vm.runInContext(fs.readFileSync(dir+file+'.js','utf8'),ctx)
const palettes={
 switchfire:[2.63,.48,'#6ac5ee','#fff1ba','#83b8a7','#509a89','#a9d986','#e74918','#ffab50'],
 afterburn:[-.31,.48,'#f7836a','#ffefaf','#ca7f83','#936487','#dab389','#6b2b78','#ffbea1'],
 pine:[.3,.46,'#6cd5bd','#fffbca','#70bcb2','#369c8d','#bfdf84','#da3c19','#ff9d4b'],
 tabletop:[.44,.54,'#f4bb5a','#fff4b1','#eead61','#e39754','#ffcd82','#1955ae','#79eaff'],
 tower:[-.37,.37,'#9399e8','#ffe7d5','#9489ce','#636eb0','#e8bc93','#164698','#5be3fc']
}
for(const [key,[yaw,pitch,sky,light,far,near,floor,rail,shine]] of Object.entries(palettes)){
 const path=vm.runInContext('route(examples.'+key+'().t)',ctx)
 const W=516,H=240,canvas=createCanvas(W,H),c=canvas.getContext('2d')
 let grad=c.createLinearGradient(0,0,0,160)
 grad.addColorStop(0,sky);grad.addColorStop(1,light);c.fillStyle=grad;c.fillRect(0,0,W,H)
 function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 function draw(ps,col,w=0){
  c.beginPath();for(let p of ps)c.lineTo(...p)
  if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
 }
 dot(key==='afterburn'?403:82,59,35,'#fff6c8')
 for(let j=0;j<2;j++){
  const ridge=[[0,220]]
  for(let x=0;x<W+48;x+=46)ridge.push([x,110+34*j+Math.sin(x*1.37+j*2)*16+Math.sin(x*.04)*11])
  draw([...ridge,[W,220]],j?near:far)
 }
 draw([[0,165],[W,144],[W,H],[0,H]],floor)
 for(let j=0;j<27;j++){
  let x=j*22+Math.cos(j)*7,y=169+Math.sin(j)*9-x*.04,h=15+9*Math.cos(13*j)
  draw([[x-h*.34,y],[x,y-h],[x+h*.34,y]],near)
 }
 const project=([x,y,z])=>[x*Math.cos(yaw)-y*Math.sin(yaw),Math.sin(pitch)*(x*Math.sin(yaw)+y*Math.cos(yaw))-z*Math.cos(pitch)]
 const ps=path.map(project),base=path.map(([x,y])=>project([x,y,0]))
 const range=i=>{const ns=ps.concat(base).map(p=>p[i]);return [Math.min(...ns),Math.max(...ns)]}
 let [x0,x1]=range(0),[y0,y1]=range(1)
 const scale=Math.min((W-58)/(x1-x0),(H-38)/(y1-y0))
 const map=([x,y])=>[W/2+(x-(x0+x1)/2)*scale,H*.51+(y-(y0+y1)/2)*scale]
 let top=ps.map(map),ground=base.map(map)
 const big=path.length>500
 c.lineJoin='round';c.lineCap='round'
 draw(ground,'#1a313b30',big?6:11)
 let prev=-100
 for(let i=0;i<top.length;i+=4){
  if(path[i][10]==='air'||Math.abs(top[i][0]-prev)<(big?12:19)||path[i][7]!=null)continue
  draw([top[i],ground[i]],'#2a4964aa',big?2.4:4)
  prev=top[i][0]
 }
 const parts=[[]]
 for(let i=0;i<top.length;i++){
  if(path[i][10]==='air'){if(parts.at(-1).length)parts.push([])}
  else parts.at(-1).push(top[i])
 }
 for(let part of parts){
  const w=big?6:10
  draw(part,'#44243355',w+2);draw(part,rail,w)
  draw(part.map(([x,y])=>[x,y-w*.27]),shine,w*.26)
 }
 fs.writeFileSync(dir+key+'.png',canvas.toBuffer('image/png'))
}
