// Run after build in studies/d085. Playwright Chrome with WebGL, no seek or clock overrides.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
async function capture() {
 const browser = await chromium.launch(process.env.CHROME ? {executablePath:process.env.CHROME} : {})
 try {
  const page = await browser.newPage({viewport:{width:960,height:540}})
  page.on('pageerror',err=>console.error(err))
  await page.goto(pathToFileURL(process.cwd()+'/LivingArchive.html').href+'?debug=1')
  await page.waitForFunction(()=>window.__dsh && globalThis.grayboxPlan)
  let file
  await page.exposeFunction('writeChunk',data=>fs.appendFileSync(file,Buffer.from(data,'base64')))
  for(const reverse of [false,true]){
   file = reverse?'reverse.webm':'forward.webm'
   fs.writeFileSync(file,'')
   await page.evaluate(reverse=>{
    let chain=Promise.resolve()
    window.done=new Promise(resolve=>{
     const rec=window.rec=new MediaRecorder(document.querySelector('#flight').captureStream(30),{mimeType:'video/webm;codecs=vp8'})
     rec.ondataavailable=e=>{chain=chain.then(async()=>{
      const bytes=new Uint8Array(await e.data.arrayBuffer())
      for(let i=0;i<bytes.length;i+=32768)await window.writeChunk(btoa(String.fromCharCode(...bytes.subarray(i,i+32768))))
     })}
     rec.onstop=()=>chain.then(resolve)
     rec.start(2000)
    })
    window.samples=[]
    document.getElementById(reverse?'reverse':'begin').click()
    requestAnimationFrame(function sample(t){
     const {pos,end,pause,speed}=__dsh.state()
     samples.push([t,pos,speed])
     if(reverse?pos===0&&pause:end)rec.stop()
     else requestAnimationFrame(sample)
    })
   },reverse)
   await page.evaluate(()=>window.done)
   fs.writeFileSync(file+'.json',JSON.stringify(await page.evaluate(()=>samples)))
  }
 } finally {await browser.close()}
}
capture().catch(e=>{console.error(e);process.exitCode=1})
