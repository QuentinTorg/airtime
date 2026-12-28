const assert = require('node:assert/strict');
const {simulate} = require('../dist/physics.js');
const p=(x,y,z,drive='',bank=0)=>[x,y,z,0,0,bank,drive];
const flat=simulate([p(0,0,0),p(25,0,0)],false);
assert.equal(flat.status,'end'); assert.equal(flat.length,100);
assert.ok(Math.abs(flat.frames[0].g-1)<1e-9); assert.ok(flat.frames.at(-1).v<6);
assert.ok(flat.frames.every(f=>Number.isFinite(f.g)&&Number.isFinite(f.l)));
const hill=simulate([p(0,0,0),p(10,0,20)],false);
assert.equal(hill.status,'stall'); assert.ok(hill.frames.at(-1).s<hill.length);
const lift=simulate([p(0,0,0,'lift'),p(10,0,20,'lift')],false);
assert.equal(lift.status,'end');
const launch=simulate([p(0,0,0,'launch'),p(100,0,0,'launch')],false);
assert.ok(Math.max(...launch.frames.map(f=>f.v))>23.9);
const brake=simulate([p(0,0,0,'launch'),p(80,0,0,'brake'),p(160,0,0,'brake')],false);
assert.ok(brake.frames.at(-1).v<=6.01);
const circuit=simulate([p(0,0,0,'station'),p(10,0,0,'station'),p(10,10,0,'station'),p(0,10,0,'station')],true);
assert.equal(circuit.status,'complete'); assert.equal(circuit.length,160);
assert.equal(simulate([],false).status,'end');
console.log('physics regression checks passed');
// Vertical, single car. Gravity minus drag, not a brake-enforced speed ceiling.
const drop=(type='',count=1)=>simulate([p(0,0,10),p(0,0,0,type)],false,count)
const coast=drop(),trim=drop('brake')
assert.ok(coast.frames[0].accel>9.5&&coast.frames[0].accel<9.81)
assert.ok(coast.frames.every(f=>Math.abs(f.g)<.001))
assert.ok(trim.frames[1].accel>4&&trim.frames[1].accel<5)
assert.ok(coast.seconds<trim.seconds&&trim.frames.at(-1).v>15)
assert.ok(drop('',4).frames[0].accel<3)
assert.ok(drop('launch').frames.at(-1).v>24)
const energy=coast.frames.at(-1).v**2-36
assert.ok(energy>2*9.81*40*.89&&energy<2*9.81*40)
const dense=simulate(Array.from({length:1001},(_,i)=>p(0,0,10-i*.01)),false)
assert.ok(Math.abs(dense.seconds-coast.seconds)<1e-6)
console.log('Gravity, vertical braking, train length and energy checks passed')
