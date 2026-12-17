// Build both public-compatible variants from the D085 source and copy them
// into the unified public entry. No generated HTML is hand-edited.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),crypto=require('crypto')
const here=__dirname
const repo=path.resolve(here,'../../..')
const stage=path.join(repo,'graybox-mvp/public/final/studies/living-archive')
fs.mkdirSync(stage,{recursive:true})
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const node=process.execPath
function build(args=[]){execFileSync(node,['integration/build.cjs',...args],{cwd:path.resolve(here,'..'),stdio:'inherit'})}
// Canonical two-file build.
build()
const normalHtml=path.join(here,'..','LivingArchive.html'),plan=path.join(here,'..','plan-data.js')
fs.copyFileSync(normalHtml,path.join(stage,'LivingArchive.html'))
fs.copyFileSync(plan,path.join(stage,'plan-data.js'))
// Standalone single-file build (then restore canonical two-file outputs at source).
build(['--standalone'])
fs.copyFileSync(normalHtml,path.join(stage,'LivingArchive.standalone.html'))
build()
// Author-facing sources & licenses page.
execFileSync(node,['integration/credits.cjs'],{cwd:path.resolve(here,'..'),stdio:'inherit'})
const manifest={
  builtFrom:'studies/d085',
  twoFile:{file:'LivingArchive.html',bytes:fs.statSync(path.join(stage,'LivingArchive.html')).size,sha256:sha(path.join(stage,'LivingArchive.html'))},
  planData:{file:'plan-data.js',bytes:fs.statSync(path.join(stage,'plan-data.js')).size,sha256:sha(path.join(stage,'plan-data.js'))},
  standalone:{file:'LivingArchive.standalone.html',bytes:fs.statSync(path.join(stage,'LivingArchive.standalone.html')).size,sha256:sha(path.join(stage,'LivingArchive.standalone.html'))}
}
fs.writeFileSync(path.join(stage,'build-manifest.json'),JSON.stringify(manifest,null,2)+'\n')
console.log(JSON.stringify(manifest,null,2))
