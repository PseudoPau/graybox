const fs=require('fs'),read=x=>fs.readFileSync(x,'utf8')
const template=read('archive.template').replace('/*GROVE*/',()=>read('../d084/integration/grove.js')).replace('/*INSIDE*/',()=>read('integration/inside.js')+'\n'+read('integration/banks.js'))
const world=read('../d083/tide/voyage.js').split('function map()')[0]
 .replace('box(A,0,-1.72,0,35,.1,16)','')
 .replace('coast(0x215864,-3,.55)','')
 .replace('box(A,0,-1.75,0,32,.1,14)','')
const registry=JSON.parse(read('../d084/registry/dsh.json')).items
const imports=registry.map((e,i)=>'import {create as make'+i+'} from "../d084/'+e.entry+'"').join('\n')
const mods=registry.map((e,i)=>JSON.stringify(e.id)+':make'+i).join(',')
const plates=Object.fromEntries(['A-003','A-005','jungle','wheat','oak'].map(id=>[id,'data:image/jpeg;base64,'+fs.readFileSync('../d084/plates/'+id+'.jpg').toString('base64')]))
const plan="data:image/png;base64,"+fs.readFileSync("integration/plan.png").toString("base64")
const standalone=process.argv.includes('--standalone')
if(standalone)plates.plan=plan
else fs.writeFileSync('plan-data.js','globalThis.grayboxPlan='+JSON.stringify(plan)+';')
const loader=standalone?'':'<script src="./plan-data.js"></script>'
const src="import {createMembrane, stageParams} from './integration/membrane.js';\nimport {depositionAtPos, DEPOSIT_PALETTE} from './integration/deposition.js';\nimport {createStreamMembrane, nearestStreamPoint, nearestTearPoint, streamParams} from './integration/stream-membrane.js';\nimport {createUnderwaterWorks} from './integration/underwater.js';\nimport {createPaperFlocks} from './integration/life.js';\nimport {underdrawingLines} from './integration/manuscript.js';\n"+'const works='+JSON.stringify(require(process.cwd()+'/integration/works.cjs'))+';const plates='+JSON.stringify(plates)+';\n'+imports+'\nconst factories={'+mods+'}, registry='+JSON.stringify(registry)+';\n'+world+'\n'+template.split('/*ENGINE*/')[1].split('</script>')[0]
const code=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},nodePaths:require('module').globalPaths,bundle:true,write:false,minify:true,legalComments:'inline'}).outputFiles[0].text
fs.writeFileSync('LivingArchive.html',template.split('/*ENGINE*/')[0].replace('<script>',loader+'<script>').replace('/*ROOM*/',()=>read('../d083/tide/assets/tide.json'))+code.replaceAll('</script','<\\/script')+'</script></html>')
