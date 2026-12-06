import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advance,createNavigation,look,stop,layerTransform,fiberRecords,squareRecords,squarePose,observationPose,compositionWeights} from '../public/final/model.js';
import {SLICE,SCENES,STUDY,STUDIES} from '../public/final/config.js';

function drive(state,input,seconds,hz=60,reduced=false){for(let i=0;i<Math.round(seconds*hz);i++)advance(state,input,1/hz,reduced);return state;}
test('one axis, exact frame-rate-independent scale motion',()=>{
  const a=drive(createNavigation(),-1,3,30),b=drive(createNavigation(),-1,3,144);
  assert(Math.abs(a.exponent-b.exponent)<1e-10);assert(a.exponent< -1);
  assert.deepEqual([a.yaw,a.pitch],[0,0]);
});
test('release settles quickly; reversal crosses zero promptly',()=>{
  const state=drive(createNavigation(),-1,2),before=state.exponent;
  drive(state,0,.8);assert.equal(state.velocity,0);assert(before-state.exponent<SLICE.speed/SLICE.releaseRate+.001);
  drive(state,-1,.5);drive(state,1,.1);assert(state.velocity>0);
});
test('both slice boundaries stop and permit reverse travel',()=>{
  const state=drive(createNavigation(),-1,30);assert.equal(state.exponent,SLICE.min);assert.equal(state.velocity,0);
  drive(state,1,.5);assert(state.exponent>SLICE.min);drive(state,1,60);assert.equal(state.exponent,SLICE.max);assert.equal(state.velocity,0);
  drive(state,-1,.5);assert(state.exponent<SLICE.max);
});
test('square starts closed, opens continuously and reconstructs exactly',()=>{
  const records=squareRecords(11);assert.equal(records.length,12);assert.deepEqual(records,squareRecords(11));
  const closed=records.map(r=>squarePose(r,0));
  assert(Math.abs(Math.min(...closed.map(p=>p.x-p.width/2))+1.5)<1e-12);
  assert(Math.abs(Math.max(...closed.map(p=>p.x+p.width/2))-1.5)<1e-12);
  assert(Math.abs(closed.reduce((area,p)=>area+p.width*p.height,0)-9)<1e-12);
  assert(closed.every(p=>p.z===0&&p.rotation===0&&p.opening===0));
  const middle=squarePose(records[5],-.4),next=squarePose(records[5],-.40001);
  assert(middle.opening>0&&middle.opening<1);assert(Math.abs(next.x-middle.x)<.001);
  assert(Math.abs(squarePose(records[5],-.82).x)>Math.abs(middle.x));
  for(let e=0;e>=-3;e-=.01)records.map(r=>squarePose(r,e));
  assert.deepEqual(records.map(r=>squarePose(r,0)),closed);
});
test('limited observation returns to center without changing exponent',()=>{
  const state=createNavigation();for(let i=0;i<120;i++)look(state,9,-9,1/60);
  assert(state.yaw<=.065&&state.pitch>=-.045);assert.equal(state.exponent,0);
  for(let i=0;i<120;i++)look(state,0,0,1/60);assert(Math.abs(state.yaw)<1e-8);assert(Math.abs(state.pitch)<1e-8);
});
test('depth-separated square fronts register at entry and reconstruct after travel',()=>{
  const registration={cameraZ:8.4,depth:.95,thickness:.028,opening:.65,unfoldAt:.55};
  const records=squareRecords(11),poses=records.map(r=>squarePose(r,0,registration));
  assert(Math.max(...poses.map(p=>p.z))-Math.min(...poses.map(p=>p.z))>1.5);
  for(let i=0;i<records.length;i++){
    const r=records[i],p=poses[i],front=p.z+p.thickness/2;
    const factor=registration.cameraZ/(registration.cameraZ-front);
    for(const key of ['x','y','width','height'])assert(Math.abs(p[key]*factor-r[key])<1e-12);
    const outside=squarePose(r,.7,registration);assert.equal(outside.z+outside.thickness/2,0);
    for(const key of ['x','y','width','height'])assert.equal(outside[key],r[key]);
    const a=squarePose(r,-.35,registration),b=squarePose(r,-.350001,registration);
    assert(Math.abs(a.x-b.x)<.00001);assert(Math.abs(a.y-b.y)<.00001);
    for(let e=0;e>=-3;e-=.01)assert(Object.values(squarePose(r,e,registration)).every(Number.isFinite));
  }
  assert.deepEqual(records.map(r=>squarePose(r,0,registration)),poses);
});
test('observation parallax is bounded, recenters, and leaves navigation untouched',()=>{
  const state=createNavigation();state.exponent=-.8;state.velocity=-.3;state.yaw=4;state.pitch=-2;
  const before={...state},p=observationPose(state);assert.equal(p.x,.28);assert.equal(p.y,.18);assert.equal(p.z,8.4);assert.deepEqual(state,before);
  const reduced=observationPose(state,true);assert(Math.abs(reduced.x)<Math.abs(p.x));assert(Math.abs(reduced.y)<Math.abs(p.y));
  state.yaw=state.pitch=0;assert.deepEqual(observationPose(state),{x:0,y:-0,z:8.4});
  for(const e of [.7,0,-1,-3]){state.exponent=e;assert.deepEqual(observationPose(state),{x:0,y:-0,z:8.4});}
});
test('seeded content and scale-derived decomposition are exactly reversible',()=>{
  assert.deepEqual(fiberRecords(11),fiberRecords(11));assert.notDeepEqual(fiberRecords(11),fiberRecords(12));
  const original=layerTransform(-1,-1.65);for(let s=-1.65;s>=-3;s-=.01)layerTransform(-1,s);
  assert.deepEqual(layerTransform(-1,-1.65),original);
  for(const e of [0,-.5,-1,-1.5,-2,-2.5,-3])assert([0,-1,-2,-3].some(anchor=>layerTransform(anchor,e).visible));
});
test('suspension halts velocity; reduced motion lowers speed',()=>{
  const a=drive(createNavigation(),-1,2),b=drive(createNavigation(),-1,2,60,true);assert(Math.abs(b.exponent)<Math.abs(a.exponent));
  stop(a);const e=a.exponent;drive(a,0,1);assert.equal(a.exponent,e);assert.equal(a.velocity,0);
});

test('full World has all seven anchors and continuous visible coverage',()=>{
  assert.equal(STUDY.key,'genealogy');assert.deepEqual([SLICE.min,SLICE.max],[-9,9]);
  for(const anchor of [9,6,3,0,-3,-6,-9])assert(SCENES.some(c=>c.exponent===anchor));
  for(let e=-9;e<=9;e+=.02)assert(STUDIES.world.scenes.some(c=>layerTransform(c.exponent,e).opacity>.5));
});

test('depth roles change continuously without repeating complete distant scenes',()=>{
  const distant=compositionWeights(-1.2),middle=compositionWeights(0),near=compositionWeights(1);
  assert.equal(distant.midground,0);assert.equal(distant.foreground,0);assert.equal(distant.target,1);
  assert.equal(middle.midground,1);assert.equal(middle.foreground,1);assert.equal(middle.target,0);
  assert(near.foreground>near.midground);
  for(let r=-3;r<2;r+=.001){const a=compositionWeights(r),b=compositionWeights(r+.00001);for(const key of Object.keys(a)){assert(a[key]>=0&&a[key]<=1);assert(Math.abs(a[key]-b[key])<.0001);}}
});
