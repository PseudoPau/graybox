const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1112-737-0_26.1112.737.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');

(async()=>{
  const output=path.resolve(__dirname,'../output');fs.mkdirSync(output,{recursive:true});
  const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  const checks=[],errors=[];
  try{
    const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
    const page=await context.newPage();page.setDefaultTimeout(20000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(process.env.GRAYBOX_URL||'http://127.0.0.1:4320');await page.waitForFunction(()=>window.Graybox?.getState().project);
    const state=()=>page.evaluate(()=>Graybox.getState());
    const before=await state();assert(before.project.materials.length>=3);assert(before.runtime.available);
    await page.screenshot({path:path.join(output,'mvp-initial.png'),fullPage:true});console.log('Initial screenshot ready: '+path.join(output,'mvp-initial.png'));
    assert.equal(await page.locator('iframe').first().getAttribute('sandbox'),'allow-scripts');
    assert((await page.locator('iframe').first().getAttribute('srcdoc')).includes("connect-src 'none'"));checks.push('isolated iframe with no network and no same-origin capability');
    const base=before.project.versions.find(v=>v.id===before.project.currentId);
    await page.frameLocator('iframe').first().getByRole('button',{name:'平静',exact:true}).click();
    assert((await page.frameLocator('iframe').first().locator('body').innerText()).includes('平静'));checks.push('preset interactive starter works');
    await page.locator('#materials-toggle').click();assert.equal(await page.locator('.material-item').count(),before.project.materials.length);
    await page.locator('#add-material').click();assert(await page.locator('#material-dialog').isVisible());await page.locator('#material-dialog [aria-label="关闭"]').click();assert(!(await page.locator('#material-dialog').isVisible()));checks.push('blank material dialog can close without required-field validation');
    await page.locator('#close-drawer').click();checks.push('materials visible without replacing work surface');
    await page.locator('[data-scope="interactionHtml"]').click();assert.equal((await state()).scope,'interactionHtml');
    await page.locator('#inspect-toggle').click();await page.locator('#condition-input').fill('让用户能够写出预设选项之外的表达，保留原有选择作为可比较的入口；互动保持简洁。');
    await page.locator('#use-condition').click();await page.locator('#instruction').fill('只修改互动：增加自由输入和提交后显示自己表达的功能，保留原有三个选项；标题和正文逐字保留。');
    await page.screenshot({path:path.join(output,'mvp-condition.png'),fullPage:true});
    if(process.argv.includes('--live')){
      assert(!['running','queued'].includes(before.project.activeJob?.status),'do not overlap an existing live run');
      assert(!before.project.candidateId,'do not overwrite a pending candidate');
      await page.locator('#run-button').click();
      await page.waitForFunction(()=>Graybox.getState().project.activeJob?.status==='running',{},{timeout:20000});
      assert(await page.locator('#cancel-run').isVisible());checks.push('real run starts and exposes stop control');
      console.log('One real model run started. Waiting for completion.');
      await page.waitForFunction(()=>['succeeded','failed','cancelled'].includes(Graybox.getState().project.activeJob?.status),{},{timeout:245000,polling:1000});
      const result=await state();assert.equal(result.project.activeJob.status,'succeeded',result.project.activeJob.error);
      const candidate=result.project.versions.find(v=>v.id===result.project.candidateId);
      assert(candidate);assert.equal(candidate.receipt.provider,'codex');assert.equal(candidate.artifact.title,base.artifact.title);assert.equal(candidate.artifact.statement,base.artifact.statement);
      assert.equal(result.project.currentId,before.project.currentId);assert.deepEqual(candidate.receipt.scope,['interactionHtml']);assert(candidate.receipt.inputMaterialIds.length>0);checks.push('real candidate preserves title/body byte-for-byte and never auto-adopts');
      await page.locator('[data-view="candidate"]').click();const candidateFrame=page.frameLocator('iframe').first();
      const input=candidateFrame.locator('textarea,input[type="text"],input:not([type])').first();await input.waitFor({timeout:10000});await input.fill('有一点疲惫，也期待新的可能。');
      const buttons=await candidateFrame.locator('button').allTextContents();console.log('Candidate buttons: '+JSON.stringify(buttons));
      const submit=candidateFrame.getByRole('button',{name:/提交|表达|确认|写下|留下|保存|记录|说出/}).last();await submit.click();
      assert((await candidateFrame.locator('body').innerText()).includes('有一点疲惫，也期待新的可能。'));checks.push('model-generated interaction accepts and displays actual free text');
      await page.locator('#close-drawer').click();await page.screenshot({path:path.join(output,'mvp-candidate.png'),fullPage:true});
      await page.locator('[data-view="split"]').click();assert.equal(await page.locator('iframe').count(),2);await page.screenshot({path:path.join(output,'mvp-compare.png'),fullPage:true});checks.push('current and candidate can be experienced side by side');
      await page.reload();await page.waitForFunction(()=>window.Graybox?.getState().project);assert.equal((await state()).project.candidateId,candidate.id);assert.equal((await state()).project.currentId,base.id);checks.push('pending candidate and original current version persist across reload');
    }
    const [projectDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#export-project').click()]);
    const exported=JSON.parse(fs.readFileSync(await projectDownload.path(),'utf8'));
    assert.equal(exported.project?.id||exported.id,before.project.id);checks.push('project export contains actual persisted project');
    const [artifactDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#download-artifact').click()]);
    const artifactHtml=fs.readFileSync(await artifactDownload.path(),'utf8');assert(artifactHtml.includes(base.artifact.title));assert(artifactHtml.includes('Content-Security-Policy'));checks.push('current artifact downloads as standalone HTML with network restrictions');
    if(await page.locator('#drawer').isVisible())await page.locator('#close-drawer').click();
    if((await state()).project.candidateId){
      await page.locator('[data-view="split"]').click();assert.equal(await page.locator('iframe').count(),2);
      await page.waitForFunction(()=>[...document.querySelectorAll('#artifact-stage iframe')].every(f=>parseFloat(f.style.height)>=260));
      const frames=page.frames().filter(f=>f.parentFrame()===page.mainFrame());
      for(let i=0;i<frames.length;i++){
        const contentHeight=await frames[i].evaluate(()=>Math.ceil(document.body.scrollHeight)+4);
        const frameHeight=await page.locator('#artifact-stage iframe').nth(i).evaluate(el=>parseFloat(el.style.height));
        assert(Math.abs(frameHeight-Math.max(260,Math.min(1000,contentHeight)))<=2,`frame ${i}: ${frameHeight} versus content ${contentHeight}`);
      }
      checks.push('saved candidate and current preview heights fit content or explicit cap');
      await page.locator('#toast').waitFor({state:'hidden',timeout:10000});
      await page.screenshot({path:path.join(output,'mvp-final.png'),fullPage:true});
      await page.locator('[data-view="current"]').click();
    }
    await page.setViewportSize({width:360,height:900});await page.screenshot({path:path.join(output,'mvp-mobile.png'),fullPage:true});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));checks.push('360px work surface has no horizontal overflow');
    await page.locator('#inspect-toggle').click();assert(await page.locator('#drawer').isVisible());assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:path.join(output,'mvp-mobile-inspect.png'),fullPage:true});checks.push('small-screen details remain within viewport');
    assert.deepEqual(errors,[]);checks.push('no page runtime errors');
    console.log(JSON.stringify({passed:checks.length,checks},null,2));
    fs.writeFileSync(path.join(output,'ui-test-result.json'),JSON.stringify({passed:checks.length,checks,at:new Date().toISOString()},null,2));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
