import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {Readable} from 'node:stream';
import {createContentAdmin} from '../content-admin.mjs';

const workspace=fs.mkdtempSync(path.join(os.tmpdir(),'graybox-content-test-')),root=path.join(workspace,'app'),source=path.join(workspace,'texts','graybox'),output=path.join(root,'public','exhibition','content.json');
for(const folder of [source,path.join(root,'scripts'),path.dirname(output)])fs.mkdirSync(folder,{recursive:true});
fs.writeFileSync(path.join(root,'scripts','build-exhibition-content.py'),'CHAPTER_FILES = ("01-one.md", "02-two.md",)');
fs.writeFileSync(path.join(source,'00-preface.md'),'# Graybox\n\n## 目录\n\n### 原分组\n\n#### 01 · 第一篇\n\n问题一？\n\n#### 02 · 第二篇\n\n问题二？\n');
fs.writeFileSync(path.join(source,'01-one.md'),'# 原文章标题\n\n正文一。\n');fs.writeFileSync(path.join(source,'02-two.md'),'# 第二篇\n\n正文二。\n');
fs.writeFileSync(output,JSON.stringify({chapters:[{title:'第一篇'},{title:'第二篇'}]}));
let broken=false,builds=0;
const admin=createContentAdmin({root,workspace,build:()=>{builds++;fs.writeFileSync(output,'broken partial output');if(broken)throw Error('failed');const directory=fs.readFileSync(path.join(source,'00-preface.md'),'utf8');fs.writeFileSync(output,JSON.stringify({chapters:[...directory.matchAll(/^#### \d\d · (.+)$/gm)].map(m=>({title:m[1]}))}));}});
const original=admin.snapshot();let body={revision:original.revision,id:'01-one.md',title:'新标题',question:'新问题？',group:'新分组',body:'正文新内容。\n\n## 小标题\n\n继续论证。'};
const saved=admin.save(body);assert.notEqual(saved.revision,original.revision);assert.equal(saved.chapters[0].title,'新标题');assert.equal(saved.chapters[0].group,'新分组');assert.match(saved.chapters[0].markdown,/^# 新标题/);assert.equal(saved.chapters[1].markdown,original.chapters[1].markdown);assert.equal(JSON.parse(fs.readFileSync(output)).chapters[0].title,'新标题');assert.equal(builds,1);
assert.throws(()=>admin.save(body),e=>e.status===409);assert.equal(builds,1);
const priorDirectory=fs.readFileSync(path.join(source,'00-preface.md'),'utf8'),priorArticle=fs.readFileSync(path.join(source,'01-one.md'),'utf8'),priorOutput=fs.readFileSync(output,'utf8');broken=true;
assert.throws(()=>admin.save({...body,revision:saved.revision,body:'失败尝试。'}),e=>e.status===422);assert.equal(fs.readFileSync(path.join(source,'00-preface.md'),'utf8'),priorDirectory);assert.equal(fs.readFileSync(path.join(source,'01-one.md'),'utf8'),priorArticle);assert.equal(fs.readFileSync(output,'utf8'),priorOutput);assert.equal(admin.snapshot().revision,saved.revision);assert.equal(fs.readdirSync(path.join(root,'data','text-backups')).length,2);
assert.throws(()=>admin.save({...body,revision:saved.revision,id:'../../escape.md'}),e=>e.status===404);
fs.appendFileSync(path.join(source,'02-two.md'),'外部修改');assert.throws(()=>admin.save({...body,revision:saved.revision}),e=>e.status===409);
async function request({method='POST',host='127.0.0.1:4320',origin='http://127.0.0.1:4320',remoteAddress='127.0.0.1',payload={}}={}){const req=Readable.from([Buffer.from(JSON.stringify(payload))]);req.method=method;req.headers={host,origin,'content-type':'application/json'};req.socket={remoteAddress};let result;const res={writeHead(status){this.status=status;},end(text){result={status:this.status,body:JSON.parse(text)}}};await admin.handle(req,res,'/api/content-admin');return result;}
assert.equal((await request({origin:'https://evil.example'})).status,403);assert.equal((await request({remoteAddress:'192.168.1.3'})).status,403);assert.equal((await request({method:'GET'})).status,200);assert.equal((await request({payload:null})).status,400);
console.log('Content editor: save/build, revision conflicts, other text preservation, backup/rollback, path whitelist, local origin checks passed.');
// The entire target is the temporary fixture created by mkdtemp above.
assert.ok(workspace.startsWith(path.join(os.tmpdir(),'graybox-content-test-')));fs.rmSync(workspace,{recursive:true,force:true});
