import fs from 'node:fs/promises';
import path from 'node:path';
import {randomBytes,createHmac,timingSafeEqual} from 'node:crypto';

class LedgerError extends Error{constructor(status,message){super(message);this.status=status;}}
const reject=(status,message)=>{throw new LedgerError(status,message);};
const publicMessage=({id,signature,message,createdAt})=>({id,signature,message,createdAt});
export async function createLedger({directory,secret,now=Date.now}={}){
  if(!directory)throw new Error('Ledger needs a persistent directory outside public.');
  await fs.mkdir(directory,{recursive:true,mode:0o700});
  if(!secret){const key=path.join(directory,'.moderation-key');try{await fs.writeFile(key,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}secret=(await fs.readFile(key,'utf8')).trim();}
  if(secret.length<32)throw new Error('Moderation secret must be at least 32 characters.');
  const file=path.join(directory,'messages.json');let records=[];
  try{const data=JSON.parse(await fs.readFile(file,'utf8'));if(data.version!==1||!Array.isArray(data.messages))throw new Error('Invalid ledger format');records=data.messages;}catch(error){if(error.code!=='ENOENT')throw error;}
  const hash=value=>createHmac('sha256',secret).update(value).digest('hex');
  const equal=(a,b)=>{const aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb);};
  let queue=Promise.resolve();
  function transaction(change){const result=queue.then(async()=>{const next=records.map(r=>({...r})),value=change(next);const temp=`${file}.${randomBytes(6).toString('hex')}.tmp`;try{await fs.writeFile(temp,JSON.stringify({version:1,messages:next},null,2),{mode:0o600});await fs.rename(temp,file);}catch(error){await fs.unlink(temp).catch(()=>{});throw error;}records=next;return value;});queue=result.catch(()=>{});return result;}
  function authenticate(token){if(typeof token!=='string'||!equal(token,secret))reject(401,'需要审核权限。');}
  function challenge(client){const payload=Buffer.from(JSON.stringify({time:now(),nonce:randomBytes(16).toString('hex'),client:hash(client)})).toString('base64url');return `${payload}.${hash(payload)}`;}
  function verify(token,client){if(typeof token!=='string'||token.length>600)reject(400,'请重新打开留言处后重试。');const [payload,signature,...rest]=token.split('.');if(rest.length||!signature||!equal(signature,hash(payload)))reject(400,'请重新打开留言处后重试。');let data;try{data=JSON.parse(Buffer.from(payload,'base64url').toString('utf8'));}catch{reject(400,'请重新打开留言处后重试。');}const age=now()-data.time;if(data.client!==hash(client)||!Number.isFinite(age)||age<2000||age>1800000)reject(400,'请停留片刻后提交；若页面已打开较久，请重新打开留言处。');}
  async function submit(input,client){
    if(!input||typeof input!=='object'||Array.isArray(input)||input.website)reject(400,'无法接收这条留言。');
    const {signature,message,token}=input;
    if(typeof signature!=='string'||typeof message!=='string')reject(400,'请填写署名与留言。');
    const name=signature.trim(),body=message.trim();
    if(!name||name.length>40||!body||body.length>800||/[\x00-\x08\x0b-\x1f\x7f]/.test(name+body))reject(400,'署名限 1–40 字，留言限 1–800 字。');
    if((body.match(/https?:\/\/|www\./gi)||[]).length>1)reject(400,'留言最多包含一个链接。');
    verify(token,client);const clientHash=hash(client),tokenHash=hash(token),timestamp=now();
    return transaction(next=>{
      const recent=next.filter(r=>r.clientHash===clientHash&&timestamp-Date.parse(r.createdAt)<86400000);
      if(next.some(r=>r.tokenHash===tokenHash)||recent.some(r=>timestamp-Date.parse(r.createdAt)<60000)||recent.length>=6)reject(429,'提交过于频繁。请稍后再试。');
      if(next.length>=10000)reject(503,'留言处暂时已满，请稍后再来。');
      const record={id:randomBytes(12).toString('hex'),signature:name,message:body,createdAt:new Date(timestamp).toISOString(),status:'pending',clientHash,tokenHash};next.push(record);return {id:record.id,status:'pending'};
    });
  }
  return {challenge,submit,list(){return records.filter(r=>r.status==='approved').slice(-50).reverse().map(publicMessage);},pending(token){authenticate(token);return records.filter(r=>r.status==='pending').map(publicMessage);},moderate(token,id,status){authenticate(token);if(!['approved','rejected'].includes(status))reject(400,'无效审核状态。');return transaction(next=>{const r=next.find(r=>r.id===id);if(!r)reject(404,'留言不存在。');r.status=status;return {id,status};});}};
}

export async function handleLedger(req,res,{pathname,ledger,origin,client}){
  const send=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body));};
  async function json(){if(!req.headers['content-type']?.startsWith('application/json'))reject(415,'请使用 JSON 提交。');let size=0,chunks=[];for await(const chunk of req){size+=chunk.length;if(size>8192)reject(413,'留言内容过长。');chunks.push(chunk);}try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{reject(400,'提交格式无效。');}}
  try{
    const api='/api/graybox/ledger',admin='/api/graybox/moderation';
    if(pathname===api&&req.method==='GET'){send(200,{available:true,messages:ledger.list(),moderation:'review',maxLength:800});return;}
    if(pathname===`${api}/challenge`&&req.method==='GET'){send(200,{token:ledger.challenge(client)});return;}
    if(pathname===api&&req.method==='POST'){
      if(req.headers.origin!==origin)reject(403,'来源不受支持。');const result=await ledger.submit(await json(),client);send(202,result);return;
    }
    const token=req.headers.authorization?.replace(/^Bearer /,'');
    if(pathname===admin&&req.method==='GET'){send(200,{messages:ledger.pending(token)});return;}
    if(pathname.startsWith(admin+'/')&&req.method==='POST'){const {status}=await json();send(200,await ledger.moderate(token,pathname.slice(admin.length+1),status));return;}
    reject(405,'此方法不受支持。');
  }catch(error){send(error.status||500,{error:error.status?error.message:'留言服务暂时不可用。'});if(!error.status)console.error('Ledger storage operation failed:',error.code||error.name);}
}
