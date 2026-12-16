// Perspective projection of a small undirected graph. Depth controls scale and paint order.
(()=>{
 const el=id=>document.getElementById(id)
 const canvas=el('network'),ctx=canvas.getContext('2d')
 const graphPoints=[[-147,-15,5],[-81,-59,-48],[-82,51,42],[-21,-10,70],[23,54,-49],[48,-55,5],[105,25,55],[147,-29,-43],[7,-6,-92]]
 const graphEdges=[[0,1],[0,2],[1,3],[1,8],[2,3],[2,4],[3,5],[3,6],[4,6],[4,8],[5,7],[5,8],[6,7],[7,8]]
 const adj=graphPoints.map((_,i)=>graphEdges.filter(e=>e.includes(i)).map(([a,b])=>i===a?b:a).sort((a,b)=>a-b))
 const treePoints=[[0,-65,0],[-83,-6,-16],[83,-6,16],[-130,59,18],[-39,59,-18],[39,59,-18],[130,59,18]]
 const treeEdges=treePoints.slice(1).map((_,i)=>[Math.floor(i/2),i+1])
 const modes={
  trie:{title:'Trie',algorithms:['CAT','CAR','DOG','DOT','CA','CAP'],demo:trieDemo},
  segment:{title:'Segment tree',algorithms:['Sum [2, 4]','Sum [1, 2]','Sum [2, 3]','Sum [1, 4]'],demo:segmentDemo},
  avl:{title:'AVL tree',algorithms:['LL rotation','RR rotation','LR rotation','RL rotation'],demo:avlDemo},
  stack:{title:'Stack · LIFO',actions:['Push','Pop']},
  queue:{title:'Queue · FIFO',actions:['Enqueue','Dequeue']},
  list:{title:'Linked list',actions:['Append','Remove head']},
  graph:{title:'Graph traversal',algorithms:['BFS','DFS']},
  tree:{title:'Binary tree',algorithms:['Inorder','Preorder','Postorder','Level order']},
  heap:{title:'Build a heap',algorithms:['Min heap','Max heap']}
 }
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
 let mode,points,edges,labels,frames=[],settings
 let scale=1,drag,hover=false,holdUntil=0,frame=0,lastTime=0,visible=true
 let yaw=0,pitch=.15,projected=[],order=[],parents=[],visited=0,start=0,timer=null
 let phase=0
 const sequenceOfModes=['graph','tree','heap','stack','queue','list','trie','segment','avl']
 const quick=el('quickStructure')
 quick.innerHTML=el('structure').innerHTML
 let elapsed=0,previousTick=0
 function rewindCycle(){
  elapsed=0
  previousTick=0
  el('cycleFill').style.transform='scaleX(0)'
 }
 function selectMode(next,automatic=false){
  view.structure=next
  if(!automatic)store.display=JSON.stringify(view)
  configure(view)
  if(!reduced.matches)canvas.animate?.([{opacity:.3,transform:'scale(.97)'},{opacity:1,transform:'scale(1)'}],{duration:300})
 }
 function shiftMode(offset,automatic=false){
  const selected=automatic&&settings.included?.length?settings.included:sequenceOfModes
  for(let step=1;step<=sequenceOfModes.length;step++){
   const i=(sequenceOfModes.indexOf(mode)+step*offset+sequenceOfModes.length)%sequenceOfModes.length
   const next=sequenceOfModes[i]
   if(selected.includes(next)){
    if(mode===next)rewindCycle()
    else selectMode(next,automatic)
    return
   }
  }
 }
 el('prevStructure').onclick=()=>shiftMode(-1)
 el('nextStructure').onclick=()=>shiftMode(1)
 quick.onchange=()=>selectMode(quick.value)
 el('cycle').onchange=()=>{
  view.cycle=Number(el('cycle').value)
  store.display=JSON.stringify(view)
  configure(view)
 }
 el('speed').onchange=()=>{
  view.speed=Number(el('speed').value)
  store.display=JSON.stringify(view)
  if(timer){stop();play()}
 }
 function tick(now){
  const delta=previousTick?Math.max(0,Math.min(250,now-previousTick)):0
  previousTick=now
  if(!settings.cycle||!settings.graphic||!visible||document.hidden||drag||timer||
    now<holdUntil||document.querySelector('dialog[open]')||el('visual').querySelector('canvas:focus-visible,button:focus-visible'))return
  elapsed+=delta
  if(elapsed>=settings.cycle*1000)shiftMode(1,true)
  else el('cycleFill').style.transform='scaleX('+elapsed/(settings.cycle*1000)+')'
 }
 setInterval(()=>tick(performance.now()),100)
 el('visual').addEventListener('pointerdown',rewindCycle)
 el('visual').addEventListener('keydown',rewindCycle)
 function rotate(now){
  frame=0
  if(!visible||document.hidden||!settings.graphic||!settings.spin||reduced.matches)return
  if(!drag&&!hover&&!timer&&now>holdUntil&&!document.querySelector('dialog[open]')){
   if(!lastTime)lastTime=now
   if(now-lastTime>=32){
    const seconds=Math.min(.08,(now-lastTime)/1000)
    lastTime=now
    if(mode==='graph')yaw+=seconds*.115
    else{
     // Keep the root and both subtrees readable while orbiting.
     const before=Math.sin(phase)
     phase+=seconds*.32
     yaw+=(Math.sin(phase)-before)*.36
    }
    draw()
   }
  }else lastTime=0
  frame=requestAnimationFrame(rotate)
 }
 function wake(){
  if(!frame){lastTime=0;frame=requestAnimationFrame(rotate)}
 }
 function rest(){holdUntil=performance.now()+4500}
 let sequence=0
 function redrawLinear(){
  const n=labels.length,stack=mode==='stack'
  start=stack?n-1:0
  points=labels.map((_,i)=>{
   const offset=i-(n-1)/2
   if(stack)return [offset*11,-offset*36,-offset*14]
   return [offset*Math.min(74,296/Math.max(n-1,1)),mode==='list'?Math.sin(i*1.45)*38:0,Math.cos(i*1.45)*24]
  })
  edges=points.slice(1).map((_,i)=>[i,i+1])
  const [add,remove]=modes[mode].actions
  el('run').textContent=add
  el('step').textContent=remove
  el('run').disabled=n>=(stack?5:7)
  el('step').disabled=n===0
  el('reverse').disabled=n<2
  el('route').textContent=!n?'Empty':stack?'Top · '+labels.slice().reverse().join(' → '):
   (mode==='list'?'Head':'Front')+' · '+labels.join(' → ')
  draw()
 }
 function operate(add){
  rest()
  if(add)labels.push(++sequence)
  else if(mode==='stack')labels.pop()
  else labels.shift()
  redrawLinear()
 }
 el('reverse').onclick=()=>{rest();labels.reverse();redrawLinear()}
 function configure(options){
  settings=options
  rewindCycle()
  quick.value=options.structure
  el('cycle').value=String(options.cycle||0)
  el('cycleTrack').hidden=!options.cycle
  el('speed').value=String(options.speed||1)
  if(!settings.graphic)stop()
  const next=options.structure||'graph'
  if(next!==mode){
   scenes=[]
   stop()
   mode=next
   el('undo').hidden=el('speed').hidden=!!modes[mode].actions
   points=mode==='graph'?graphPoints:treePoints
   edges=mode==='graph'?graphEdges:treeEdges
   el('structureTitle').textContent=modes[mode].title
   const algorithms=modes[mode].algorithms||[]
   el('algorithm').hidden=!algorithms.length
   el('reverse').hidden=mode!=='list'
   el('run').disabled=el('step').disabled=false
   el('algorithm').innerHTML=algorithms.map(a=>'<option>'+a+'</option>').join('')
   el('algorithm').value=algorithms[0]||''
   canvas.setAttribute('aria-label',modes[mode].title+'. Drag or use arrow keys to rotate.'+(mode==='graph'?' Choose a starting node with keys 1 through 9.':''))
   reset()
  }else update()
  wake()
 }
 // Each snapshot owns its geometry, so back-stepping also restores earlier rotations.
 let scenes=[]
 function snapshot(values,coords,links,active,focus,message){
  scenes.push({values,coords,links,active,focus,message})
 }
 function trieDemo(query){
  const words=['CAR','CAT','DOG','DOT']
  const nodes=[{letter:'∅',next:{}}],links=[]
  for(const word of words){
   let i=0
   for(const letter of word){
    if(nodes[i].next[letter]===undefined){
     nodes[i].next[letter]=nodes.length
     links.push([i,nodes.length])
     nodes.push({letter,next:{}})
    }
    i=nodes[i].next[letter]
   }
   nodes[i].terminal=true
  }
  const coords=[[0,-72,0],[-80,-26,-8],[-83,21,5],[-126,67,12],[-44,67,-12],[80,-26,8],[83,21,-5],[44,67,12],[126,67,-12]]
  const values=nodes.map(n=>n.letter)
  let index=0,path=[0],prefix=''
  const show=message=>snapshot(values,coords,links,path.slice(),index,message)
  show('Find '+query+' · '+words.join(', '))
  for(const c of query){
   const next=nodes[index].next[c]
   if(next===undefined){show('No '+c+' after '+prefix+' · Not found');return}
   index=next;path.push(index);prefix+=c
   show(prefix===query?query+(nodes[index].terminal?' · Found':' · Prefix only'):'Matched '+prefix)
  }
 }
 function segmentDemo(choice){
  const values=[0,0,0,2,5,3,7]
  for(let i=2;i>=0;i--)values[i]=values[i*2+1]+values[i*2+2]
  const [lo,hi]=choice.match(/\d+/g).map(Number)
  const accepted=[]
  let sum=0
  const note=(i,message)=>snapshot(values,treePoints,treeEdges,accepted.slice(),i,message)
  note(0,'1-based range · [2, 5, 3, 7]')
  function query(i,l,r){
   if(r<lo||hi<l)return
   const span='['+l+', '+r+']'
   if(lo<=l&&r<=hi){
    accepted.push(i);sum+=values[i]
    note(i,span+' adds '+values[i]+' · Sum '+sum)
    return
   }
   note(i,'Split '+span)
   const mid=Math.floor((l+r)/2)
   query(i*2+1,l,mid);query(i*2+2,mid+1,r)
  }
  query(0,1,4)
  note(accepted.at(-1),choice+' = '+sum)
 }
 function avlDemo(choice){
  const kind=choice.slice(0,2)
  const keys={LL:[30,20,10],RR:[10,20,30],LR:[30,10,20],RL:[10,30,20]}[kind]
  let root=null
  function show(focus,message){
   const values=[],coords=[],links=[]
   function visit(node,x,depth,parent){
    if(!node)return
    const i=values.length
    values.push(node.key)
    coords.push([x,-58+depth*60,depth?Math.sign(x)*12:0])
    if(i)links.push([parent,i])
    visit(node.left,x-88/(depth+1),depth+1,i)
    visit(node.right,x+88/(depth+1),depth+1,i)
   }
   visit(root,0,0)
   const i=values.indexOf(focus)
   snapshot(values,coords,links,[i],i,message)
  }
  function insert(node,key){
   if(!node)return {key}
   const side=key<node.key?'left':'right'
   node[side]=insert(node[side],key)
   return node
  }
  function rotate(node,way){
   const child=way==='left'?'right':'left',pivot=node[child]
   node[child]=pivot[way];pivot[way]=node
   return pivot
  }
  for(const key of keys){
   root=insert(root,key)
   if(key===keys[1])show(key,'Next insertion · '+keys[2])
   if(key===keys[2])show(key,'Insert '+key+' · '+kind+' imbalance')
  }
  if(kind==='LR'||kind==='RL'){
   const side=kind==='LR'?'left':'right'
   const key=root[side].key
   root[side]=rotate(root[side],side)
   show(root[side].key,'Rotate '+side+' at '+key)
  }
  const way=kind[0]==='L'?'right':'left'
  root=rotate(root,way)
  show(root.key,'Rotate '+way+' · Balanced')
 }
 function showScene(){
  const scene=scenes[visited]
  labels=scene.values;points=scene.coords;edges=scene.links
  start=scene.focus
  el('route').textContent=scene.message
 }
 function buildTree(){
  labels=[4,2,6,1,3,5,7]
  parents=[-1,0,0,1,1,2,2]
  const algorithm=el('algorithm').value
  function visit(i){
   if(i>=labels.length)return
   if(algorithm==='Preorder')order.push(i)
   visit(i*2+1)
   if(algorithm==='Inorder')order.push(i)
   visit(i*2+2)
   if(algorithm==='Postorder')order.push(i)
  }
  if(algorithm==='Level order')order=labels.map((_,i)=>i)
  else visit(0)
 }
 function buildHeap(){
  const values=[5,9,2,4,1,8,6]
  const min=el('algorithm').value==='Min heap'
  const better=(a,b)=>min?a<b:a>b
  frames=[{values:values.slice(),swap:[]}]
  for(let root=Math.floor(values.length/2)-1;root>=0;root--){
   let i=root
   while(i*2+1<values.length){
    let child=i*2+1
    if(child+1<values.length&&better(values[child+1],values[child]))child++
    if(!better(values[child],values[i]))break
    ;[values[child],values[i]]=[values[i],values[child]]
    frames.push({values:values.slice(),swap:[i,child]})
    i=child
   }
  }
  order=frames.slice(1).map(f=>f.swap[0])
  labels=frames[0].values
 }
 function build(){
  order=[];parents=[]
  scenes=[]
  if(modes[mode].demo){
   modes[mode].demo(el('algorithm').value)
   order=scenes.slice(1).map(scene=>scene.focus)
   return
  }
  if(mode==='tree')return buildTree()
  if(mode==='heap')return buildHeap()
  labels=points.map((_,i)=>i+1)
  const seen=new Set()
  function dfs(i,parent){
   if(seen.has(i))return
   seen.add(i);parents[i]=parent;order.push(i)
   adj[i].forEach(j=>dfs(j,i))
  }
  if(el('algorithm').value==='DFS')dfs(start,-1)
  else {
   order.push(start);seen.add(start)
   for(const i of order)for(const j of adj[i])if(!seen.has(j)){
    seen.add(j);parents[j]=i;order.push(j)
   }
  }
 }
 function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const ratio=Math.min(devicePixelRatio||1,2)
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
   canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
  }
  ctx.resetTransform()
  ctx.clearRect(0,0,canvas.width,canvas.height)
  const dark=document.documentElement.classList.contains('dark')
  projected=points.map(([x,y,z],i)=>{
   const X=x*Math.cos(yaw)+z*Math.sin(yaw),Z=z*Math.cos(yaw)-x*Math.sin(yaw)
   const Y=y*Math.cos(pitch)-Z*Math.sin(pitch),depth=y*Math.sin(pitch)+Z*Math.cos(pitch)
   const k=600/(600-depth)
   return {x:X*k,y:Y*k,z:depth,r:16*k,i}
  })
  // Keep front-facing nodes in frame at steep rotations.
  const extentX=Math.max(185,...projected.map(p=>Math.abs(p.x)+p.r+6))
  const extentY=Math.max(95,...projected.map(p=>Math.abs(p.y)+p.r+6))
  scale=Math.min(w/(2*extentX),h/(2*extentY))
  ctx.setTransform(scale*ratio,0,0,scale*ratio,w*ratio/2,h*ratio/2)
  const active=new Set(modes[mode].demo?scenes[visited].active:mode==='heap'?frames[visited].swap:order.slice(0,visited))
  for(const [i,j] of edges){
   const a=projected[i],b=projected[j]
   const lit=active.has(i)&&active.has(j)&&(mode==='trie'||mode==='heap'||parents[i]===j||parents[j]===i)
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)
   ctx.strokeStyle=lit?(dark?'#a6edcb':'#18775e'):(dark?'#aa96de99':'#7564a58a')
   ctx.lineWidth=lit?3:1.6;ctx.stroke()
  }
  if(mode==='list'||mode==='queue'){
   for(const [i,j] of edges){
    const a=projected[i],b=projected[j],angle=Math.atan2(b.y-a.y,b.x-a.x)
    ctx.save()
    ctx.translate((a.x+b.x)/2,(a.y+b.y)/2)
    ctx.rotate(angle)
    ctx.beginPath();ctx.moveTo(-4,-5);ctx.lineTo(3,0);ctx.lineTo(-4,5)
    ctx.strokeStyle=dark?'#c0a7ff':'#583cb1';ctx.lineWidth=2;ctx.stroke();ctx.restore()
   }
  }
  projected.sort((a,b)=>a.z-b.z)
  for(const {x,y,r,i} of projected){
   const current=i===(visited?order[visited-1]:start)
   const tones=active.has(i)?['#defff4','#7be2b7','#24816c']:
    i===start?['#fff9ea','#ffccaa','#c4785e']:
    i%3===2?['#f1fff9','#b5e6d3','#619d90']:['#faf6ff','#c6b4fa','#7359bb']
   const fill=ctx.createRadialGradient(x-r*.33,y-r*.46,0,x,y,r)
   fill.addColorStop(0,tones[0]);fill.addColorStop(.65,tones[1]);fill.addColorStop(1,tones[2])
   ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI)
   ctx.shadowColor='#2e145c45';ctx.shadowBlur=10;ctx.shadowOffsetY=5
   ctx.fillStyle=fill;ctx.fill();ctx.shadowColor='transparent'
   if(current){
    ctx.beginPath();ctx.arc(x,y,r+3,0,2*Math.PI)
    ctx.strokeStyle=dark?'#f3eaff':'#583cb1';ctx.lineWidth=1.8;ctx.stroke()
   }
   ctx.fillStyle='#201939';ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font='bold '+Math.round(r*.83)+'px system-ui';ctx.fillText(labels[i],x,y+1)
  }
 }
 function update(){
  if(modes[mode].actions)return redrawLinear()
  el('undo').disabled=!visited
  const hint=mode==='graph'?'Drag to rotate · Pick a node':'Drag to rotate · Start at root'
  if(modes[mode].demo)showScene()
  else if(mode==='heap'){
   labels=frames[visited].values
   el('route').textContent=(visited===order.length?'Ready · ':'')+'['+labels.join(', ')+']'
  }else el('route').textContent=visited?order.slice(0,visited).map(i=>labels[i]).join(' → '):hint
  el('run').textContent=timer?'Pause':visited===order.length?'Replay':visited?'Resume':'Run'
  draw()
 }
 function stop(){clearInterval(timer);timer=null}
 function advance(){
  rest()
  visited=visited%order.length+1
  if(visited===order.length)stop()
  update()
 }
 function pick(i){stop();visited=0;start=i;build();update()}
 function play(){timer=setInterval(advance,680/(settings.speed||1))}
 el('undo').onclick=()=>{stop();rest();visited=Math.max(0,visited-1);update()}
 el('run').onclick=()=>{
  if(modes[mode].actions)return operate(true)
  if(timer){stop();rest();update();return}
  play();advance()
 }
 el('step').onclick=()=>{if(modes[mode].actions)return operate(false);stop();advance()}
 el('algorithm').onchange=()=>{rest();pick(start)}
 function reset(){
  phase=0;yaw=0;pitch=.15
  if(modes[mode].actions){
   stop();order=[];visited=0;sequence=4;labels=[1,2,3,4];redrawLinear()
  }else pick(0)
 }
 el('resetGraph').onclick=reset
 canvas.onpointerenter=e=>hover=e.pointerType==='mouse'
 canvas.onpointerleave=()=>hover=false
 canvas.onpointerdown=e=>{
  rest()
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false}
 }
 canvas.onpointermove=e=>{
  if(!drag)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.hypot(dx,dy)>4)drag.moved=true
  if(drag.moved){
   yaw=drag.yaw+dx*.012;pitch=Math.max(-.67,Math.min(.67,drag.pitch-dy*.009));draw()
  }
 }
 canvas.onpointercancel=()=>drag=null
 canvas.onpointerup=e=>{
  rest()
  if(mode==='graph'&&drag&&!drag.moved){
   const box=canvas.getBoundingClientRect(),k=scale
   const x=(e.clientX-box.left-box.width/2)/k,y=(e.clientY-box.top-box.height/2)/k
   const hit=projected.slice().reverse().find(p=>Math.hypot(x-p.x,y-p.y)<p.r+5)
   if(hit)pick(hit.i)
  }
  drag=null
 }
 canvas.onkeydown=e=>{
  rest()
  if(mode==='graph'&&/^[1-9]$/.test(e.key))return pick(+e.key-1)
  if(!e.key.startsWith('Arrow'))return
  e.preventDefault()
  yaw+=e.key==='ArrowLeft'?-.16:e.key==='ArrowRight'?.16:0
  pitch=Math.min(.67,Math.max(-.67,pitch+(e.key==='ArrowDown'?-.1:e.key==='ArrowUp'?.1:0)))
  draw()
 }
 new ResizeObserver(draw).observe(canvas)
 new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['class']})
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;wake()}).observe(canvas)
 document.addEventListener('visibilitychange',wake)
 reduced.addEventListener('change',wake)
 window.configureStructure=configure
 configure(view)
})()
