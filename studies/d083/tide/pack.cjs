const fs=require('fs')
const js=require('esbuild').buildSync({entryPoints:['voyage.js'],bundle:true,minify:true,format:'iife',write:false,legalComments:'inline'}).outputFiles[0].text
fs.writeFileSync('../FirstVoyage.html',fs.readFileSync('alpha.template','utf8').replace('/*SCENE*/',()=>fs.readFileSync('assets/tide.json','utf8')).replace('/*VOYAGE*/',()=>js.replaceAll('</script','<\\/script')))
