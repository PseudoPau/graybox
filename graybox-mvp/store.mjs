import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const FIELDS=['title','statement','interactionHtml'];
export class HttpError extends Error { constructor(status,message){super(message);this.status=status;} }
export function requireString(value,name,max=10000,min=0){if(typeof value!=='string'||value.length>max||value.trim().length<min)throw new HttpError(400,`${name} 格式不正确或长度超出范围。`);return value;}
export function checkRevision(project,revision){if(!Number.isInteger(revision)||revision!==project.revision)throw new HttpError(409,'项目已更新，请刷新当前状态后再试。');}
export function validateScope(scope){if(!Array.isArray(scope)||!scope.length||scope.length>3||new Set(scope).size!==scope.length||scope.some(s=>!FIELDS.includes(s)))throw new HttpError(400,'请选择有效的修改范围。');return [...scope];}
export function validateResult(value,allowedIds){
  if(!value||typeof value!=='object'||!value.artifact||typeof value.artifact!=='object')throw new HttpError(502,'模型未返回有效作品结构。');
  const artifact={title:requireString(value.artifact.title,'标题',300,1),statement:requireString(value.artifact.statement,'说明',15000),interactionHtml:requireString(value.artifact.interactionHtml,'互动内容',150000,1)};
  const assumption=requireString(value.assumption,'工作假设',5000,1),message=requireString(value.message,'修改说明',5000);
  if(!Array.isArray(value.usedMaterialIds)||value.usedMaterialIds.some(id=>typeof id!=='string'||!allowedIds.includes(id)))throw new HttpError(502,'模型引用了本轮未提供的材料，候选未保存。');
  return {artifact,assumption,message,usedMaterialIds:[...new Set(value.usedMaterialIds)]};
}
export function mergeArtifact(base,proposal,scope){const result={...base};for(const field of validateScope(scope))result[field]=proposal[field];return result;}
export function validateImage(dataUrl){
  if(typeof dataUrl!=='string')throw new HttpError(400,'图片格式无效。');
  const m=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if(!m)throw new HttpError(400,'仅支持 PNG、JPEG 或 WebP 图片。');
  const bytes=Buffer.from(m[2],'base64');if(bytes.length>5*1024*1024||bytes.length<12)throw new HttpError(400,'图片需小于 5 MB。');
  const okay=m[1]==='png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):m[1]==='jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
  if(!okay)throw new HttpError(400,'图片内容与声明格式不一致。');return {bytes,ext:m[1]==='jpeg'?'jpg':m[1],mime:'image/'+m[1]};
}
export function createStore(root){
  const dataDir=path.join(root,'data');fs.mkdirSync(dataDir,{recursive:true});const file=path.join(dataDir,'project.json');
  let project=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):JSON.parse(fs.readFileSync(path.join(root,'seed.json'),'utf8'));
  if(!project||!Number.isInteger(project.revision)||!Array.isArray(project.materials)||!Array.isArray(project.versions)||!project.versions.some(v=>v.id===project.currentId))throw new Error('项目存储损坏；原文件保留，请检查 data/project.json。');
  project.candidateId??=null;
  function persist(next){const tmp=file+'.'+crypto.randomUUID()+'.tmp';fs.writeFileSync(tmp,JSON.stringify(next,null,2));try{fs.renameSync(tmp,file)}catch(e){fs.rmSync(tmp,{force:true});throw e;}}
  if(project.activeJob?.status==='running'){project.activeJob.status='failed';project.activeJob.error='服务已重启，本轮执行中断；当前版本未改变。';project.revision++;}
  persist(project);
  return {get(){return structuredClone(project)},mutate(fn){const next=structuredClone(project);fn(next);next.revision=project.revision+1;next.events=next.events.slice(-500);persist(next);project=next;return structuredClone(project)},file,dataDir};
}
export function event(project,type,detail){project.events.push({id:crypto.randomUUID(),at:new Date().toISOString(),type,...detail});}
