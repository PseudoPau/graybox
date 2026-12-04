// Local-only preview. Keep this terminal open; no deployment or system service.
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const port=Number(process.env.GRAYBOX_PORT||4322);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('GRAYBOX_PORT 必须为有效端口');
const entry=process.env.GRAYBOX_PREVIEW_ENTRY||'genesis-world/index.html';
if(!['genesis-world/index.html','genesis-entry/index.html','genesis-world/index.html?study=continuous'].includes(entry))throw Error('GRAYBOX_PREVIEW_ENTRY 不是已知本地入口');
const url=`http://127.0.0.1:${port}/${entry}`;
function openPreview(){
  console.log(`\nGraybox 本地试玩：${url}\n只在这台电脑可访问。\n`);
  const command=process.platform==='darwin'?'open':process.platform==='win32'?'explorer.exe':'xdg-open';
  const browser=spawn(command,[url],{stdio:'ignore'});
  browser.on('error',()=>console.log('请将上面的地址粘贴到浏览器。'));
}
let running=false;
try{
  const response=await fetch(url,{signal:AbortSignal.timeout(1500)});
  const body=await response.text();
  if(!response.ok||!body.includes('id="world-view"')||!body.includes('src="app.js"'))throw Error('OCCUPIED');
  running=true;
}catch(e){if(e.message==='OCCUPIED'){console.error(`端口 ${port} 已有其他服务，请用 GRAYBOX_PORT 指定另一个端口。`);process.exit(1);}}
if(running){console.log('本地服务已在运行。');openPreview();}
else{
  console.log('正在启动本地预览。请保持此终端打开，按 Control+C 停止。');
  const child=spawn(process.execPath,['graybox-mvp/server.mjs'],{cwd:root,env:{...process.env,GRAYBOX_PORT:String(port)},stdio:['inherit','pipe','inherit']});
  let opened=false;
  child.stdout.on('data',chunk=>{process.stdout.write(chunk);if(!opened&&chunk.toString().includes('Graybox:')){opened=true;openPreview();}});
  child.on('error',e=>{console.error(e.message);process.exitCode=1;});
  child.on('exit',code=>{process.exitCode=code||0;});
  process.on('SIGINT',()=>child.kill('SIGINT'));
  process.on('SIGTERM',()=>child.kill('SIGTERM'));
}
