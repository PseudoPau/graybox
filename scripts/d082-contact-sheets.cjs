const fs=require('node:fs'),path=require('node:path');
const {requirePlaywright,resolveBrowser}=require('../graybox-mvp/tests/browser.cjs');
const root=path.resolve('docs/final/evidence/d082/codex');
(async()=>{const browser=await requirePlaywright().chromium.launch({executablePath:resolveBrowser(),headless:true});const p=await browser.newPage({viewport:{width:1152,height:900},deviceScaleFactor:1});
async function sheet(files,name,cols){const cells=files.map(f=>`<figure><img src="data:image/jpeg;base64,${fs.readFileSync(f).toString('base64')}"><figcaption>${path.basename(f,'.jpg')}</figcaption></figure>`).join('');await p.setContent(`<style>*{box-sizing:border-box}body{margin:0;background:#e5e0d3;font:12px/1.5 monospace;color:#33483d}main{display:grid;grid-template-columns:repeat(${cols},1fr)}figure{margin:0;padding:0 0 10px}img{display:block;width:100%}figcaption{padding:4px 10px}</style><main>${cells}</main>`);await p.screenshot({path:path.join(root,name),fullPage:true,type:'jpeg',quality:90});}
await sheet(fs.readdirSync(path.join(root,'runtime')).filter(x=>/^S\d\d-[ABC]\.jpg$/.test(x)).sort().map(x=>path.join(root,'runtime',x)),'story-contact-sheet.jpg',3);
await sheet(Array.from({length:19},(_,i)=>path.join(root,'baseline',`state-${String(9-i).replace('-','m')}.jpg`)),'baseline-contact-sheet.jpg',4);
const layout=['atlas','strip','clear'].map(x=>path.join(root,'runtime',`layout-${x}.jpg`));if(layout.every(x=>fs.existsSync(x)))await sheet(layout,'layout-comparison.jpg',1);
await browser.close();console.log('actual runtime contact sheets saved');})().catch(e=>{console.error(e);process.exitCode=1});
