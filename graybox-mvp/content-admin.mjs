import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';

const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const fail=(status,message)=>Object.assign(new Error(message),{status});
const read=file=>fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
const atomic=(file,text)=>{const temp=file+'.'+crypto.randomUUID()+'.tmp';try{fs.writeFileSync(temp,text);fs.renameSync(temp,file);}finally{if(fs.existsSync(temp))fs.unlinkSync(temp);}};
const field=(value,label,max=300)=>{if(typeof value!=='string'||!value.trim()||value.length>max)throw fail(400,`${label}为空或过长。`);return value.trim();};

export function createContentAdmin({root,workspace=path.dirname(root),build}={}){
  const source=path.join(workspace,'texts','graybox'),preface=path.join(source,'00-preface.md');
  const script=path.join(root,'scripts','build-exhibition-content.py'),output=path.join(root,'public','exhibition','content.json');
  const backups=path.join(root,'data','text-backups');
  let saving=false;
  function filenames(){const tuple=/CHAPTER_FILES\s*=\s*\(([\s\S]*?)\)/.exec(read(script));if(!tuple)throw fail(500,'未找到正文文件目录。');return [...tuple[1].matchAll(/"([^"/\\]+\.md)"/g)].map(m=>m[1]);}
  function snapshot(){
    const names=filenames(),directory=read(preface),lines=directory.split(/\r?\n/),entries=[];let group='';
    for(let i=0;i<lines.length;i++){if(lines[i].startsWith('### '))group=lines[i].slice(4);const match=/^#### (\d\d) · (.+)$/.exec(lines[i]);if(match){const question=lines.slice(i+1).find(l=>l.trim())||'';entries.push({title:match[2],group,question:question.trim()});}}
    if(entries.length!==names.length)throw fail(500,'目录与正文数量不一致，暂不能编辑。');
    const chapters=names.map((filename,i)=>{const markdown=read(path.join(source,filename)),heading=/^# ([^\r\n]+)\r?\n/.exec(markdown);if(!heading)throw fail(500,'正文缺少标题。');return {id:filename,...entries[i],heading:heading[1],body:markdown.slice(heading[0].length).trim(),markdown};});
    const revision=hash(JSON.stringify([directory,...chapters.map(c=>c.markdown),fs.existsSync(output)?hash(fs.readFileSync(output)):null]));
    return {revision,chapters,directory};
  }
  function publicSnapshot(){const {revision,chapters}=snapshot();return {revision,chapters};}
  function save(body){
    if(saving)throw fail(409,'已有保存正在进行，请稍后再试。');saving=true;
    try{
      const current=snapshot();if(body.revision!==current.revision)throw fail(409,'原稿已在别处更新。你的输入仍保留，请下载草稿后重新载入对照。');
      const chapter=current.chapters.find(c=>c.id===body.id);if(!chapter)throw fail(404,'文章不存在。');
      const title=field(body.title,'标题'),question=field(body.question,'问题',1000),group=field(body.group,'分组'),text=field(body.body,'正文',250000);
      if([title,question,group].some(s=>/[\r\n]/.test(s)))throw fail(400,'标题、问题和分组需各为一行。');
      if(/^# /m.test(text))throw fail(400,'正文中请使用二级标题（##），文章标题在上方单独编辑。');
      const chapterPath=path.join(source,chapter.id),heading=title===chapter.title?chapter.heading:title;
      const nextMarkdown=`# ${heading}\n\n${text}\n`;
      const entries=current.chapters.map(c=>c.id===chapter.id?{...c,title,question,group}:c);
      let previousGroup=null;const blocks=entries.map((c,i)=>{let b='';if(c.group!==previousGroup){b=`### ${c.group}\n\n`;previousGroup=c.group;}return b+`#### ${String(i+1).padStart(2,'0')} · ${c.title}\n\n${c.question}`;});
      const prefix=current.directory.split(/^### /m)[0].trimEnd(),nextDirectory=prefix+'\n\n'+blocks.join('\n\n')+'\n';
      const backup=path.join(backups,new Date().toISOString().replace(/[:.]/g,'-')+'-'+crypto.randomUUID());fs.mkdirSync(backup,{recursive:true});
      const originalDirectory=fs.readFileSync(preface),originalArticle=fs.readFileSync(chapterPath);
      fs.writeFileSync(path.join(backup,'00-preface.md'),originalDirectory);fs.writeFileSync(path.join(backup,chapter.id),originalArticle);
      const oldOutput=fs.existsSync(output)?fs.readFileSync(output):null;if(oldOutput)fs.writeFileSync(path.join(backup,'content.json'),oldOutput);
      fs.writeFileSync(path.join(backup,'attempt.json'),JSON.stringify({id:chapter.id,title,question,group,body:text},null,2));
      if(snapshot().revision!==current.revision)throw fail(409,'原稿刚刚发生变化，本次未覆盖；请重新载入。');
      try{
        atomic(preface,nextDirectory);atomic(chapterPath,nextMarkdown);
        if(build)build();else{const python=process.env.GRAYBOX_PYTHON||(process.platform==='win32'?'python':'python3');const result=spawnSync(python,[script],{cwd:root,encoding:'utf8',windowsHide:true,timeout:30000});if(result.error){const error=new Error(result.error.code==='ENOENT'?'未找到 Python 3':'build failed');error.code=result.error.code==='ENOENT'?'PYTHON_MISSING':'BUILD_FAILED';throw error;}if(result.status!==0)throw new Error('build failed');}
        const generated=JSON.parse(read(output));const index=entries.findIndex(c=>c.id===chapter.id);if(generated.chapters?.[index]?.title!==title)throw new Error('output mismatch');
      }catch(error){
        // Restore only our writes; never overwrite a file changed externally during build.
        if(read(preface)===nextDirectory)atomic(preface,originalDirectory);
        if(read(chapterPath)===nextMarkdown)atomic(chapterPath,originalArticle);
        if(oldOutput)atomic(output,oldOutput);else if(fs.existsSync(output))fs.unlinkSync(output);
        throw fail(422,error?.code==='PYTHON_MISSING'?'未能运行正文构建脚本：需要 Python 3，或用 GRAYBOX_PYTHON 指定解释器。已恢复保存前的原稿。':'展示内容生成失败，已恢复保存前的原稿。你的输入保留，尝试稿也已备份。请检查正文中的链接或图片格式。');
      }
      return {...publicSnapshot(),savedId:chapter.id,message:'原稿与展厅正文已同步保存。'};
    }finally{saving=false;}
  }
  async function handle(req,res,pathname){
    if(pathname!=='/api/content-admin')return false;
    const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
    try{
      const remote=req.socket?.remoteAddress,host=req.headers.host||'';
      if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote)||! /^(127\.0\.0\.1|localhost):\d+$/.test(host))throw fail(403,'内容编辑仅限本机。');
      if(req.method==='GET'){send(200,publicSnapshot());return true;}
      if(req.method!=='POST')throw fail(405,'不支持此操作。');
      if(req.headers.origin!==`http://${host}`||req.headers['sec-fetch-site']==='cross-site')throw fail(403,'请从本机内容编辑页保存。');
      if(!String(req.headers['content-type']||'').startsWith('application/json'))throw fail(415,'保存格式不正确。');
      const chunks=[];let length=0;for await(const chunk of req){length+=chunk.length;if(length>1500000)throw fail(413,'文章过长。');chunks.push(chunk);}
      let body;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw fail(400,'保存内容格式不正确。');}if(!body||typeof body!=='object'||Array.isArray(body))throw fail(400,'保存内容格式不正确。');
      send(200,save(body));
    }catch(error){send(error.status||500,{error:error.status?error.message:'无法读取或保存原稿。当前输入仍保留。'});}
    return true;
  }
  return {handle,snapshot:publicSnapshot,save};
}
