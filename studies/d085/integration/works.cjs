// Keep original library files untouched. Downsample transparent runtime maps only.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process')
const works={},tmp=fs.mkdtempSync(path.join(require('os').tmpdir(),'river-'))
const selected={
 cloud:'constable-cloud',storm:'hokusai-storm-fuji',red:'hokusai-red-fuji-met',
 cliff:'shitao-cliff',maple:'kano-waterfall-maple',bridge:'wright-aqueduct',
 masonry:'wright-ruins',wave:'hokusai-wave',pool:'helena-water',
 disc:'kandinsky-composition8',proun:'lissitzky-proun93',falls:'eisen-kegon'
}
try{
 for(const [key,id] of Object.entries(selected)){
  const folder='library/'+id+'/',w=JSON.parse(fs.readFileSync(folder+'work.json'))
  const file=folder+w.parts[0].file,out=path.join(tmp,key+'.png')
  const size=['cloud','red','storm','bridge'].includes(key)?860:560
  if(process.platform==='darwin')execFileSync('sips',['-Z',String(size),file,'--out',out])
  else execFileSync('convert',[file,'-resize',size+'x'+size+'>',out])
  const {credit,source,license,rights}=w
  works[key]={credit,source,license,rights,url:'data:image/png;base64,'+fs.readFileSync(out).toString('base64')}
 }
}finally{fs.rmSync(tmp,{recursive:true})}
module.exports=works
