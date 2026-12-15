const vm=require('vm'),assert=require('assert')
let prints=0,data={},els={},frame,time=0
function el(){return {naturalWidth:1536,setAttribute(){},style:{},children:[],getContext:()=>new Proxy({},{get:(_,k)=>(s)=>{if(k==="fillText"&&s==="Nº 01")prints++}}),append(...children){this.children.push(...children)},replaceChildren(...children){this.children=children},prepend(){},showModal(){this.open=true},close(){this.open=false;this.onclose?.()},setPointerCapture(){},getBoundingClientRect(){return {x:0,y:0,width:500,height:250}},click(){this.onclick()}}}
const get=id=>els[id]??=el()
require('./plan-data.js')
const original=require('fs').readFileSync('LivingArchive.html','utf8');function init(){
els={}
let src=original.split('<script>')[1].split('</script>')[0].replace(/new [\w$]+\(\{canvas:[\w$]+,antialias:!0\}\)/,'({setSize(){},setPixelRatio(){},render(s,c){c.updateMatrixWorld();}})')
const ctx={document:{getElementById:get,createElement:el},console,innerWidth:900,innerHeight:600,devicePixelRatio:1,localStorage:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v},requestAnimationFrame:f=>frame=f,setTimeout(){},clearTimeout(){}}
vm.compileFunction(src,Object.keys(ctx))(...Object.values(ctx))
}
function tick(n){while(n--)frame(time+=88)}
function click(id){get(id).click()}
init();click('begin');tick(1550);assert(get("hold").hidden&&get("speed").hidden);assert(!get('log').open);click('speed');tick(4);assert(!get('log').open);click('begin');assert(get('log').open);assert.equal(get('counter').textContent,'0 / 36')
click('seal');let p=get('paper');p.onpointerdown({clientX:25,clientY:50});p.onpointermove({clientX:125,clientY:100});p.onpointerup();click('seal')
assert(prints>0,'missing overprint on reseal');prints=0;tick(199);let a=get('finds').children[36];assert(!a.hidden);a.click();assert(a.hidden);tick(2);assert(a.hidden);assert.equal(get('counter').textContent,'1 / 37');click('hold');tick(20);click('reverse');tick(15);assert(get('stats').textContent.includes('◀'));click('hold');tick(12);assert(get('stats').textContent.includes('悬停'));click('hold');tick(8);assert(get('stats').textContent.includes('◀'));click('reverse');tick(14);assert(get('stats').textContent.includes('▶'));init();assert(prints>0,'missing overprint on reload');assert.equal(get('counter').textContent,'1 / 37');console.log('PASS',JSON.stringify(data).slice(0,220))
click('library');click('reset');click('confirmReset');init()
assert.equal(get('counter').textContent,'0 / 37')
const retained=JSON.parse(data['graybooks.archive.1'])
assert.equal(retained.run,2);assert.equal(retained.drawings[0].id,'H-001')
console.log('PASS preserved manuscript')
// New maquettes retain the same catalogue positions and IDs as the old drawings.
data={};init();click('begin')
const studiesAt=[2,3,4],ids=['C-002','B-002','A-001']
for(let n=0;n<660&&studiesAt.length;n++){
 tick(1)
 const b=get('finds').children[studiesAt[0]]
 if(!b.hidden){b.click();tick(1);assert(b.hidden);studiesAt.shift()}
}
assert.equal(studiesAt.length,0)
init()
assert.equal(get('counter').textContent,'3 / 36')
assert.deepEqual(Object.keys(JSON.parse(data['graybooks.archive.1']).found),ids)
console.log('PASS valley finds')

click('library');click('reset');click('cancelReset');assert.equal(get('counter').textContent,'3 / 36')
click('reset');click('confirmReset');tick(1);assert.equal(get('counter').textContent,'0 / 36');assert(!get('log').open);init();assert.equal(get('counter').textContent,'0 / 36')
console.log('PASS manual ending and reset')



const template=require('fs').readFileSync('archive.template','utf8')
const nav=template.slice(template.indexOf('const heldDirections='),template.indexOf('canvas.onwheel='))
const input={book:{open:false},$:get,rate:1,fly:v=>input.rate=v}
vm.runInNewContext(nav,input)
const keyEvent=key=>({key,preventDefault(){}})
input.onkeydown(keyEvent('w'))
input.onkeydown(keyEvent('s'))
assert.equal(input.rate,-3)
input.onkeyup(keyEvent('s'))
assert.equal(input.rate,3)
input.onblur()
assert.equal(input.rate,1)
console.log('PASS overlapping directions and blur')

const motion=template.slice(template.indexOf('const damping=coasting'),template.indexOf('if(pos===0&&speed'))
const advance=new Function('state','dt','smooth','let {pos,speed,rate,coasting}=state,limit=18,pause=false;'+motion+';return {pos,speed,rate,coasting,pause}')
function simulate(hz,rate){
 let state={pos:5,speed:3,rate,coasting:rate===0}
 for(let i=0;i<hz&&!state.pause;i++)state=advance(state,1/hz,()=>1)
 return state
}
for(const rate of [0,-3]){
 const reference=simulate(120,rate)
 assert(rate===0?reference.pause&&reference.pos>5:reference.pos<5)
 for(const hz of [12,30,60])assert(Math.abs(simulate(hz,rate).pos-reference.pos)<.0002)
}
console.log('PASS braking and reversal at 12/30/60/120 Hz')

const observe=vm.runInNewContext('('+template.slice(template.indexOf('function observeBridge'),template.indexOf('let imprint='))+')')
let mark86=0
for(const p of [5.4,5.84,6.1,5.84])mark86=observe(mark86,p,-.5,0,1,.08)
assert.equal(mark86,0)
for(let i=0;i<30;i++)mark86=observe(mark86,5.84,-.5,0,0,.08)
assert(mark86>.95)
for(const p of [7,11,15,11,6,5.84])assert.equal(observe(mark86,p,0,0,-1,.08),mark86)
console.log('PASS paused observation and retracing')
