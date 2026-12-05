import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [action,id]=process.argv.slice(2),base=process.env.GRAYBOX_FINAL_URL||`http://127.0.0.1:${process.env.GRAYBOX_FINAL_PORT||4350}`;
if(!['list','approve','reject'].includes(action)||action!=='list'&&!/^[a-f0-9]{24}$/.test(id||'')){console.error('Usage: node scripts/moderate-final.mjs list | approve ID | reject ID');process.exit(1);}
try{
 const token=process.env.GRAYBOX_MODERATION_TOKEN||(await fs.readFile(path.join(process.env.GRAYBOX_DATA_DIR||path.join(root,'runtime-work/final-ledger'),'.moderation-key'),'utf8')).trim();
 const response=await fetch(`${base}/api/graybox/moderation${action==='list'?'':'/'+id}`,{method:action==='list'?'GET':'POST',headers:{Authorization:`Bearer ${token}`,...(action==='list'?{}:{'Content-Type':'application/json'})},...(action==='list'?{}:{body:JSON.stringify({status:action==='approve'?'approved':'rejected'})})});
 const body=await response.json();if(!response.ok)throw new Error(body.error||'审核请求失败');
 console.log(JSON.stringify(body,null,2));
}catch(error){console.error(`Moderation: ${error.message}`);process.exitCode=1;}
