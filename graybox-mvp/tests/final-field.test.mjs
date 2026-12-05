import test from 'node:test';
import assert from 'node:assert/strict';
import {STUDIES} from '../public/final/config.js';
import {fieldFor} from '../public/final/field-config.js';
import {fieldDetails,fieldBodyPose,squarePresence,fieldSquareParts} from '../public/final/field-model.js';
const scenes=STUDIES.field.scenes;
test('both review scenes have a central square with different authored proportions',()=>{
  assert.equal(scenes.length,2);
  assert.notEqual(scenes[0].field.square.side,scenes[1].field.square.side);
  for(const c of scenes){
    assert(c.field);
    if(!c.square)assert(c.field.square.side>0&&/^#[0-9a-f]{6}$/i.test(c.field.square.color));
    assert.deepEqual(fieldFor(c),fieldFor({...c,seed:c.seed+120}),'seed cannot choose a base layout');
  }
  for(let exponent=-1;exponent<=.55;exponent+=.002){
    assert(scenes.some(c=>{
      const relative=c.exponent-exponent,scale=10**relative;
      return relative>=-2.7&&relative<=.6&&squarePresence(relative)>.8&&c.field.square.side*scale>.06;
    }),`missing central square at ${exponent}`);
  }
});
test('PCG enriches existing hosts without altering authored form, layout or colour',()=>{
  for(const c of scenes){
    const original=structuredClone(c.field),a=fieldDetails(c.field,c.seed),b=fieldDetails(c.field,c.seed+1);
    assert.deepEqual(a,fieldDetails(c.field,c.seed));assert.deepEqual(c.field,original);
    assert(a.length<=20);
    if(a.length)assert.notDeepEqual(a,b);
    for(const d of a){const host=c.field.bodies[d.host];assert(host);assert(Math.abs(d.position[0])+d.size[0]/2<=host.size[0]/2);assert(Math.abs(d.position[1])+d.size[1]/2<=host.size[1]/2);assert(d.position[2]>host.size[2]/2);}
  }
});
test('static and differently paced relationships stay bounded and reconstruct',()=>{
  const bodies=scenes.flatMap(c=>c.field.bodies);assert(bodies.some(b=>b.rate>1));assert(bodies.some(b=>b.rate<1));
  for(const b of bodies){
    const start=fieldBodyPose(b,0);
    for(let relative=-2;relative<=2;relative+=.01){
      const p=fieldBodyPose(b,relative),next=fieldBodyPose(b,relative+.00001);
      for(let i=0;i<3;i++){
        assert(Math.abs(p.position[i]-b.position[i])<=Math.abs(b.offset[i])+1e-12);
        assert(Math.abs(p.position[i]-next.position[i])<.0001);
        if(b.relation==='still')assert.equal(p.position[i],b.position[i]);
      }
    }
    assert.deepEqual(fieldBodyPose(b,0),start);
  }
});
test('the square opens as physical edge pieces without a translucent back sheet',()=>{
  const closed=fieldSquareParts(0);assert.equal(closed.reduce((s,p)=>s+p.w*p.h,0),1);
  for(let r=0;r<=.6;r+=.001){
    const parts=fieldSquareParts(r),next=fieldSquareParts(r+.00001);
    for(const [i,p] of parts.entries()){
      assert(Math.abs(p.x)+p.w/2<=.5+1e-12);assert(Math.abs(p.y)+p.h/2<=.5+1e-12);
      for(const k of ['x','y','w','h'])assert(Math.abs(p[k]-next[i][k])<.0001);
    }
  }
  assert(fieldSquareParts(.3).reduce((s,p)=>s+p.w*p.h,0)<1);
  assert(fieldSquareParts(.6).every(p=>p.w*p.h===0));assert.deepEqual(fieldSquareParts(0),closed);
});
