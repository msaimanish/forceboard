const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')
test('graph traversal starts at the selected vertex and visits each vertex once',()=>{
 const elements={}
 const getElementById=id=>elements[id]??={getContext:()=>({})}
 class Observer{observe(){}}
 const context={document:{getElementById},ResizeObserver:Observer,MutationObserver:Observer,clearInterval}
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/graph.js'),'utf8'),context)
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
