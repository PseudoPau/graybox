const fs=require('fs'),path=require('path');
const esbuild=require('esbuild');
const root=__dirname;
const nodePaths=(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean);
const out=esbuild.buildSync({entryPoints:[path.join(root,'prototype.js')],bundle:true,format:'iife',minify:true,write:false,nodePaths,resolveExtensions:['.js','.mjs']});
const js=out.outputFiles[0].text;
const html=fs.readFileSync(path.join(root,'index.template.html'),'utf8').replace('/*BUNDLE*/',()=>js);
fs.writeFileSync(path.join(root,'index.html'),html);
console.log('wrote',path.join(root,'index.html'),html.length);
