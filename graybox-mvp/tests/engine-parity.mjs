import fs from 'node:fs';import assert from 'node:assert/strict';
import {initialState,applyAction,matter} from '../public/genesis-lab/model.js';
const fixture=JSON.parse(fs.readFileSync('graybox-mvp/public/genesis-lab/fixture.json'));
const gd=JSON.parse(fs.readFileSync('graybox-mvp/output/g1/godot-state.json'));
const js=fixture.actions.reduce((s,a)=>applyAction(s,a.type,a.value),initialState());assert.deepEqual(gd.state,js);
const expected=matter(fixture,js);let maxError=0;for(let i=0;i<120;i++){assert.equal(gd.matter[i].id,expected[i].id);for(const k of ['x','y','z'])maxError=Math.max(maxError,Math.abs(gd.matter[i][k]-expected[i][k]));}assert(maxError<1e-10);
const result={status:'PASS',engine:gd.engine,cells:120,events:js.events.length,maxCoordinateError:maxError,scope:'Original deterministic 120-cell parameter fixture only; new reaction ecology has NOT been ported to Godot.'};fs.writeFileSync('graybox-mvp/output/g1/engine-parity.json',JSON.stringify(result,null,2));console.log(result);
