const $=id=>document.getElementById(id), store=localStorage
let handle=store.activeHandle||defaults.handle
const prefs=name=>'preferences:'+name.toLowerCase()
let {goals,timezone}=JSON.parse(store[prefs(handle)]||'null')||defaults
const day=86400000, key=t=>new Date(t).toISOString().slice(0,10)
function wall(t){
 return t+(timezone==='local'?-new Date(t).getTimezoneOffset()*60000:19800000)
}
const currentDay=()=>key(wall(Date.now()))
const stamp=d=>Date.parse(d+'T00:00Z')
const label=(d,opts={month:'short',day:'numeric',year:'numeric'})=>new Date(stamp(d)).toLocaleDateString('en-US',{...opts,timeZone:'UTC'})
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let data=JSON.parse(store.snapshot||'null')
if(data?.user.handle.toLowerCase()!==handle.toLowerCase())data=null
let planDate=currentDay()
let today=currentDay(),selected='',days={},solved=new Set(),limit=7
function theme(dark){
 document.documentElement.classList.toggle('dark',dark)
 $('theme').textContent=dark?'☼':'☾'
 store.mode=dark?'dark':'light'
}
theme(store.mode==='dark')
$('theme').onclick=()=>theme(store.mode!=='dark')
function render(){
 if(planDate===today)planDate=currentDay()
 today=currentDay()
 $('date').max=today;$('date').value=selected||today
 $('handle').textContent=handle
 $('handle').href='https://codeforces.com/profile/'+encodeURIComponent(handle)
 $('zone').textContent=timezone==='local'?Intl.DateTimeFormat().resolvedOptions().timeZone:'India time'
 days={};solved.clear()
 if(data){
 const {user,subs}=data
 for(const {problem:p,creationTimeSeconds:t,verdict} of [...subs].sort((a,b)=>a.creationTimeSeconds-b.creationTimeSeconds)){
 const id=p.contestId+p.index
 if(verdict!=='OK'||solved.has(id))continue
 solved.add(id)
 ;(days[key(wall(t*1000))]??=[]).push({...p,id,t})
 }
 let streak=0
 for(let t=stamp(today)-(days[today]?0:day);days[key(t)];t-=day)streak++
 $('bio').textContent=[[user.firstName,user.lastName].filter(Boolean).join(' '),user.city,user.country].filter(Boolean).join(' · ')
 $('stats').innerHTML=[[solved.size,'Solved'],[days[today]?.length||0,'Today'],[streak+'d','Streak'],[user.rating||'Unrated',user.rank||'Rating']].map(([n,l])=>'<div><b>'+esc(n)+'</b>'+esc(l)+'</div>').join('')
 }
 chart();log();list()
}
function chart(){
 let n=+$('period').value,end=stamp(today),start=end-(n-1)*day
 let offset=new Date(start).getUTCDay(),cols=Math.ceil((n+offset)/7),g=$('grid')
 g.replaceChildren()
 g.style.gridTemplateColumns='32px repeat('+cols+',1fr)'
 g.style.setProperty('--min',cols*14+36+'px')
 let total=0,active=0,last=-4
 function cell(row,col,text,kind='span'){
 let el=document.createElement(kind)
 el.style.gridArea=row+' / '+col
 el.textContent=text;g.append(el);return el
 }
 ;['Mon','Wed','Fri'].forEach((s,i)=>cell(3+i*2,1,s))
 for(let i=0;i<n;i++){
 let d=key(start+i*day),col=2+Math.floor((i+offset)/7),count=days[d]?.length||0
 if(((!i&&+d.slice(-2)<15)||d.endsWith('-01'))&&col-last>=3&&col<=cols){
 cell(1,col,label(d,{month:'short'}));last=col
 }
 let b=cell(2+(i+offset)%7,col,'','button')
 b.className='g'+(count>=6?4:count>=3?3:count)+(selected===d?' chosen':'')
 b.title=label(d)+' · '+count+' solved';b.setAttribute('aria-label',b.title)
 b.onclick=()=>choose(d,true)
 total+=count;if(count)active++
 }
 $('summary').textContent=data?total+' solved · '+active+' active days':'Waiting for Codeforces'
 $('scroll').scrollLeft=$('scroll').scrollWidth
}
function choose(d,scroll){
 planDate=d||today;list();selected=d;$('date').value=d;limit=7
 chart();log()
 if(scroll)$('log').scrollIntoView({behavior:'smooth',block:'nearest'})
}
$('period').onchange=chart
$('date').onchange=e=>{if(e.target.validity.valid)choose(e.target.value)}
function link(p){
 let path=p.id.replace(/^(\d+)/,'$1/')
 return '<a target="_blank" rel="noopener" href="https://codeforces.com/problemset/problem/'+encodeURI(path)+'">'+esc(p.id)+(p.name?' · '+esc(p.name):'')+'</a>'
}
function log(){
 let end=stamp(selected||today)
 $('daily').innerHTML=Array.from({length:limit},(_,i)=>{
 let d=key(end-i*day),items=days[d]||[]
 return '<details '+(i===0?'open':'')+'><summary>'+label(d)+'<b>'+items.length+' solved</b></summary>'+
 (items.map(p=>'<div class="item"><time>'+new Date(wall(p.t*1000)).toISOString().slice(11,16)+'</time>'+link(p)+(p.rating?'<small>'+p.rating+'</small>':'')+'</div>').join('')||'<p>No new solves.</p>')+'</details>'
 }).join('')
}
$('more').onclick=()=>{limit+=7;log()}
function list(){
 $('plan').value=planDate
 const slot='practice:'+handle.toLowerCase()+':'+planDate
 if(handle.toLowerCase()==='msaimanish'&&!store[slot]&&store['practice-'+planDate])store[slot]=store['practice-'+planDate]
 const counts=JSON.parse(store[slot]||'[0,0,0]')
 const total=counts.reduce((a,b)=>a+b),target=goals.reduce((a,b)=>a+b)
 $('source').textContent=planDate===today?'Daily goal · Today':label(planDate)
 $('count').textContent=total+' / '+target+' done'
 $('bar').max=target;$('bar').value=total
 $('tasks').replaceChildren()
 ;['Easy','Medium','Hard'].forEach((level,i)=>{
 const goal=goals[i],n=counts[i]
 let row=document.createElement('div')
 row.className='item'
 row.innerHTML='<em class="'+level+'">'+level+'</em><button aria-label="Decrease '+level+'">−</button><b>'+n+' / '+goal+'</b><button aria-label="Increase '+level+'">+</button>'
 row.querySelectorAll('button').forEach((b,j)=>{
 b.disabled=j?n>=goal:n<=0
 b.onclick=()=>{counts[i]+=j?1:-1;store[slot]=JSON.stringify(counts);list()}
 })
 $('tasks').append(row)
 })
}
$('plan').onchange=e=>{planDate=e.target.value||today;list()}
setInterval(()=>{if(currentDay()!==today)render()},30000)
async function api(path){
 let response=await fetch('https://codeforces.com/api/'+path,{signal:AbortSignal.timeout(18000)})
 let body=await response.json()
 if(body.status!=='OK')throw Error()
 return body.result
}
const dialog=$('preferences')
const inputs=[...dialog.querySelectorAll('input[type=number]')]
$('settings').onclick=()=>{
 $('username').value=handle
 inputs.forEach((field,i)=>field.value=goals[i])
 $('timezone').value=timezone
 $('error').textContent=''
 dialog.showModal()
}
$('username').onchange=()=>{
 const saved=JSON.parse(store[prefs($('username').value)]||'null')
 if(saved){
  inputs.forEach((field,i)=>field.value=saved.goals[i])
  $('timezone').value=saved.timezone
 }
}
let request=0
$('cancel').onclick=()=>dialog.close()
dialog.onclose=()=>{
 if($('save').disabled){
  request++
  $('save').disabled=$('refresh').disabled=false
  $('status').textContent=data?'Saved data':'Ready'
 }
}
$('options').onsubmit=e=>{
 e.preventDefault()
 const next=inputs.map(field=>field.valueAsNumber)
 if(!next.some(Boolean))return $('error').textContent='Choose at least one daily problem.'
 sync({name:$('username').value,goals:next,timezone:$('timezone').value})
}
async function sync(changes){
 const id=++request
 const name=changes?.name||handle
 const previous=$('status').textContent
 $('refresh').disabled=true;$('status').textContent='Syncing…'
 if(changes){$('save').disabled=true;$('error').textContent='Checking profile…'}
 try{
 const [user]=await api('user.info?handles='+encodeURIComponent(name))
 await new Promise(resolve=>setTimeout(resolve,2200))
 if(id!==request)return
 const history=await api('user.status?handle='+encodeURIComponent(name))
 if(id!==request)return
 const subs=history.filter(s=>s.verdict==='OK').map(({problem,creationTimeSeconds,verdict})=>({problem,creationTimeSeconds,verdict}))
 handle=user.handle
 if(changes){
  goals=changes.goals;timezone=changes.timezone
  store[prefs(handle)]=JSON.stringify({goals,timezone})
  store.activeHandle=handle
  selected='';planDate=currentDay();limit=7
  dialog.close()
 }
 data={user,subs,time:Date.now()};render()
 $('status').textContent='Synced '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})
 try{store.snapshot=JSON.stringify(data)}catch{}
 }catch{
 if(id!==request)return
 if(changes){
  $('error').textContent='Could not load this profile. Check the handle or retry in a few seconds.'
  $('status').textContent=previous==='Syncing…'?'Ready':previous
 }else{
  $('status').textContent=data?'Cached '+label(key(wall(data.time))):'Sync failed'
  if(!data)$('daily').textContent='Codeforces unavailable. Try refreshing.'
 }
 }finally{if(id===request)$('refresh').disabled=$('save').disabled=false}
}
$('refresh').onclick=()=>sync()
render();sync()
