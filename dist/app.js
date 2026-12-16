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
let logStart=""
let today=currentDay(),selected='',days={},solved=new Set(),limit=7
function theme(dark){
 document.documentElement.classList.toggle('dark',dark)
 $('theme').textContent=dark?'☼':'☾'
 store.mode=dark?'dark':'light'
}
theme(store.mode==='dark')
$('theme').onclick=()=>theme(store.mode!=='dark')
function avatar(user){
 $('initials').textContent=handle.slice(0,2).toUpperCase()
 const photo=$('photo')
 const url=user?.titlePhoto||user?.avatar||''
 if(photo.dataset.source===url)return
 photo.dataset.source=url
 photo.hidden=true
 if(!/^https:\/\/(userpic\.codeforces\.org|codeforces\.com)\//.test(url))return
 photo.onload=()=>{photo.hidden=false}
 photo.onerror=()=>{photo.hidden=true}
 photo.src=url
}
function render(){
 avatar(data?.user)

 today=currentDay()
 $('date').max=$('plan').max=today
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
const tip=$('tip')
function hideTip(){tip.hidden=true}
function showTip(button,text){
 const rect=button.getBoundingClientRect()
 tip.textContent=text
 tip.hidden=false
 const x=rect.left+(rect.width-tip.offsetWidth)/2
 tip.style.left=Math.max(6,Math.min(x,innerWidth-tip.offsetWidth-6))+'px'
 tip.style.top=(rect.top>tip.offsetHeight+10?rect.top-tip.offsetHeight-7:rect.bottom+7)+'px'
}
$('scroll').onscroll=hideTip
document.addEventListener('scroll',hideTip)
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()})
let view={range:'auto',interval:1,graphic:true,spin:true,structure:'graph',...JSON.parse(store.display||'{}')}
function applyView(){
 $('period').value=view.range==='auto'?(window.matchMedia?.('(max-width: 940px)').matches?'90':'365'):view.range
 $('visual').hidden=!view.graphic
 window.configureStructure?.(view)
 $('hero').classList.toggle('compact',!view.graphic)
}
applyView()
function chart(){
 hideTip()
 const previousScroll=$('grid').childElementCount && $('grid').dataset.period===$('period').value ? $('scroll').scrollLeft : null
 $('grid').dataset.period=$('period').value
 let n=+$('period').value,end=stamp(today),start=end-(n-1)*day
 let offset=(new Date(start).getUTCDay()+6)%7,cols=Math.ceil((n+offset)/7),g=$('grid')
 g.replaceChildren()
 $('activity').dataset.range=n
 g.style.gridTemplateColumns='36px repeat('+cols+',minmax(0,1fr))'
 g.style.setProperty('--min',cols*(n===365?14:16)+36+'px')
 let total=0,active=0,best=0,last=-4
 function cell(row,col,text,kind='span'){
 let el=document.createElement(kind)
 el.style.gridArea=row+' / '+col
 el.textContent=text;g.append(el);return el
 }
 ;['','Mon','','Wed','','Fri','','Sun'].forEach((s,i)=>cell(1+i,1,s).className='axis')
 for(let i=0;i<n;i++){
 let d=key(start+i*day),col=2+Math.floor((i+offset)/7),count=days[d]?.length||0
 const tick=n===30?(!i||((i+offset)%7===0&&col-last>=3)):d.endsWith('-01')||(!i&&n===90&&Number(d.slice(-2))<=12)
 if(tick&&col-last>=3&&col<=cols){
  const options=n!==30?{month:'short'}:{month:'short',day:'numeric'}
  cell(1,col,label(d,options)).className='tick'
  last=col
 }
 let b=cell(2+(i+offset)%7,col,'','button')
 b.className='g'+(count>=6?4:count>=3?3:count)+((selected||today)===d?' chosen':'')
 const split=breakdown(days[d]||[])
 const complete=data&&goals.every((goal,i)=>split[i]>=goal)
 if(complete)b.className+=' complete'
 const text=label(d)+' · '+(data?count+' solved':'Waiting for sync')+(complete?' · Goal reached':'')
 b.setAttribute('aria-label',text)
 b.onmouseenter=b.onfocus=()=>showTip(b,text)
 b.onmouseleave=b.onblur=hideTip
 b.onclick=()=>choose(d,true)
 best=Math.max(best,count);total+=count;if(count)active++
 }
 $('summary').innerHTML=data?[[total,'Solved'],[active,'Active days'],[best,'Best day']].map(([value,name])=>'<span><b>'+value+'</b>'+name+'</span>').join(''):'Waiting for Codeforces'
 $('scroll').scrollLeft=previousScroll??$('scroll').scrollWidth
}
function choose(d,scroll){
 $('daily').scrollTop=0
 selected=logStart=d===today?'':d;limit=7;list()
 chart();log()
 if(scroll)$('practice').scrollIntoView({behavior:'smooth',block:'nearest'})
}
$('period').onchange=chart
$('plan').onchange=$('date').onchange=e=>{if(e.target.validity.valid)choose(e.target.value)}
function link(p){
 let path=p.id.replace(/^(\d+)/,'$1/')
 return '<a target="_blank" rel="noopener" href="https://codeforces.com/problemset/problem/'+encodeURI(path)+'">'+esc(p.id)+(p.name?' · '+esc(p.name):'')+'</a>'
}
function log(){
 let end=stamp(logStart||today)
 $('daily').innerHTML=Array.from({length:limit},(_,i)=>{
 let d=key(end-i*day),items=days[d]||[]
 return '<details name="day" data-day="'+d+'" '+(d===(selected||today)?'open':'')+'><summary>'+label(d)+'<b>'+items.length+' solved</b></summary>'+
 (items.map(p=>'<div class="item"><time>'+new Date(wall(p.t*1000)).toISOString().slice(11,16)+'</time>'+link(p)+ratingBadge(p)+'</div>').join('')||'<p>No new solves.</p>')+'</details>'
 }).join('')
}
$('daily').addEventListener('toggle',e=>{
 const row=e.target
 if(!row.open||!row.isConnected||row.dataset.day===(selected||today))return
 selected=row.dataset.day===today?'':row.dataset.day
 chart();list()
},true)
$('more').onclick=()=>{
 const panel=$('daily')
 const previousHeight=panel.scrollHeight
 limit+=7
 log()
 panel.scrollTop=previousHeight-36
}
function difficulty(rating){
 if(rating>=800 && rating<1100)return 0
 if(rating>=1100 && rating<1500)return 1
 if(rating>=1500)return 2
 return -1
}
const levels=['Easy','Medium','Hard','Other']
function breakdown(items){
 const counts=[0,0,0,0]
 for(const p of items){
  const index=difficulty(p.rating)
  counts[index<0?3:index]++
 }
 return counts
}
function ratingBadge(p){
 const level=levels[difficulty(p.rating)]||'Other'
 return '<em class="'+level+'" title="'+level+'">'+(p.rating||'Unrated')+'</em>'
}
function week(d){
 const end=stamp(d)+(6-(new Date(stamp(d)).getUTCDay()+6)%7)*day
 const dates=Array.from({length:7},(_,i)=>key(end-(6-i)*day))
 const totals=dates.map(date=>days[date]?.length||0)
 const peak=Math.max(1,...totals)
 const total=totals.reduce((sum,n)=>sum+n,0)
 const short=date=>label(date,{month:'short',day:'numeric'})
 $('weekRange').textContent=short(dates[0])+' – '+short(dates[6])
 $('weeklyTotal').textContent=total+' solved'
 $('backToday').hidden=d===today
 $('week').replaceChildren()
 dates.forEach((date,i)=>{
  const counts=breakdown(days[date]||[])
  const button=document.createElement('button')
  const future=date>today
  button.disabled=future
  button.setAttribute('aria-pressed',date===d)
  const detail=counts.map((n,j)=>n+' '+levels[j]).filter((_,j)=>counts[j]).join(' · ')
  const text=label(date)+' · '+totals[i]+' solved'+(detail?' · '+detail:'')
  button.setAttribute('aria-label',future?label(date):text)
  button.innerHTML='<b>'+(future?'–':totals[i])+'</b><span class="stack">'+
   counts.map((n,j)=>'<span class="tone'+j+'" style="height:'+100*n/peak+'%"></span>').join('')+
   '</span>'+label(date,{weekday:'short'})
  button.onclick=()=>choose(date)
  button.onmouseenter=button.onfocus=()=>showTip(button,text)
  button.onmouseleave=button.onblur=hideTip
  $('week').append(button)
 })
}
$('backToday').onclick=()=>choose(today)
function list(){
 const d=selected||today
 $('plan').value=$('date').value=d
 const items=days[d]||[]
 const breakdownForDay=breakdown(items)
 const counts=breakdownForDay.slice(0,3),excluded=breakdownForDay[3]
 week(d)
 const total=counts.reduce((sum,n,i)=>sum+Math.min(n,goals[i]),0)
 const target=goals.reduce((a,b)=>a+b)
 $('source').textContent=d===today?'Daily goal · Today':label(d)
 const reached=counts.every((n,i)=>n>=goals[i])
 $('count').textContent=items.length+' solved · '+(reached?'Goal reached':(target-total)+' to go')
 $('count').classList.toggle('met',reached)
 $('bar').max=target;$('bar').value=total
 $('tasks').replaceChildren()
 const ranges=['800 ≤ R < 1100','1100 ≤ R < 1500','R ≥ 1500']
 ;['Easy','Medium','Hard'].forEach((level,i)=>{
  const goal=goals[i],n=counts[i]
  const row=document.createElement('div')
  row.className='item'
  row.innerHTML='<em class="'+level+'">'+level+'</em><small>'+ranges[i]+'</small><b class="'+(goal&&n>=goal?'met':'')+'">'+n+(goal?' / '+goal:'')+'</b>'
  if(goal){
   const progress=document.createElement('span')
   progress.className='track'
   progress.innerHTML='<span class="tone'+i+'" style="width:'+Math.min(100,100*n/goal)+'%"></span>'
   row.append(progress)
  }
  $('tasks').append(row)
 })
 $('excluded').textContent=excluded?excluded+' of '+items.length+' solves outside the rating ranges or unrated.':''
}
setInterval(()=>{if(currentDay()!==today)render()},30000)
function autoSync(){
 if(view.interval&&document.visibilityState==='visible'&&!dialog.open&&!library.open&&!$('refresh').disabled&&
    (!data||Date.now()-data.time>=view.interval*60000))sync()
}
setInterval(autoSync,30000)
document.addEventListener('visibilitychange',autoSync)
async function api(path){
 let response=await fetch('https://codeforces.com/api/'+path,{signal:AbortSignal.timeout(18000)})
 let body=await response.json()
 if(body.status!=='OK')throw Error()
 return body.result
}
const dialog=$('preferences')
const inputs=[...dialog.querySelectorAll('input[type=number]')]
$('settings').onclick=()=>{
 $('range').value=view.range
 $('interval').value=view.interval
 $('graphic').checked=view.graphic
 $('spin').checked=view.spin
 $('structure').value=view.structure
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
 const changes={name:$('username').value,goals:next,timezone:$('timezone').value,
  display:{range:$('range').value,interval:Number($('interval').value),graphic:$('graphic').checked,spin:$('spin').checked,structure:$('structure').value}}
 if(changes.name===handle){
  saveOptions(changes);render()
 }else sync(changes)
}
function saveOptions(changes){
 goals=changes.goals;timezone=changes.timezone
 if(changes.display){
  view=changes.display;store.display=JSON.stringify(view);applyView()
 }
 store[prefs(handle)]=JSON.stringify({goals,timezone})
 store.activeHandle=handle
 selected=logStart='';limit=7;$('daily').scrollTop=0
 dialog.close()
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
 if(changes)saveOptions(changes)
 data={user,subs,retries:retryRows(history),time:Date.now()};render()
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
const library=$('collection')
let matches=[],shown=0
function solvedRows(){
 return Object.entries(days).flatMap(([date,items])=>items.map(p=>({...p,date}))).sort((a,b)=>b.t-a.t)
}
function retryRows(history){
 const solvedIds=new Set(),attempts=new Map()
 for(const {problem,creationTimeSeconds:t,verdict} of history){
  const id=problem.contestId+problem.index
  if(verdict==='OK'){solvedIds.add(id);continue}
  if(!verdict||['TESTING','SKIPPED','CHALLENGED','JUDGEMENT_FAILED'].includes(verdict))continue
  const row=attempts.get(id)||{...problem,id,t:0,count:0}
  row.count++
  if(t>=row.t){row.t=t;row.verdict=verdict.replaceAll('_',' ').toLowerCase()}
  attempts.set(id,row)
 }
 return [...attempts.values()].filter(p=>!solvedIds.has(p.id))
}
function problemRows(){
 if($('bucket').value==='retry')return (data?.retries||[]).map(p=>({...p,date:key(wall(p.t*1000))}))
 return solvedRows()
}
function filterProblems(){
 const q=$('query').value.trim().toLowerCase(),category=$('category').value,topic=$('topic').value
 matches=problemRows().filter(p=>
  (!category||category===(levels[difficulty(p.rating)]||'Other'))&&
  (!topic||p.tags?.includes(topic))&&
  [p.id,p.name,...(p.tags||[])].join(' ').toLowerCase().includes(q))
 const sort=$('sort').value
 matches.sort((a,b)=>{
  if(sort==='old')return a.t-b.t
  if(sort==='new')return b.t-a.t
  if(!a.rating||!b.rating)return Number(!!b.rating)-Number(!!a.rating)
  return sort==='high'?b.rating-a.rating:a.rating-b.rating
 })
 $('matches').textContent=matches.length+' problem'+(matches.length===1?'':'s')
 $('export').disabled=!matches.length
 $('results').innerHTML=matches.length?'':'<p>No matching problems.</p>'
 shown=0
 appendResults()
 $('results').scrollTop=0
}
function appendResults(){
 const chunk=matches.slice(shown,shown+40)
 $('results').insertAdjacentHTML('beforeend',chunk.map(p=>
  '<div class="item"><div>'+link(p)+'<small>'+esc([label(p.date),...(p.count?[p.count+' attempt'+(p.count===1?'':'s'),p.verdict]:[]),...(p.tags||[])].join(' · '))+'</small></div>'+ratingBadge(p)+'</div>').join(''))
 shown+=chunk.length
 $('nextResults').hidden=shown>=matches.length
}
$('bucket').onchange=()=>{
 const topics=[...new Set(problemRows().flatMap(p=>p.tags||[]))].sort()
 $('topic').innerHTML='<option value="">All topics</option>'+topics.map(t=>'<option>'+esc(t)+'</option>').join('')
 $('query').value=$('category').value=''
 filterProblems()
}
$('library').onclick=()=>{
 $('bucket').value='solved'
 $('bucket').onchange()
 library.showModal();$('query').focus()
}
$('sort').onchange=$('query').oninput=$('topic').onchange=$('category').onchange=filterProblems
$('nextResults').onclick=appendResults
$('dismiss').onclick=()=>library.close()
function csvCell(value){
 const text=String(value??'')
 return '"'+(/^[\s]*[=+@-]/.test(text)?"'":'')+text.replaceAll('"','""')+'"'
}
$('export').onclick=()=>{
 const rows=[['Date','Problem ID','Name','Rating','Difficulty','Topics','Failed attempts','Last failure'],...matches.map(p=>
  [p.date,p.id,p.name,p.rating,levels[difficulty(p.rating)]||'Other',(p.tags||[]).join(', '),p.count,p.verdict])]
 const csv=rows.map(row=>row.map(csvCell).join(',')).join('\r\n')
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a')
 a.href=url;a.download=handle+'-'+$('bucket').value+'.csv';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),10000)
}
render();sync()
