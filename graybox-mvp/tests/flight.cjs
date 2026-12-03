const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('Default spatial passage approaches, passes and recedes from existing objects without crossing solid base cubes',async()=>{
 const {makeFlight}=await import('../public/genesis-world/flight.js'),flight=makeFlight({position:[8,5,11],target:[0,0,0]}),fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'../public/genesis-world/field.json')));let minimum=Infinity,passed=false;
 for(let i=0;i<1500;i++){const {position:p,target}=flight.step(.016,1);assert([...p,...target].every(Number.isFinite));assert(Math.hypot(...target.map((v,k)=>v-p[k]))>2);
  minimum=Math.min(minimum,Math.hypot(...p.map((v,k)=>v-fixture.cells[24].position[k])));if(p[2]<-30)passed=true;
  for(const c of fixture.cells)assert(Math.hypot(...p.map((v,k)=>v-c.position[k]))>.55*.85*Math.max(...c.shape),'Camera must stay outside conservative fragment bounds');
 }assert(minimum<5);assert(passed);
});
test('Spatial travel starts at the actual viewpoint, brakes and reverses along the same path',async()=>{
 const {makeFlight}=await import('../public/genesis-world/flight.js'),pose={position:[8,5,11],target:[0,0,0]},f=makeFlight(pose);assert.deepEqual(f.step(0,1).position,pose.position);
 for(let i=0;i<200;i++)f.step(.016,1);const d=f.stats().distance;for(let i=0;i<100;i++)f.step(.016,0);assert.equal(f.stats().speed,0);assert(f.stats().distance>d);
 const stopped=f.stats().distance;for(let i=0;i<100;i++)f.step(.016,-1);assert(f.stats().distance<stopped);assert(f.stats().speed<0);
});
