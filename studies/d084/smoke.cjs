const vm=require('vm'),assert=require('assert')
let data={},els={},frame,time=0
function el(){return {setAttribute(){},style:{},children:[],getContext:()=>new Proxy({},{get:()=>()=>{}}),append(...children){this.children.push(...children)},replaceChildren(...children){this.children=children},prepend(){},showModal(){this.open=true},close(){this.open=false;this.onclose?.()},setPointerCapture(){},getBoundingClientRect(){return {x:0,y:0,width:500,height:250}},click(){this.onclick()}}}
const get=id=>els[id]??=el()
const original=require('fs').readFileSync('LivingArchive.html','utf8');function init(){
els={}
let src=original.split('<script>')[1].split('</script>')[0].replace(/new \w+\(\{canvas:\w+,antialias:!0\}\)/,'({setSize(){},setPixelRatio(){},render(s,c){c.updateMatrixWorld();}})')
const ctx={document:{getElementById:get,createElement:el},console,innerWidth:900,innerHeight:600,devicePixelRatio:1,localStorage:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v},requestAnimationFrame:f=>frame=f,setTimeout(){},clearTimeout(){}}
vm.runInNewContext(src,ctx)
}
function tick(n){while(n--)frame(time+=88)}
function click(id){get(id).click()}
init();click('begin');tick(1550);assert(get('log').open);assert.equal(get('counter').textContent,'0 / 31')
click('seal');let p=get('paper');p.onpointerdown({clientX:25,clientY:50});p.onpointermove({clientX:125,clientY:100});p.onpointerup();click('seal')
tick(199);let a=get('finds').children[31];assert(!a.hidden);a.click();assert(a.hidden);tick(2);assert(a.hidden);assert.equal(get('counter').textContent,'1 / 32');click('hold');tick(20);click('reverse');tick(15);console.log(get('stats').textContent);init();assert.equal(get('counter').textContent,'1 / 32');console.log('PASS',JSON.stringify(data).slice(0,220))
