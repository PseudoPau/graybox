const fs=require('fs'),read=x=>fs.readFileSync(x,'utf8')
const template=read('integration/review.template')
const world=read('../d083/tide/voyage.js').split('function map()')[0]
const registry=JSON.parse(read('registry/dsh.json')).items
const imports=registry.map((e,i)=>'import {create as make'+i+'} from "./'+e.entry+'"').join('\n')
const mods=registry.map((e,i)=>JSON.stringify(e.id)+':make'+i).join(',')
const plates=Object.fromEntries(['A-003','A-005'].map(id=>[id,'data:image/jpeg;base64,'+fs.readFileSync('plates/'+id+'.jpg').toString('base64')]))
const src='const plates='+JSON.stringify(plates)+';\n'+imports+'\nconst factories={'+mods+'}, registry='+JSON.stringify(registry)+';\n'+world+'\n'+template.split('/*ENGINE*/')[1].split('</script>')[0]
const code=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},nodePaths:require('module').globalPaths,bundle:true,write:false,minify:true,legalComments:'inline'}).outputFiles[0].text
fs.writeFileSync('B04.html',template.split('/*ENGINE*/')[0].replace('/*ROOM*/',()=>read('../d083/tide/assets/tide.json'))+code.replaceAll('</script','<\\/script')+'</script></html>')
