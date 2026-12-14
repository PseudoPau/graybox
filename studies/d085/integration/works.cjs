// Keep original library files untouched. Downsample transparent runtime maps only.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process')
const works={},tmp=fs.mkdtempSync(path.join(require('os').tmpdir(),'river-'))
// Runtime key -> [workId, partId or 0]. Pages are kept as material; cutouts are transparent.
const selected={
 cloud:['constable-cloud',0],storm:['hokusai-storm-fuji',0],red:['hokusai-red-fuji-met',0],
 cliff:['shitao-cliff',0],maple:['kano-waterfall-maple',0],bridge:['wright-aqueduct',0],
 masonry:['wright-ruins',0],wave:['hokusai-wave',0],pool:['helena-water',0],
 disc:['kandinsky-composition8',0],proun:['lissitzky-proun93',0],falls:['eisen-kegon',0],
 // P03/P04: drawings, architectural cutouts and instruments now in the runtime.
 ruskin:['ruskin-loggia-page','ruskin-loggia-page-cutout'],
 serlio:['serlio-portal-page','serlio-portal-page-cutout'],
 vitruvius:['vitruvius-arch-page','vitruvius-arch-page-cutout'],
 camera:['camera-obscura',0],claude:['claude-glass',0],
 durer:['durer-perspective-page','durer-perspective-page-page'],
 palladio:['palladio-villa-page','palladio-villa-page-page'],
 piranesi:['piranesi-pompeii-view-page','piranesi-pompeii-view-page-page'],
 fisheye:['fisheye-hall-page','fisheye-hall-page-page']
}
try{
 for(const [key,spec] of Object.entries(selected)){
  const [id,partSpec]=spec
  const folder='library/'+id+'/',w=JSON.parse(fs.readFileSync(folder+'work.json'))
  const part=partSpec?w.parts.find(p=>p.id===partSpec)||w.parts[0]:w.parts[0]
  const file=folder+part.file,out=path.join(tmp,key+'.png')
  const page=part.usage==='material'||/-page$/.test(part.file)
  const size=page?760:['cloud','red','storm','bridge','ruskin','serlio'].includes(key)?640:520
  if(process.platform==='darwin')execFileSync('sips',['-Z',String(size),file,'--out',out])
  else execFileSync('convert',[file,'-resize',size+'x'+size+'>',out])
  const {credit,source,license,rights}=w
  works[key]={credit,source,license,rights,part:part.id,url:'data:image/png;base64,'+fs.readFileSync(out).toString('base64')}
 }
}finally{fs.rmSync(tmp,{recursive:true})}
module.exports=works
