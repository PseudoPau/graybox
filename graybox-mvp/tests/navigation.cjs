const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('Free movement keeps the chosen heading, brakes and reverses without a loop',async()=>{
 const {makeNavigation}=await import('../public/genesis-world/navigation.js'),n=makeNavigation();let pose={position:[8,5,11],target:[8,5,1]},start=structuredClone(pose);
 for(let i=0;i<900;i++)pose=n.step(pose,.016,1,4);
 assert.equal(pose.position[0],start.position[0]);assert.equal(pose.position[1],start.position[1]);assert(pose.position[2]<-60);
 for(let i=0;i<100;i++)pose=n.step(pose,.016,0,4);assert.equal(n.stats().speed,0);const stop=structuredClone(pose);
 for(let i=0;i<200;i++)pose=n.step(pose,.016,-1,4);assert(pose.position[2]>stop.position[2]);assert(pose.target.map((v,k)=>v-pose.position[k]).every((v,k)=>Math.abs(v-[0,0,-10][k])<1e-8));
});
test('Dolly and inverse dolly preserve orientation and anchor projection across orders of magnitude',async()=>{
 const {dollyPose}=await import('../public/genesis-world/navigation.js'),pose={position:[8,5,11],target:[0,0,0]},anchor={point:[1,1,1],radius:.001};let moved=dollyPose(pose,4,anchor);
 assert(Math.hypot(...moved.position.map((v,k)=>v-anchor.point[k]))<.3);moved=dollyPose(moved,-4,anchor);
 pose.position.forEach((v,k)=>assert(Math.abs(v-moved.position[k])<1e-8));pose.target.forEach((v,k)=>assert(Math.abs(v-moved.target[k])<1e-8));
});
test('Finite composition retains material identity and local provenance without creating a second simulated world',async()=>{
 const m=await import('../public/genesis-world/model.js'),s=await import('../public/genesis-world/scale.js'),f=JSON.parse(fs.readFileSync(path.join(__dirname,'../public/genesis-world/field.json'))),w=m.createWorld(f,20261203),before=JSON.stringify(w),root=s.frameAt(w,f,0),leaf=s.frameAt(w,f,0,[0,9]);
 assert.equal(root.source,leaf.source);assert(root.radius/leaf.radius>20);assert(Math.hypot(...leaf.center.map((v,k)=>v-root.center[k]))<root.radius);assert.throws(()=>s.frameAt(w,f,0,[0,0,0]));
 const view=s.composition(w,f,leaf.center.map((v,k)=>v+(k===2?leaf.radius*3:0)),0,[0,9]);assert.equal(view.depth,2);assert(view.parts.flat().every(f=>f.root===0&&f.source===root.source));assert.equal(JSON.stringify(w),before);
 m.act(w,f,0,'touch',[0,9]);assert.deepEqual(w.events.at(-1).path,[0,9]);assert.equal(w.events.at(-1).target,0);const note=m.inscribe(w,f,0,'留在材料局部',[0,9]);assert.deepEqual(note.path,[0,9]);assert.deepEqual(m.restoreWorld(JSON.parse(JSON.stringify(w)),f),w);
});
