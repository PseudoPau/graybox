const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1112-737-0_26.1112.737.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const BASE=process.env.GRAYBOX_EXHIBITION_URL||'http://127.0.0.1:4320/exhibition/index.html';
const OUTPUT=path.resolve(__dirname,'../output');
const EXECUTABLE=process.env.BROWSER_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
fs.mkdirSync(OUTPUT,{recursive:true});

(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:EXECUTABLE});
  const checks=[],errors=[],failedRequests=[],httpErrors=[],apiRequests=[];
  const context=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'});
  const page=await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('requestfailed',request=>failedRequests.push({url:request.url(),error:request.failure()?.errorText}));
  page.on('response',response=>{if(response.status()>=400)httpErrors.push({url:response.url(),status:response.status()});});
  page.on('request',request=>{if(new URL(request.url()).pathname.startsWith('/api/'))apiRequests.push(request.url());});
  const shot=async name=>{const file=path.join(OUTPUT,'exhibition-'+name+'.png');await page.screenshot({path:file,fullPage:true});console.log('Screenshot: '+file);};
  const uiState=()=>page.evaluate(()=>JSON.parse(JSON.stringify(window.__grayboxExhibition.state)));
  const sceneState=()=>page.evaluate(()=>JSON.parse(JSON.stringify(window.__grayboxExhibition.getScene().getState())));
  const ready=async()=>{
    await page.waitForFunction(()=>!!window.__grayboxExhibition?.getScene()&&document.getElementById('loading').hidden);
    await page.waitForLoadState('networkidle');
    assert(!(await page.locator('#scene-fallback').isVisible()),'WebGL scene must render rather than fall back');
  };
  const view=async name=>{await page.locator('#view-toggle').click();await page.locator('[data-view="'+name+'"]').click();await page.waitForFunction(expected=>window.__grayboxExhibition.state.view===expected,name);};
  const directorySelect=async index=>{await page.locator('#directory-toggle').click();await page.locator('.directory-item[data-chapter="'+index+'"]').click();assert.equal((await uiState()).selectedIndex,index);};
  const settledScene=async()=>{
    let previous='';
    for(let i=0;i<30;i++){
      const current=await sceneState();
      const comparable=JSON.stringify(current);
      if(comparable===previous)return current;
      previous=comparable;
      await page.waitForTimeout(80);
    }
    return sceneState();
  };
  const sameScene=(actual,expected,label)=>{
    for(const key of ['view','selectedIndex','observation'])assert.equal(actual[key],expected[key],label+' / '+key);
    for(const key of ['camera','target'])for(let i=0;i<3;i++)assert(Math.abs(actual[key][i]-expected[key][i])<0.001,label+' / '+key+'['+i+']');
  };
  try{
    await page.goto(BASE);await ready();
    const graphics=await page.locator('#scene').evaluate(canvas=>{
      const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
      return {width:canvas.width,height:canvas.height,version:gl?.getParameter(gl.VERSION),lost:gl?.isContextLost()};
    });
    assert(graphics.width>0&&graphics.height>0&&graphics.version&&!graphics.lost);
    assert.equal(await page.locator('.directory-item').count(),8);
    await shot('entrance');checks.push('WebGL context active; eight chapter entrances; no scene fallback');

    const visibleObject=await page.evaluate(()=>{
      const scene=window.__grayboxExhibition.getScene();
      for(const index of [1,4,0,2,3,5,6,7]){
        const point=scene.getScreenPosition(index);
        if(point&&document.elementFromPoint(point.x,point.y)?.id==='scene')return {...point,index};
      }
      return null;
    });
    assert(visibleObject,'At least one artwork must be visible and pointer-accessible from the entrance');
    await page.mouse.click(visibleObject.x,visibleObject.y);
    await page.waitForFunction(index=>window.__grayboxExhibition.state.selectedIndex===index,visibleObject.index);
    await page.locator('#home').click();await settledScene();
    checks.push('A visible artwork can be selected by an actual canvas click');

    for(let i=0;i<8;i++){
      await directorySelect(i);
      await settledScene();
      const before=await sceneState();
      await page.locator('#read-work').click();
      assert(await page.locator('#reader').isVisible());
      assert.equal((await uiState()).readerIndex,i);
      assert((await page.locator('#reader-body').innerText()).length>1600,'Complete chapter '+(i+1)+' must be present');
      assert.equal(await page.locator('#reader-body h2').count(),5);
      if(i===3){
        const image=page.locator('#reader-body img');
        await image.scrollIntoViewIfNeeded();
        await image.evaluate(el=>Promise.race([el.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Original image did not decode')),10000))]));
        assert(await image.evaluate(el=>el.naturalWidth>0));
        await shot('reading');
      }
      await page.locator('#close-reader').click();
      assert(!(await page.locator('#reader').isVisible()));
      sameScene(await sceneState(),before,'Reading must preserve the current scene at chapter '+(i+1));
      console.log('Chapter '+(i+1)+' reading verified');
    }
    checks.push('All eight complete chapters open and close; original image loads; observation position preserved');

    await directorySelect(1);
    await page.locator('[data-observation="framed"]').click();
    const framed=await settledScene();await shot('framed');
    await page.locator('[data-observation="around"]').click();
    const around=await settledScene();await shot('around');
    assert.notDeepEqual(around.camera,framed.camera,'Changing observation must move the actual camera');
    assert.equal(await page.locator('[data-observation="around"]').getAttribute('aria-pressed'),'true');
    checks.push('Framed and side observations change the actual scene state');

    for(const name of ['plan','axon','section']){
      await view(name);await settledScene();
      assert.equal((await uiState()).view,name);
      assert.equal((await sceneState()).view,name);
      if(name==='plan')await shot('plan');
    }
    checks.push('Plan, axonometric and section views remain available through UI');

    await directorySelect(1);await settledScene();
    assert.equal((await uiState()).observation,(await sceneState()).observation,'Observation buttons must match the camera when revisiting the second chapter');
    await page.locator('[data-observation="around"]').click();await settledScene();
    await page.locator('#read-work').click();
    await page.locator('#reader-scroll').evaluate(el=>{el.scrollTop=500;el.dispatchEvent(new Event('scroll'));});
    await page.locator('#close-reader').click();
    const savedCamera=await sceneState();
    await page.reload();await ready();await settledScene();
    const restored=await uiState();
    assert.equal(restored.selectedIndex,1);assert.equal(restored.observation,'around');
    assert(restored.scrolls[1]>=450,'Reading position must be saved');
    sameScene(await sceneState(),savedCamera,'Camera state must survive reload');
    await page.locator('#read-work').click();
    await page.waitForFunction(()=>document.getElementById('reader-scroll').scrollTop>=450);
    await page.locator('#close-reader').click();
    checks.push('Chapter, observation, camera and reading position restore from local browser storage');

    await page.goto(BASE+'#chapter-04');await ready();
    assert(await page.locator('#reader').isVisible());
    assert.equal((await uiState()).readerIndex,3);
    assert((await page.locator('#reader-title').innerText()).includes('投影与位置'));
    await page.locator('#close-reader').click();
    assert.equal(new URL(page.url()).hash,'');
    checks.push('Direct chapter hash opens its complete article and closes back to the gallery');

    await page.setViewportSize({width:390,height:844});
    await page.locator('#home').click();await settledScene();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await shot('mobile');
    await page.locator('#directory-toggle').click();
    assert(await page.locator('#directory').isVisible());
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.locator('.directory-item[data-chapter="7"]').click();
    await page.locator('#read-work').click();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await shot('mobile-reading');
    await page.keyboard.press('Escape');assert(!(await page.locator('#reader').isVisible()));
    checks.push('Mobile scene, directory and complete reader fit the viewport; Escape returns to the scene');

    assert.deepEqual(apiRequests,[],'Exhibition review must not call model or project APIs');
    assert.deepEqual(errors,[],'No page runtime errors');
    assert.deepEqual(failedRequests,[],'No failed asset requests');
    assert.deepEqual(httpErrors,[],'No HTTP asset errors');
    checks.push('No generation/project API calls, runtime errors or failed asset requests');
    const result={passed:checks.length,checks,graphics,at:new Date().toISOString()};
    fs.writeFileSync(path.join(OUTPUT,'exhibition-test-result.json'),JSON.stringify(result,null,2));
    console.log(JSON.stringify(result,null,2));
  }catch(error){
    await shot('failure').catch(()=>{});
    console.error(JSON.stringify({checks,errors,failedRequests,httpErrors,apiRequests},null,2));
    throw error;
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
