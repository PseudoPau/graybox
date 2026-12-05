import test from 'node:test';
import assert from 'node:assert/strict';
import {STUDIES,settingsForStudy} from '../public/final/config.js';
import {laminaPoint,relationPoint,spatialPose} from '../public/final/spatial-model.js';
import {experienceAt,scoredLayer} from '../public/final/experience-score.js';
test('spatial review preserves 08 and pace variants change only the spatial navigation rate',()=>{
  assert.deepEqual(STUDIES.spatial.scenes.map(c=>c.exponent),STUDIES.rhythm.scenes.map(c=>c.exponent));
  assert(STUDIES.rhythm.scenes.every(c=>c.field&&!c.spatial));
  for(const duration of [12,20]){const s=settingsForStudy(STUDIES.spatial,String(duration));assert(Math.abs((s.max-s.min)/s.speed-duration)<1e-12);assert.equal(settingsForStudy(STUDIES.rhythm,String(duration)).speed,.42);}
  assert.equal(settingsForStudy(STUDIES.spatial,'invalid').speed,.42);
});
test('laminae enclose the axial eye, with continuous host positions and finite mathematical surfaces',()=>{
  const sheets=STUDIES.spatial.scenes[1].sheets;
  for(let z=-22;z<=11;z+=.1){
    const left=laminaPoint(sheets[0],0,z),right=laminaPoint(sheets[1],0,z);
    assert(left[0]<-.9&&right[0]>1.2);assert(Math.abs(left[0]-laminaPoint(sheets[0],0,z+.001)[0])<.001);
  }
  for(let u=-11;u<=11;u+=.1)for(let v=-15;v<=8;v+=.25){const p=relationPoint(u,v);assert(p.every(Number.isFinite));assert(Math.abs(p[1])<=1.45);}
  assert.deepEqual(relationPoint(0,0),[0,0,0]);assert(Math.abs(relationPoint(Math.PI/.55/2,0)[1]-1.45)<1e-12);
});
test('spatial deformation is reversible, bounded and covered throughout both score events',()=>{
  for(const reduced of [false,true])for(let e=.55;e>=-2.2;e-=.005){
    const score=experienceAt(e,reduced);
    assert(STUDIES.spatial.scenes.some(c=>scoredLayer(c.exponent,score).opacity>.55));
    for(const c of STUDIES.spatial.scenes){const p=spatialPose(c.spatial,{...score,...scoredLayer(c.exponent,score)});assert(p.squeeze>=.81&&p.squeeze<=1);assert(p.depth>.8&&p.depth<1.3);assert.deepEqual(p,spatialPose(c.spatial,{...experienceAt(e,reduced),...scoredLayer(c.exponent,experienceAt(e,reduced))}));}
  }
});
