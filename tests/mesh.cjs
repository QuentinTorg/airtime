const fs=require('fs'),vm=require('vm'),assert=require('assert')
let uploads=[]
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,isContextLost:()=>false,
bufferData(_,data){assert(data.every(Number.isFinite));uploads.push(data.length/6)}},{get:(o,k)=>o[k]||(()=>{})})
const ctx={document:{createElement:()=>({getContext:()=>gl})},console,cv:{},c:{drawImage(){}},W:800,H:600,S:130,X:0,Y:0,angle:.5,pitch:.4,selected:-1,heat:0,cars:0,night:()=>false,colorAt:()=>null}
vm.createContext(ctx)
for(let file of ['geometry','builder','elements','designs','scene','rods','renderer'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+file+'.js','utf8'),ctx)
vm.runInContext(`
let points=route(towerDemo(),false,true),dark=false
toy=true
let render=makeRenderer()
render(false,0)
for(let id=1;id<=11;id++){
 points=specialArc([0,0,8,0,0,0,''],id)
 for(let p of points){
  let [f,r,u]=basis(p)
  if(Math.abs(V.dot(r,f))+Math.abs(V.dot(u,f))+Math.abs(V.dot(r,u))>1e-6)throw Error('misaligned')
 }
 render(false,0)
}
`,ctx)
assert.equal(uploads.length,24)
assert(uploads.every((n,i)=>i%2||n>0&&n%3===0))
console.log('Tower and 11 special meshes passed',uploads[0])
let placed=0
gl.getExtension=()=>({vertexAttribDivisorANGLE(){},drawArraysInstancedANGLE(mode,start,count,n){assert(Number.isInteger(n));placed+=n}})
vm.runInContext('points=route(towerDemo(),false,true);let gpuTest=makeRenderer();gpuTest(false,0)',ctx)
assert(placed>200)
let n=placed
vm.runInContext('gpuTest(false,0)',ctx)
assert.equal(placed,2*n)
vm.runInContext('toy=false;gpuTest(false,0)',ctx)
assert.equal(placed,2*n)
console.log(n,'reused connectors, verified redraw and kit change')
// A long coaster must retain its lift crowns and jaws near the camera.
vm.runInContext(`
let long=route([...towerDemo(),...towerDemo(),...towerDemo(),...towerDemo()])
let crowns=0
toyRig(long,()=>{},(p,c,fan)=>{if(!fan&&p[2]>6)crowns++})
if(long.length<1400||crowns<4)throw Error('missing lift sockets')
toy=true;points=long
function cameraFrame(){return {eye:[-8,-3,1.37],f:[1,0,0],r:[0,1,0],u:[0,0,1]}}
function cameraTest(){gpuTest(true,0)}
let view=1
cameraTest()
`,ctx)
assert.ok(placed>2*n)
console.log('Long-course connector and perspective culling checks passed')

vm.runInContext(`
points=route(starter())
useType('wood');gpuTest(false,0)
useType('single');gpuTest(false,0)
`,ctx)
assert.ok(uploads.at(-4)>uploads.at(-2)&&uploads.at(-2)>0)
console.log('Wooden and single rail meshes passed')

// The ride mesh includes the trees, with the shoreline below the seat.
vm.runInContext(fs.readFileSync(__dirname+'/../dist/stunts.js','utf8'),ctx)
vm.runInContext(`
useType('steel')
points=route([[1,0,0,'',16]])
let lake=points.find((p,i)=>lakeCenter(points,i))
if(!lake||lakeHeight<=0||lakeHeight+.008>=.37)throw Error('waterline')
if(clearTrees(points).some(t=>Math.hypot(t[0]-lake[0],t[1]-lake[1])<4.1))throw Error('tree in lake')
gpuTest(false,0)
gpuTest(true,0)
`,ctx)
assert.ok(uploads.at(-3)>uploads.at(-6))
assert.ok(uploads.at(-1)>0)
console.log('Lake, perspective forest and waterline passed')
vm.runInContext(`
useType('hanging')
points=route(starter())
cars=4
function pointFrame(){return [[0,0,1],[1,0,0],[0,1,0],[0,0,1]]}
tip=points.at(-1)
gpuTest(false,10)
`,ctx)
assert.ok(uploads.at(-1)>0)
console.log('Overhead rails and hanging car meshes passed')
vm.runInContext(`
cars=0
for(const name of ['steel','hanging','wood','toy','single']){
 useType(name)
 points=route([[3,0,0,'',17,0]])
 const lane=extraRails(points)[0]
 if(!steelPost(lane,lane[16]))throw Error('unsupported switch')
 gpuTest(false,0)
 gpuTest(true,0)
}
`,ctx)
console.log('Both switch meshes for all train types passed')
