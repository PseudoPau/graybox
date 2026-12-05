import test from 'node:test';
import assert from 'node:assert/strict';
import {STUDIES} from '../public/final/config.js';
import {suprematistRecords,suprematistPose} from '../public/final/suprematist-model.js';
const scenes=STUDIES.world.scenes.filter(c=>c.suprematist);
function clearance(r,p){
  const c=Math.cos(p.rotation),s=Math.sin(p.rotation),x=Math.abs(c*p.x+s*p.y),y=Math.abs(-s*p.x+c*p.y);
  return Math.hypot(Math.max(0,x-r.width/2),Math.max(0,y-r.height/2));
}
test('authored families reproduce independently of build order, with bounded variation',()=>{
  assert.equal(scenes.length,9);
  const first=scenes.map(c=>suprematistRecords(c.suprematist,c.seed));
  for(const c of [...scenes].reverse())assert.deepEqual(suprematistRecords(c.suprematist,c.seed),first[scenes.indexOf(c)]);
  for(const [i,c] of scenes.entries()){
    assert(first[i].length>=4&&first[i].length<=18);
    assert(first[i].some(r=>r.major&&r.tone==='ink'));
    assert.notDeepEqual(first[i],suprematistRecords(c.suprematist,c.seed+1));
    for(const r of first[i])assert(Math.abs(r.x)<3&&Math.abs(r.y)<3&&r.width<=3.25&&r.height<=3.25);
  }
  assert(new Set(scenes.map(c=>c.suprematist.family)).size===3);
  assert(first[0].length<first[3].length,'macro boundary is sparser than the construction');
});
test('central travel witness stays clear throughout reversible unfolding',()=>{
  for(const c of scenes)for(const r of suprematistRecords(c.suprematist,c.seed)){
    const start=suprematistPose(r,-.4);
    for(let relative=-1.5;relative<=1.6;relative+=.01){
      const a=suprematistPose(r,relative),b=suprematistPose(r,relative+.00001);
      assert(clearance(r,a)>.34,`navigation void covered at ${c.exponent}`);
      for(const key of Object.keys(a)){assert(Number.isFinite(a[key]));assert(Math.abs(a[key]-b[key])<.0001);}
    }
    assert.deepEqual(suprematistPose(r,-.4),start);
  }
});
