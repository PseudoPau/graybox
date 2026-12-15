const fs=require('fs'), assert=require('assert')
const read=fs.readFileSync
fs.readFileSync=function(path,...args){
 const s=read.call(fs,path,...args)
 return path==='archive.template'?s.replace('function frame(t){',`
 globalThis.probe={
  anchors(){return [streamRoute.params.inputs.imprint,paperThreads.length]},
  pos(){return pos},
  at(p){pos=p;run=pause=true;turn=p===5.84?-.5:0;speed=0},
  collect(){take(items.find(i=>i[0]==='A-010'))},
  state(){return [imprint,discFrame,streamRoute.params.inputs.disc,underdrawing().length]},
  finish(){ended=true;openBook();$('seal').click();strokes=[[[.1,.2],[.5,.4]]];$('seal').click()}
 }
 function frame(t){`):s
}
let html
const write=fs.writeFileSync
fs.writeFileSync=(path,...args)=>path==='LivingArchive.html'?html=args[0]:write(path,...args)
require('./integration/build.cjs')
fs.readFileSync=read;fs.writeFileSync=write

const header=read('smoke.cjs','utf8').split("init();click('begin')")[0].replace("require('fs').readFileSync('LivingArchive.html','utf8')","html")
new Function('require','html',header+`
init();const base0=probe.state()[3]
assert(base0>=20,'baseline manuscript needs composition without collection')
probe.at(5.84);tick(24)
assert(probe.state()[0]>.8)
probe.at(11);probe.collect();tick(15)
init();probe.at(14);tick(20)
const s=probe.state()
assert(probe.anchors()[0]>.75)
assert.equal(probe.anchors()[1],18)
assert(s[0]>.75&&s[2]===1&&s[3]>base0,'collected voyage must enrich the manuscript')
probe.at(5.84);tick(2);probe.at(14);tick(2)
tick(18)
assert.equal(probe.state()[2],s[2])
click('hold');click('speed');tick(130)
assert.equal(probe.pos(),17.86)
assert(!get('log').open)
click('reverse');click('speed');tick(235)
assert(probe.pos()<14&&probe.pos()>9)
assert(probe.state()[0]>.75)
assert(JSON.parse(data['graybooks.archive.1']).found['A-010'])
tick(400);assert.equal(probe.pos(),0)
click('hold');click('speed');tick(620)
assert.equal(probe.pos(),17.86)
probe.finish();click('library');click('reset');click('confirmReset')
init();tick(2)
assert.deepEqual(probe.state().slice(0,3),[0,0,0])
assert.equal(probe.state()[3],base0,'reset returns the baseline manuscript')
{
 const d=JSON.parse(data['graybooks.archive.1']).drawings[0]
 assert.equal(d.profile,'trace')
 assert(d.base.length>=20)
 assert.equal(d.lines.length,d.base.length+d.strokes.length)
 assert.equal(d.lines.length,s[3]+1)
}
console.log('PASS reload, return, projection, reset and sealed lines',s)
`)(require,html)
