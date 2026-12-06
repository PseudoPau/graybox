import {testBrowser} from './final-browser-session.mjs';
import {createLedger} from '../ledger.mjs';
import {createGrayboxServer} from '../server.mjs';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
const out=new URL('../../output/final/genealogy10/',import.meta.url);await fs.mkdir(out,{recursive:true});
const directory=await fs.mkdtemp(join(tmpdir(),'graybox10-ledger-ui-')),secret=randomBytes(32).toString('hex'),ledger=await createLedger({directory,secret});
const app=createGrayboxServer({port:0,ledger});await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));const base=`http://127.0.0.1:${app.server.address().port}`;
const session=await testBrowser(),page=await session.browser.newPage({viewport:{width:1100,height:800}}),errors=[],checks=[];let failure,cleanup;
page.on('pageerror',e=>errors.push(e.message));
const snap=()=>page.evaluate(()=>window.grayboxFinal.snapshot());
try{
 await page.goto(base+'/final/index.html');await page.waitForFunction(()=>window.grayboxFinal);await page.locator('#begin').click();await page.keyboard.down('w');try{await page.waitForFunction(()=>window.grayboxFinal.snapshot().exponent===-9,null,{timeout:35000});}finally{await page.keyboard.up('w');}
 await page.locator('#board-entry').click();await page.waitForFunction(()=>!document.querySelector('[name=signature]').disabled);const fixed=(await snap()).exponent;
 await page.locator('[name=signature]').fill('隔离测试');const message='测试隔离库中的 <b>原文</b>；不属于实际艺术作品留言。';await page.locator('[name=message]').fill(message);await page.keyboard.press('w');assert.equal((await snap()).exponent,fixed);await page.locator('[name=message]').fill(message);await page.waitForTimeout(2100);
 await page.locator('.board-form button').click();await page.waitForFunction(()=>document.querySelector('#reader-content .notice').textContent.includes('持久保存'));
 const reopened=await createLedger({directory,secret}),pending=reopened.pending(secret);assert.equal(pending.length,1);assert.equal(pending[0].message,message);assert.deepEqual(reopened.list(),[]);
 checks.push('The actual browser form submits to the real API; pending data survives a separate store reopen and is absent from public results. All data is in an isolated temporary test directory.');
 const result=await fetch(base+'/api/graybox/moderation/'+pending[0].id,{method:'POST',headers:{Authorization:`Bearer ${secret}`,'Content-Type':'application/json'},body:JSON.stringify({status:'approved'})});assert.equal(result.status,200);
 await page.keyboard.press('Escape');await page.waitForTimeout(150);await page.locator('#board-entry').click();await page.waitForFunction(()=>document.querySelector('[aria-label="公开留言"] article'));
 assert((await page.locator('[aria-label="公开留言"]').innerText()).includes(message));assert.equal(await page.locator('[aria-label="公开留言"] b').count(),0);assert.equal((await snap()).exponent,-9);
 checks.push('After explicit test-fixture moderation, the reader displays the approved original text safely without HTML execution; editor suspension and reopen work. No test message is sent to 4352 or the actual review store.');
 await page.keyboard.press('Escape');await page.waitForTimeout(150);await page.keyboard.down('s');await page.waitForTimeout(200);await page.keyboard.up('s');await page.waitForTimeout(600);assert((await snap()).exponent> -9);assert.deepEqual(errors,[]);
}catch(e){failure=e;}
try{cleanup=await session.close();}catch(e){failure??=e;}await app.close();await fs.rm(directory,{recursive:true,force:true});
const report={status:failure?'FAIL':'PASS',checks,fixturePosts:1,actualReviewPosts:0,errors,cleanup,failure:failure?.stack??null};await fs.writeFile(new URL('ledger-reader-result.json',out),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(failure)process.exitCode=1;
