import test from 'node:test';
import assert from 'node:assert/strict';
import {createNavigation} from '../graybox-mvp/public/final/studies/world-review-v2/story/navigation.js';
import {composition,scenes} from '../graybox-mvp/public/final/studies/world-review-v2/story/scenes.js';
import {createArchive,STORAGE_KEY} from '../graybox-mvp/public/final/studies/world-review-v2/story/archive.js';
import {readSignals} from '../graybox-mvp/public/final/studies/world-review-v2/hud/instruments.js';
test('same spatial progress restores exact beat in both directions and later scenes stay blank',()=>{
 for(const s of scenes.slice(1))for(const p of [.15,.5,.85]){const scale=s.from-p*(s.from-s.to),a=composition(scale);assert.equal(a.stageId,s.id);assert.equal(a.beat,p<.3?'A':p<.7?'B':'C');assert.deepEqual(a,composition(scale));}
 assert.equal(composition(3).scene,null);assert.equal(composition(-9).stageId,'S19');assert.equal(composition(9,.5).id,'S00-B');assert.equal(composition(9,1).id,'S01-A');
});
test('key voyage uses one bounded exponent and returns through reversible prelude',()=>{
 const n=createNavigation();let position=-6;
 for(let i=0;i<60*155;i++)position=n.step(position,1,1/60).position;
 assert.equal(position,6);
 for(let i=0;i<60*155;i++)position=n.step(position,-1,1/60).position;
 assert.equal(position,-6);assert.equal(n.snapshot().introProgress,0);
 n.stop();assert.equal(n.step(position,0,.02).velocity,0);
});
test('wheel normalizes modes, cancels reversal and rejects invalid input',()=>{
 const a=createNavigation(),b=createNavigation();a.seek();b.seek();a.impulse(160,0);b.impulse(10,1);assert.deepEqual(a.snapshot(),b.snapshot());
 let p=-4;for(let i=0;i<10;i++)p=a.step(p,0,.016).position;assert.ok(p>-4);
 a.impulse(-160);assert.ok(a.step(p,0,.016).velocity<0);const before=a.snapshot();a.impulse(NaN);assert.deepEqual(a.snapshot(),before);
 for(let i=0;i<200;i++)p=a.step(p,0,.016).position;assert.equal(a.snapshot().velocity,0);
});
test('archive saves only visited IDs, deduplicates and sanitizes corrupt/old/blocked storage',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},a=createArchive(storage);a.visit('S01-A',9);a.visit('S01-A',9);a.visit('S19-C',-9);assert.equal(a.snapshot().unlocked.length,1);assert.equal(createArchive(storage).snapshot().voyage.length,1);
 data.set(STORAGE_KEY,'broken');assert.equal(createArchive(storage).snapshot().issue,'archive-reset');data.set(STORAGE_KEY,JSON.stringify({schemaVersion:0,unlocked:[],voyage:[]}));assert.equal(createArchive(storage).snapshot().unlocked.length,0);
 assert.equal(createArchive().snapshot().issue,'storage-unavailable');
 const blocked=createArchive({getItem(){throw Error('denied')},setItem(){throw Error('denied')}});blocked.visit('S00-A',9);assert.equal(blocked.snapshot().issue,'storage-unavailable');
});
test('radar has no synthetic returns and enforces contract',()=>{
 assert.equal(readSignals().signals.length,0);assert.equal(readSignals(()=>{throw Error('not ready')}).quality,'unavailable');
 const value={version:1,variantId:'test',quality:'live',signals:[{id:'real',kind:'landmark',bearingDeg:20,distance:4,strength:.8},{id:'bad',kind:'landmark',bearingDeg:361,distance:4,strength:1}]};assert.equal(readSignals(()=>value).signals.length,1);
});

import {sequence,narrativeAt} from '../graybox-mvp/public/final/studies/world-review-v2/story/sequence.js';
function at(id,p){const s=scenes.find(s=>s.id===id);return s.id==='S00'?composition(9,p):composition(s.from-p*(s.from-s.to));}
test('first slice carries the same photo and map across scenes, and alignment remains unresolved',()=>{
 assert.ok(narrativeAt(at('S00',.9)).carried.includes('studio-photo'));
 for(const id of ['S01','S02','S03'])assert.ok(narrativeAt(at(id,.5)).carried.includes('old-map'));
 const first=narrativeAt(at('S02',.2)),second=narrativeAt(at('S02',.6));assert.notEqual(first.glass.mapShift,second.glass.mapShift);assert.equal(first.registration,'unverified');assert.equal(second.registration,'unverified');
});
test('old deletion exists before current revision; circle and date are separate reversible actions',()=>{
 const early=narrativeAt(at('S05',.1),'2026/12/12'),circle=narrativeAt(at('S05',.6),'2026/12/12'),late=narrativeAt(at('S05',.85),'2026/12/12');
 assert.equal(early.oldCrossout,true);assert.equal(early.circle,0);assert.equal(early.date,'');assert.ok(circle.circle>0);assert.equal(circle.date,'');assert.equal(late.circle,1);assert.equal(late.date,'2026/12/12');assert.deepEqual(narrativeAt(at('S05',.1),'2026/12/12'),early);
});
test('panels do not disclose the next action early; first record keeps the third number empty',()=>{
 assert.deepEqual(narrativeAt(at('S01',.1)).panels,[1,0,0]);assert.equal(narrativeAt(at('S01',.5)).panels[2],0);
 for(const p of [.1,.5,.9]){const n=narrativeAt(at('S06',p));assert.equal(n.recordSlots[2].status,'blank');assert.equal(n.recordSlots[2].source,null);}
 for(const scene of Object.values(sequence))for(const key of ['cause','action','change','next'])assert.ok(scene[key].length>0);
});

import {transitionScore,scoreAt,opening} from '../graybox-mvp/public/final/studies/world-review-v2/story/transition-score.js';
test('transition score follows all existing anchors but cannot manufacture return/revisit scenes',()=>{
 assert.equal(transitionScore.length,22);for(let scale=9;scale>=-9;scale--)assert.equal(scoreAt(scale).stageId,'S'+String(10-scale).padStart(2,'0'));
 assert.equal(scoreAt(-9).stageId,'S19');assert.equal(scoreAt(9,.4).stageId,'S00');assert.equal(opening.length,4);
});
test('dialogue waits for the relevant action and leaves the main spectacle silent',()=>{
 const atP=(id,p)=>{const s=transitionScore.find(s=>s.id===id),a=s.anchor;return scoreAt((a+.5)-p);};
 assert.equal(atP('S02',.3).dialogueState,'silent');assert.equal(atP('S02',.65).dialogue[0].text,'不是边界。');assert.equal(atP('S02',.9).dialogueState,'silent');
 assert.equal(atP('S15',.5).dialogueState,'silent');assert.equal(atP('S15',.9).dialogue[0].text,'它在别处接上了。');
});
