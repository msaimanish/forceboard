const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')
function setup(){
 const elements={}
 const getElementById=id=>elements[id]??={getContext:()=>({}),setAttribute(){},style:{},addEventListener(){},querySelector:()=>null}
 class Observer{observe(){}}
 let pulse,now=0
 const context={store:{},setInterval:fn=>{pulse=fn;return 1},document:{getElementById,addEventListener(){},querySelector:()=>null},ResizeObserver:Observer,MutationObserver:Observer,IntersectionObserver:Observer,clearInterval,performance:{now:()=>now},
  requestAnimationFrame:()=>1,view:{structure:'graph',graphic:true,spin:true},matchMedia:()=>({addEventListener(){}})}
 context.window=context
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/graph.js'),'utf8'),context)
 return {elements,configure:context.configureStructure,advance(ms){for(let i=0;i<ms;i+=100){now+=100;pulse()}}}
}
test('graph traversal visits every vertex once from any start',()=>{
 const {elements}=setup()
 for(const algorithm of ['BFS','DFS']){
  elements.algorithm.value=algorithm
  for(let start=1;start<=9;start++){
   elements.network.onkeydown({key:String(start)})
   for(let i=0;i<9;i++)elements.step.onclick()
   const route=elements.route.textContent.split(' → ').map(Number)
   assert.equal(route[0],start)
   assert.equal(new Set(route).size,9)
   if(start===1)assert.deepEqual(route.slice(0,3),algorithm==='BFS'?[1,2,3]:[1,2,4])
  }
 }
})
test('binary tree sequences and heap swaps',()=>{
 const {elements,configure}=setup()
 configure({structure:'tree'})
 for(const [alg,want] of Object.entries({
  Inorder:'1234567',Preorder:'4213657',Postorder:'1325764','Level order':'4261357'
 })){
  elements.algorithm.value=alg
  elements.algorithm.onchange()
  for(let i=0;i<7;i++)elements.step.onclick()
  assert.equal(elements.route.textContent.split(' → ').join(''),want)
 }
 configure({structure:'heap'})
 for(const alg of ['Min heap','Max heap']){
  elements.algorithm.value=alg
  elements.algorithm.onchange()
  let steps=0
  do {
   elements.step.onclick()
   assert.ok(++steps<=8)
  }while(elements.run.textContent!=='Replay')
  const heap=JSON.parse(elements.route.textContent.split(' · ')[1])
  for(let i=1;i<heap.length;i++){
   const parent=heap[Math.floor((i-1)/2)]
   assert.ok(alg==='Min heap'?parent<=heap[i]:parent>=heap[i])
  }
 }
})
test('stack, queue and linked list preserve their removal order',()=>{
 const {elements,configure}=setup()
 const route=()=>elements.route.textContent
 configure({structure:'stack'})
 elements.run.onclick()
 assert.equal(route(),'Top · 5 → 4 → 3 → 2 → 1')
 elements.step.onclick()
 assert.equal(route(),'Top · 4 → 3 → 2 → 1')
 configure({structure:'queue'})
 elements.run.onclick()
 elements.step.onclick()
 assert.equal(route(),'Front · 2 → 3 → 4 → 5')
 configure({structure:'list'})
 elements.reverse.onclick()
 elements.step.onclick()
 assert.equal(route(),'Head · 3 → 2 → 1')
 for(let i=0;i<3;i++)elements.step.onclick()
 assert.equal(route(),'Empty')
 assert.equal(elements.step.disabled,true)
 configure({structure:'tree'})
 assert.equal(elements.step.disabled,false)
})
test('dashboard selection wraps, cycles and respects pause and step back',()=>{
 const {elements,advance}=setup()
 elements.prevStructure.onclick()
 assert.equal(elements.quickStructure.value,'list')
 elements.nextStructure.onclick()
 assert.equal(elements.quickStructure.value,'graph')
 elements.cycle.value='10'
 elements.cycle.onchange()
 advance(10200)
 assert.equal(elements.quickStructure.value,'tree')
 elements.step.onclick()
 elements.step.onclick()
 assert.equal(elements.route.textContent,'1 → 2')
 elements.undo.onclick()
 assert.equal(elements.route.textContent,'1')
 advance(10000)
 assert.equal(elements.quickStructure.value,'tree')
 advance(5000)
 assert.equal(elements.quickStructure.value,'heap')
 elements.cycle.value='0'
 elements.cycle.onchange()
 advance(65000)
 assert.equal(elements.quickStructure.value,'heap')
})
