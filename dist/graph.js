// Perspective projection of a small undirected graph. Depth controls scale and paint order.
(()=>{
 const el=id=>document.getElementById(id)
 const canvas=el('network'),ctx=canvas.getContext('2d')
 const points=[[-147,-15,5],[-81,-59,-48],[-82,51,42],[-21,-10,70],[23,54,-49],[48,-55,5],[105,25,55],[147,-29,-43],[7,-6,-92]]
 const edges=[[0,1],[0,2],[1,3],[1,8],[2,3],[2,4],[3,5],[3,6],[4,6],[4,8],[5,7],[5,8],[6,7],[7,8]]
 const adj=points.map((_,i)=>edges.filter(e=>e.includes(i)).map(([a,b])=>i===a?b:a).sort((a,b)=>a-b))
 let scale=1
 let yaw=0,pitch=.15,projected=[],order=[],parents=[],visited=0,start=0,timer=null
 function build(){
  order=[];parents=[]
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
  canvas.width=w*ratio;canvas.height=h*ratio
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
  const active=new Set(order.slice(0,visited))
  for(const [i,j] of edges){
   const a=projected[i],b=projected[j]
   const lit=active.has(i)&&active.has(j)&&(parents[i]===j||parents[j]===i)
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)
   ctx.strokeStyle=lit?(dark?'#a6edcb':'#18775e'):(dark?'#aa96de99':'#7564a58a')
   ctx.lineWidth=lit?3:1.6;ctx.stroke()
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
   ctx.font='bold '+Math.round(r*.83)+'px system-ui';ctx.fillText(i+1,x,y+1)
  }
 }
 function update(){
  el('route').textContent=visited?order.slice(0,visited).map(i=>i+1).join(' → '):'Drag to rotate · Pick a node'
  el('run').textContent=timer?'Pause':visited===points.length?'Replay':visited?'Resume':'Run'
  draw()
 }
 function stop(){clearInterval(timer);timer=null}
 function advance(){
  visited=visited%order.length+1
  if(visited===order.length)stop()
  update()
 }
 function pick(i){stop();visited=0;start=i;build();update()}
 el('run').onclick=()=>{
  if(timer){stop();update();return}
  timer=setInterval(advance,680);advance()
 }
 el('step').onclick=()=>{stop();advance()}
 el('algorithm').onchange=()=>pick(start)
 el('resetGraph').onclick=()=>{yaw=0;pitch=.15;pick(0)}
 let drag
 canvas.onpointerdown=e=>{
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
  if(drag&&!drag.moved){
   const box=canvas.getBoundingClientRect(),k=scale
   const x=(e.clientX-box.left-box.width/2)/k,y=(e.clientY-box.top-box.height/2)/k
   const hit=projected.slice().reverse().find(p=>Math.hypot(x-p.x,y-p.y)<p.r+5)
   if(hit)pick(hit.i)
  }
  drag=null
 }
 canvas.onkeydown=e=>{
  if(/^[1-9]$/.test(e.key))return pick(+e.key-1)
  if(!e.key.startsWith('Arrow'))return
  e.preventDefault()
  yaw+=e.key==='ArrowLeft'?-.16:e.key==='ArrowRight'?.16:0
  pitch=Math.min(.67,Math.max(-.67,pitch+(e.key==='ArrowDown'?-.1:e.key==='ArrowUp'?.1:0)))
  draw()
 }
 new ResizeObserver(draw).observe(canvas)
 new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['class']})
 pick(0)
})()
