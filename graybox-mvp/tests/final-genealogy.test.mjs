import test from 'node:test';
import assert from 'node:assert/strict';
import {GENEALOGY_NODES,GENEALOGY_LAYERS,WORLD_GENEALOGY,GENEALOGY_RELATIONS,MATERIAL_GENE} from '../public/final/genealogy-config.js';
import {genealogyAt,genealogyLayer,genealogyResident,materialPoint,materialSamples,sectionPoint,carrierPoint,textFragmentOffset} from '../public/final/genealogy-model.js';
test('nineteen coordinates form seven worlds with one shared matter/representation root',()=>{
  assert.deepEqual(GENEALOGY_NODES.map(n=>n.exponent),Array.from({length:19},(_,i)=>9-i));
  assert.equal(new Set(GENEALOGY_NODES.map(n=>n.world)).size,7);assert.equal(WORLD_GENEALOGY.length,7);assert.equal(GENEALOGY_LAYERS.length,6);
  const representation=GENEALOGY_RELATIONS.find(r=>r.kind==='representation');assert.equal(representation.parent,representation.child);assert.equal(representation.ratio,1);
});
test('every scale is covered, resident work is bounded, visual travel is monotone and reversible',()=>{
  for(const reduced of [false,true]){let previous=genealogyAt(9,reduced);
    for(let e=8.999;e>=-9;e-=.001){const score=genealogyAt(e,reduced);assert(score.visualCoordinate<previous.visualCoordinate);assert(score.light>.4&&score.light<1.7);assert(score.sectioning>=0&&score.sectioning<=1);
      assert(GENEALOGY_LAYERS.some(c=>genealogyLayer(c,e,score).opacity>.8));assert(GENEALOGY_LAYERS.filter(c=>genealogyResident(c,e,.8)).length<=4);
      assert.deepEqual(score,genealogyAt(e,reduced));previous=score;
    }
  }
});
test('the four containing witnesses map to the exact same child positions at every scale',()=>{
  for(const r of GENEALOGY_RELATIONS.filter(r=>r.kind==='containment'))for(let e=r.parent;e>=r.child;e-=.05){
    const parent=GENEALOGY_LAYERS.find(c=>c.exponent===r.parent),child=GENEALOGY_LAYERS.find(c=>c.exponent===r.child),s=genealogyAt(e);
    const a=genealogyLayer(parent,e,s).scale*r.ratio,b=genealogyLayer(child,e,s).scale;assert(Math.abs(a-b)<1e-12);
  }
});
test('material points, extracted sections and generated centres inherit real geometric data',()=>{
  const samples=materialSamples();assert.deepEqual(samples,materialSamples());assert.equal(samples.length,336);
  for(const r of samples)assert.deepEqual(r.point,materialPoint(r.sheet,r.u,r.z));
  for(let sheet=0;sheet<4;sheet++)for(const z of MATERIAL_GENE.sections)for(const amount of [0,.2,.6,1]){
    assert.deepEqual(sectionPoint(sheet,1.2,z,z,amount),materialPoint(sheet,1.2,z));
    const near=sectionPoint(sheet,1.2,z,z+2,amount);assert(Math.abs(near[2]-z)<=2+1e-12);
  }
  assert.deepEqual(carrierPoint(0),[0,.48,0]);
});
test('spatial glyphs separate by their own indices and reconstruct without animation history',()=>{
  for(let i=0;i<30;i++){assert(textFragmentOffset(i,30,0).every(v=>v===0));const separated=textFragmentOffset(i,30,.8);assert(separated.every(Number.isFinite));assert.deepEqual(separated,textFragmentOffset(i,30,.8));}
  assert.notDeepEqual(textFragmentOffset(0,30,.8),textFragmentOffset(29,30,.8));
});
