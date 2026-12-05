import test from 'node:test';
import assert from 'node:assert/strict';
import {STUDIES} from '../public/final/config.js';
import {EXPERIENCE_SCORE,experienceAt,scoredLayer} from '../public/final/experience-score.js';
test('three reused fragments have unequal intervals and distinct spatial responsibilities',()=>{
  const c=STUDIES.rhythm;assert.equal(c.scenes.length,3);assert.deepEqual(c.scenes.map(c=>c.exponent),[0,-.85,-2.2]);
  assert(c.scenes[0].field.bodies.some(b=>b.size[0]>5));assert(c.scenes[1].field.bodies.filter(b=>b.size[2]>3).length>=3);
  assert(c.scenes[2].field.notation.length>=3);assert(c.scenes[1].fibers>c.scenes[2].fibers*3);
});
test('score is bounded, continuous, monotone in visual travel and exactly reversible',()=>{
  for(const reduced of [false,true]){
    let previous=experienceAt(.55,reduced),initial=structuredClone(previous);
    for(let e=.5499;e>=-2.2;e-=.0001){
      const next=experienceAt(e,reduced);assert(next.visualExponent<previous.visualExponent);
      assert(next.visualRate>.6&&next.visualRate<1.4);assert(next.parallax>=.45-1e-12&&next.parallax<=1);
      for(const k of Object.keys(EXPERIENCE_SCORE)){assert(Number.isFinite(next[k]));assert(Math.abs(next[k]-previous[k])<.01);}
      assert([0,-.85,-2.2].some(a=>scoredLayer(a,next).opacity>.55));previous=next;
    }
    assert.deepEqual(experienceAt(.55,reduced),initial);
    for(const e of [0,-.85,-2.2])assert.equal(experienceAt(e,reduced).visualExponent,e);
  }
});
test('two events separate pressure, illumination and representation peaks',()=>{
  const pinch=experienceAt(-.34),dim=experienceAt(-.5),release=experienceAt(-1.94),inscription=experienceAt(-2.2);
  assert(pinch.pressure>.99);assert(dim.light<pinch.light);assert(dim.pressure<pinch.pressure);
  assert(pinch.notation===0);assert(release.notation>.99);assert(inscription.skin<.2);assert(inscription.depth>1.4);
  assert(scoredLayer(-.85,experienceAt(-.85)).squarePhase===0);
  assert(scoredLayer(-.85,experienceAt(-1.8)).squarePhase>.5);
  for(const event of ['aperture','inscription']){
    const phases=new Set();for(let s=0;s<2.2;s+=.001){const e=experienceAt(-s);if(e.event===event)phases.add(e.phase);}
    assert.deepEqual([...phases],['approach','gather','cross','release','reorient']);
  }
  assert(Math.abs(experienceAt(-.3,true).visualRate-1)<Math.abs(experienceAt(-.3).visualRate-1));
});
