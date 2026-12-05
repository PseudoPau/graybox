import {chromium} from '../../eyes/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {ARCHIVE,STUDIES,settingsForStudy} from '../public/final/config.js';

const STUDY=STUDIES.surface,SLICE=settingsForStudy(STUDY);
const base=process.env.GRAYBOX_FINAL_URL||'http://127.0.0.1:4350';
const out=new URL('../../output/final/',import.meta.url);await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:960}}),page=await context.newPage();
const checks=[],errors=[];let failure,performance;
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
const snapshot=()=>page.evaluate(()=>window.grayboxFinal.snapshot());
const shot=name=>page.screenshot({path:new URL(`${name}.png`,out).pathname});
async function settle(){await page.waitForTimeout(850);}
try{
  await page.goto(`${base}/final/index.html?study=surface`);await page.waitForFunction(()=>window.grayboxFinal);
  assert(page.url().endsWith('?study=surface'));assert(await page.locator('#onboarding').isVisible());await shot('01-entry');
  await page.locator('#begin').click();await page.mouse.move(720,480);
  assert.equal((await snapshot()).exponent,0);assert.equal((await snapshot()).study,STUDY.key);
  const aligned=(await snapshot()).performance;assert.equal(aligned.perception.panels.length,0);assert.equal(aligned.perception.media,'unused');assert.equal(aligned.surface.tiles.length,12);assert(aligned.surface.registrationErrorPx<.001);
  await page.mouse.move(1290,300);await page.waitForTimeout(250);
  const observed=await snapshot();assert.equal(observed.exponent,0);assert(Math.abs(observed.performance.perception.camera[0])>.1);assert(observed.performance.surface.registrationErrorPx>3);await shot('01a-observation');
  await page.waitForTimeout(1800);assert((await snapshot()).performance.surface.registrationErrorPx<.001);await shot('01a-realigned');
  checks.push('Twelve physical black fronts register as one entry square; observation exposes depth and returns, without changing scale. No source diagram texture or side panels load in World.');
  await page.keyboard.down('s');await page.waitForTimeout(2400);await page.keyboard.up('s');await settle();assert.equal((await snapshot()).exponent,SLICE.max);await shot('01b-suspended-place');
  const initialLayers=(await snapshot()).performance.layers;
  checks.push('Entry is the black square at 10^0; moving outward reveals its suspended spatial body.');
  await page.keyboard.down('w');await page.waitForTimeout(2400);await page.keyboard.up('w');await settle();await shot('01c-opening');
  await page.keyboard.down('w');await page.waitForTimeout(1400);await page.keyboard.up('w');await settle();
  let s=await snapshot();assert(s.exponent<-.65&&s.exponent> -1.4);assert.equal(s.velocity,0);await shot('02-surface');
  checks.push('Default root enters World; first-visit instructions; real W input enters material and release settles.');
  const still=s.exponent;await page.mouse.move(1200,220);await page.waitForTimeout(220);s=await snapshot();assert(Math.abs(s.yaw)>.01&&Math.abs(s.yaw)<.066);assert.equal(s.exponent,still);
  await page.waitForTimeout(1700);s=await snapshot();assert(Math.abs(s.yaw)<.0001);checks.push('Observation is bounded, returns on idle and never changes scale.');
  await page.keyboard.down('ArrowUp');await page.waitForTimeout(2000);await page.keyboard.up('ArrowUp');await settle();await shot('03-decomposition');
  s=await snapshot();assert(s.exponent< -1.4);const inner=s.exponent;
  await page.keyboard.down('s');await page.waitForTimeout(700);await page.keyboard.down('w');await page.keyboard.up('s');await page.waitForTimeout(300);s=await snapshot();assert(s.velocity<0);await page.keyboard.up('w');await settle();assert((await snapshot()).exponent>inner-.1);
  checks.push('S reverses travel; opposite input reverses velocity immediately; ArrowUp shares inward axis.');
  await page.keyboard.down('w');await page.waitForTimeout(8500);await page.keyboard.up('w');await settle();s=await snapshot();assert.equal(s.exponent,-3);assert.equal(s.velocity,0);assert((await page.locator('#boundary').innerText()).includes('样片内侧'));await shot('04-fiber-boundary');
  await page.keyboard.down('ArrowDown');await page.waitForTimeout(700);await page.keyboard.up('ArrowDown');await settle();assert((await snapshot()).exponent> -2.9);
  checks.push('Inner boundary stops at 10^-3 and ArrowDown returns along the same axis.');
  const beforeWheel=(await snapshot()).exponent;await page.mouse.move(720,480);await page.mouse.wheel(0,-450);await page.waitForTimeout(1000);assert((await snapshot()).exponent>beforeWheel);
  const beforeTrackpad=(await snapshot()).exponent;for(let i=0;i<12;i++){await page.mouse.wheel(0,6);await page.waitForTimeout(25);}await settle();assert((await snapshot()).exponent<beforeTrackpad);
  checks.push('Mouse wheel and repeated small trackpad-like deltas share the scale axis.');
  await page.locator('#about').click();const reading=(await snapshot()).exponent;await page.keyboard.down('w');await page.mouse.wheel(0,500);await page.waitForTimeout(400);await page.keyboard.up('w');assert.equal((await snapshot()).exponent,reading);await page.keyboard.press('Escape');await settle();assert.equal((await snapshot()).exponent,reading);
  checks.push('Modal reading pauses navigation; Escape resumes at the exact same scale without stuck keys.');
  await page.locator('#archive').click();await page.waitForFunction(()=>window.grayboxFinal.mapSnapshot());assert.equal(await page.locator('.archive-select').count(),ARCHIVE.length);await shot('05-source-index');
  for(const item of ARCHIVE.filter(i=>i.href)){const response=await context.request.get(new URL(item.href,`${base}/final/index.html`).href);assert.equal(response.status(),200);}
  await page.locator('#close').click();checks.push('Spatial Evidence Map preserves all provenance records and actual source routes, and disposes on close.');
  await page.keyboard.down('w');await page.waitForTimeout(200);await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('w');const blur=(await snapshot()).exponent;await page.waitForTimeout(350);assert.equal((await snapshot()).exponent,blur);assert.equal((await snapshot()).velocity,0);await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  checks.push('Window blur cancels held input and momentum.');
  await page.keyboard.down('s');await page.waitForTimeout(10000);await page.keyboard.up('s');await settle();assert.equal((await snapshot()).exponent,SLICE.max);await shot('06-return');
  for(const layer of initialLayers){const returned=(await snapshot()).performance.layers.find(l=>l.anchor===layer.anchor);assert(returned);assert.deepEqual(returned,layer);}
  checks.push('Full inward/outward journey returns to the outer slice boundary; no shortcut controls.');
  await page.waitForTimeout(4700);const idle=(await snapshot()).performance.draws;await page.waitForTimeout(300);assert.equal((await snapshot()).performance.draws,idle);performance=(await snapshot()).performance;
  checks.push('Rendering sleeps once movement and observation have settled.');
  await page.reload();await page.waitForFunction(()=>window.grayboxFinal);assert(await page.locator('#onboarding').isHidden());checks.push('Instruction dismissal persists on this browser; controls remain available through Help.');
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(250);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  // Real narrow-screen pointer input, not a scale-seek test hook.
  const button=await page.locator('#inward').boundingBox();await page.mouse.move(button.x+20,button.y+20);await page.mouse.down();await page.waitForTimeout(500);await page.mouse.up();await settle();assert((await snapshot()).exponent<-.05);await shot('07-narrow');checks.push('Narrow layout fits; on-screen hold navigation works. Mobile device optimization remains P1.');
  await page.goto(`${base}/final/index.html?study=paper`);await page.waitForFunction(()=>window.grayboxFinal);assert.equal((await snapshot()).study,'paper');assert.equal((await snapshot()).bounds.max,0);assert((await page.locator('#place').innerText()).includes('悬置的纸'));await shot('08-paper-comparison');
  checks.push('The first paper study remains available through its original configuration and shared runtime.');
  await page.goto(`${base}/final/index.html?study=square`);await page.waitForFunction(()=>window.grayboxFinal);assert.equal((await snapshot()).study,'square');assert.equal((await snapshot()).performance.perception.enabled,false);await shot('09-square-comparison');
  checks.push('The second square study retains its original observation mode without the new layered assemblage.');
  await page.goto(`${base}/final/index.html?study=perception`);await page.waitForFunction(()=>window.grayboxFinal?.snapshot().performance.perception.media==='ready');assert.equal((await snapshot()).performance.perception.panels.length,2);assert.equal((await snapshot()).performance.surface.enabled,false);
  checks.push('Rejected third-study expression remains an attributed archive comparison, separate from the default World.');
  assert.deepEqual(errors,[]);
}catch(error){failure=error;await shot('failure');}
const report={status:failure?'FAIL':'PASS',date:'2026-12-05',checks,errors,performance,failure:failure?.stack??null};
await fs.writeFile(new URL('result.json',out),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
await context.request.dispose();await context.close();await browser.close();if(failure)process.exitCode=1;
