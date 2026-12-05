import {chromium} from '../../eyes/node_modules/playwright/index.mjs';

export async function bounded(task,label,ms=12000){
  let timer;try{return await Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(`${label} timed out`)),ms);})]);}finally{clearTimeout(timer);}
}
// Own the browser process explicitly: protocol disconnect precedes process
// cleanup, and a failed teardown cannot silently hang the whole test runner.
export async function testBrowser(){
  const server=await chromium.launchServer({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,host:'127.0.0.1'});
  const browser=await chromium.connect(server.wsEndpoint());
  return {browser,async close(){
    try{
      // Unload live WebGL pages before terminating the native browser. This
      // exercises artwork disposal while its renderer/process is still alive.
      for(const context of browser.contexts())for(const page of context.pages())if(!page.isClosed())await bounded(page.goto('about:blank',{timeout:5000}),'test page unload',6000);
      await bounded(browser.close(),'browser protocol close');
      let forced=false;
      const cleanup=setTimeout(()=>{
        forced=true;const child=server.process();
        if(child.exitCode===null)child.kill('SIGKILL');
        for(const stream of child.stdio??[])stream?.destroy?.();
      },4000);
      try{await bounded(server.close(),'browser process close',9000);}finally{clearTimeout(cleanup);}
      return {forcedOwnedProcessCleanup:forced};
    }
    catch(error){try{await bounded(server.kill(),'owned browser termination',5000);}catch(cleanup){error.message+=`; ${cleanup.message}`;}throw error;}
  }};
}
