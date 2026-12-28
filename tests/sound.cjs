const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm')
let ctx={Math,console}
vm.createContext(ctx)
vm.runInContext(fs.readFileSync(__dirname+'/../dist/sound.js','utf8'),ctx)
let spectra=[]
for(let toy of [false,true]){
 let render=ctx.wheelSynth(toy),out=new Float32Array(96000)
 let frames=Array.from({length:241},(_,i)=>({v:5+15*i/240,g:1,l:0,drive:['lift','launch','','brake'][i/60|0]}))
 for(let i=0;i<4;i++)render(out.subarray(i*24000,(i+1)*24000),frames,i)
 let rms=0,edge=0,peak=0
 for(let i=1;i<out.length;i++){rms+=out[i]**2;edge+=(out[i]-out[i-1])**2;peak=Math.max(peak,Math.abs(out[i]))}
 assert(peak<.7&&rms/out.length>.0005)
 spectra.push(edge/rms)
 if(process.env.SAMPLE)fs.writeFileSync(process.env.SAMPLE+(toy?'toy':'steel')+'.raw',Buffer.from(out.buffer))
 console.log(toy?'toy':'steel','rms',Math.sqrt(rms/out.length).toFixed(3),'peak',peak.toFixed(3))
}
assert(spectra[1]>spectra[0]*1.4)
