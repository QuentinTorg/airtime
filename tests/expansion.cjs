const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
let ctx=vm.createContext({console,assert,Math,atob,btoa})
for(let f of ['geometry','builder','physics','elements','designs','scene','rods','renderer'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'),ctx)
vm.runInContext(`
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)
let cars=1,points,tip,turn=0,grade=0,track=[],guide=false,past=[],future=[]
function ui(){} function layout(){} function fit(){} function focusTip(){} function stop(){} function say(){}
const localStorage={setItem(){},getItem(){return null}},$=()=>({value:'Twister',close(){}})
refresh()
for(let side of [-1,1]){
 for(let g of [-3,-2,-1,0,1,2,3]){
  let start=[0,0,16,0,g,0,'']
  let screw=specialArc(start,2,side)
  let a=start
  for(let b of screw){
   for(let j=0;j<3;j++)assert.ok(V.dot(basis(a)[j],basis(b)[j])>.94,'twist discontinuity '+g)
   a=b
  }
  near(a[2],16+(Math.abs(g)===3?2:3)*g)
  near(a[4],g)
  for(const yaw of [0,Math.PI/4]){
   let prev=[0,0,16,yaw,g,0,'',gradeAngle(g,stride(yaw))]
   const hill=specialArc(prev,9,side)
   for(const pt of hill){
    for(let j=0;j<3;j++)assert.ok(V.dot(basis(prev)[j],basis(pt)[j])>.98)
    prev=pt
   }
   near(prev[2],16+(Math.abs(g)===3?Math.sign(g)*7:3.5*g))
   near(prev[4],g);near(prev[5],0);near(prev[7],gradeAngle(g,stride(yaw)))
  }
 }
 for(let id of [7,8,12,13]){
  let a=[0,0,8,0,0,0,''],arc=specialArc(a,id,side)
  for(let b of arc){
   for(let j=0;j<3;j++)assert.ok(V.dot(basis(a)[j],basis(b)[j])>.98)
   a=b
  }
  near(a[2],id===12||id===7?12:4);near(Math.cos(a[3]),-1)
 }
 let p=[0,0,14,0,-1,0,'']
 near(extend(p,4*side,-1).at(-1)[2],11.5)
 p[4]=-2;near(extend(p,4*side,-1).at(-1)[2],10.75);near(extend(p,4*side,-2).at(-1)[2],8)
 reset(true);add(3*side,0);add(-3*side,0)
 near(tip[0],-1);near(tip[1],-3+2*side);near(tip[3],0)
}
reset(true);drive='lift';add(0,3);add();add();assert.ok(!valid(4,3))
previewElement(2);acceptPlan();near(tip[4],3);drive='lift';add(0,0);add();drive=''
add(0,-3);previewElement(2,-1);acceptPlan();add(0,0)
assert.ok(route(unpack(pack()).t,false,true))
assert.equal(JSON.stringify(unpack(pack()).t),JSON.stringify(track))
let run=simulate(points,false,1);assert.equal(run.status,'end')
assert.ok(run.frames.every(f=>Number.isFinite(f.g+f.l)))
reset(true);add(3,0);finish();assert.ok(plan);acceptPlan();assert.ok(match(tip))
let path=[[0,0,10,0,-1,.52,'']]
for(let i=0;i<5;i++)path.push(...extend(path.at(-1),4,-1,.52))
let clear=supportClearance(path),n=0
assert.equal(clear([0,0,0],[0,0,11],.04),false)
assert.equal(steelPost(path,path[0]),false)
toyRig(path,(a,b,r)=>{n++;assert.ok(clear(a,b,r))},p=>assert.ok(clear(p,p,.125)))
assert.ok(n>100)
console.log('Vertical, inclined screws, half loops, diagonal finish, links and descending supports passed',n)
`,ctx)
