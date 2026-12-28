const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const context={};vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/geometry.js'),'utf8'),context)
const {extend,obstruction}=context, close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`)
let t=[0,0,3,0,1,0,''], p=extend(t,1,-1,.3,'chain')
assert.equal(p.length,48);close(p.at(-1)[0],3);close(p.at(-1)[1],3);close(p.at(-1)[2],3);close(p.at(-1)[4],-1);close(p.at(-1)[5],.3);assert.equal(p.at(-1)[6],'chain')
assert.equal(extend(t,0,0).length,8);assert.equal(extend(t,2,0).length,16)
assert.match(obstruction([[0,0,.25,0,-2,0,'']],extend([0,0,.25,0,-2,0,''],0,-2)),/low/i)
let existing=[[0,0,1,0,0,0,''],[1,0,1,0,0,0,''],[2,0,1,0,0,0,'']]
let crossing=[[1,-1,1,Math.PI/2,0,0,''],[1,-.5,1,Math.PI/2,0,0,''],[1,0,1,Math.PI/2,0,0,'']]
assert.equal(obstruction(existing.concat([crossing[0]]),crossing.slice(1)),'')
for(const blocked of [[1,0,1,0,0,0,'station'],[1,0,1,0,0,.5,''],[1,0,1,Math.PI/2,0,0,'']])
 assert.match(obstruction([...Array(9).fill([-10,0,1,0,0,0,""]),blocked,existing[2],crossing[0]],crossing.slice(1)),/close/i)
let high=[[1,-1,2,Math.PI/2,0,0,''],[1,0,2,Math.PI/2,0,0,'']]
assert.equal(obstruction(existing.concat([high[0]]),high.slice(1)),'')
let s=[];for(let i=0;i<=112;i++){let x=i/8-8,z=x<-5?1:x<0?1+5*(1-Math.cos((x+5)*Math.PI/5))/2:x<4?1+5*(1+Math.cos(x*Math.PI/4))/2:1;s.push([x,-3,z,0,0])}
for(let i=1;i<=72;i++){let a=i*Math.PI/72;s.push([6+3*Math.sin(a),-3*Math.cos(a),1+1.25*Math.sin(a)**2,a,0])}
for(let i=1;i<=32;i++)s.push([6-i/8,3,1,Math.PI,0])
for(const d of [...Array(10).fill(0),1,1]){let next=extend(s.at(-1),d,0);assert.equal(obstruction(s,next),'');s.push(...next)}
close(s.at(-1)[0],s[0][0]);close(s.at(-1)[1],s[0][1]);console.log('geometry tests passed')
// A constant diagonal grade must have constant rise and pitch across grid joins.
for(const g of [-2,-1,1,2]){
 let tip=[0,0,12,Math.PI/4,g,0,'']
 for(let i=0;i<4;i++){
  for(const q of extend(tip,0,g)){
   close(q[2]-tip[2],g/16)
   close(q[7]??Math.atan(q[4]/2),Math.atan(g/(2*Math.SQRT2)))
   tip=q
  }
 }
}
