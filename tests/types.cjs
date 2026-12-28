const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const ctx=vm.createContext({console,atob,btoa,Math,assert})
for(let f of ['geometry','builder','physics','elements','designs','scene','rods','renderer','analysis','stunts'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'),ctx)
vm.runInContext(`
let track=[],points,tip,past=[],future=[],turn=0,grade=0,guide=false
const controls={},$=s=>controls[s]??={value:'Kit',close(){}}
const localStorage={setItem(k,v){this[k]=v},getItem(k){return this[k]}}
function ui(){}function layout(){}function fit(){}function focusTip(){}function stop(){}function say(){}
let peaks=[]
for(let name of ['steel','wood','single','toy']){
 useType(name);reset(true);drive='launch'
 for(let i=0;i<10;i++)add(0,0)
 let item=unpack(pack())
 assert.equal(item.kit,name)
 saveTrack();useType('steel');initDesign();assert.equal(kit(),name)
 peaks.push(simulate(points,false,cars,toy,profile()).frames.at(-1).v)
 view=2
 let camera=cameraFrame(18)
 let [p,f,r,u]=pointFrame(18-2*profile().spacing)
 let delta=V.diff(V.add(p,u,name==='single'?.54:.49),camera.eye)
 assert.ok(V.dot(delta,camera.u)/V.dot(delta,camera.f)<-.28)
 assert.ok(camera.f[0]>.97)
 assert.ok(cameraFrame(0).eye[0]<-8)
 view=1;assert.equal(cameraFrame(18).eye[2],1.37)
}
assert.ok(peaks[1]<peaks[0]&&peaks[2]>peaks[0])
let count=0
timberRig(route(starter()),(a,b,w)=>{assert.ok([...a,...b,w].every(Number.isFinite));count++})
assert.ok(count>100)
useType('hanging')
assert.equal(unpack(pack()).kit,'hanging')
saveTrack();useType('steel');initDesign();assert.equal(kit(),'hanging')
view=2
assert.ok(cameraFrame(18).eye[2]<1.5)
view=1
assert.ok(cameraFrame(18).eye[2]<1.5)
let overpass=[]
for(let j=-32;j<=32;j++)overpass.push([0,j/8,1,Math.PI/2,0,0,''])
for(let j=-32;j<=32;j++)overpass.push([j/8,6,2,0,0,0,''])
for(let j=-32;j<=32;j++)overpass.push([j/8,0,6,0,0,0,''])
const validate=supportClearance(overpass)
let lintels=0,upper=0
timberRig(overpass,(a,b,w,c)=>{
 assert.ok(validate(a,b,w,null,.94))
 if(w===.07&&a[0]*b[0]<0&&a[2]>1.94&&a[2]<2.3)lintels++
 if(w===.045&&Math.abs(a[0])<.5&&a[2]>1.94&&b[2]>5)upper++
})
assert.ok(lintels&&upper,'framed tunnel and upper post')
let posts=0
hangingRig(overpass,(a,b,r)=>{assert.ok(validate(a,b,r,null,.71));posts++})
assert.ok(posts>10)
console.log('Framed portals and hanging clearance passed',lintels,upper,posts)
useType('steel')
track=unpack('2.02.CQC7AQDAAYf8AQAlAe5KCQEGAhyCAgAlARyCAgAlAe5IAgC7AgDAAQDF.Stunts').t
cars=2;refresh();useType('single')
assert.equal(simulate(points,false,cars,toy,profile()).status,'miss')
selected=10;setupGap(selected)
assert.equal(gapSpeed,280)
$('#newPower').value=''
changePiece('apply')
assert.equal(track[10][6],280)
assert.equal(simulate(points,false,cars,toy,profile()).status,'end')
console.log('Train profiles, back-seat clearance, links, autosave, timber supports and jump recovery passed',peaks)
`,ctx)
