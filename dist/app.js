const $=id=>document.getElementById(id), store=localStorage
const lc=store.platform==='leetcode'
const platform=lc?'LeetCode':'Codeforces'
for(const id of ['codeforces','leetcode']){
 $(id).setAttribute('aria-pressed',String(id===platform.toLowerCase()))
 $(id).onclick=()=>{
  if(id===platform.toLowerCase())return
  store.platform=id
  location.reload()
 }
}
if(lc)setupLeetCode()
const scope=lc?'leetcode:':''
const leetKey=name=>'leetcode:snapshot:'+name.toLowerCase()
const snapshotKey=()=>lc?leetKey(handle):'snapshot'
let handle=store[scope+'activeHandle']||(lc&&defaults.leetcodeHandle)||defaults.handle
const prefs=name=>scope+'preferences:'+name.toLowerCase()
const standardLimits=lc?[1,2,3]:defaults.limits||[800,1100,1500]
let {goals,timezone,dailyLevel='auto',limits=standardLimits}=JSON.parse(store[prefs(handle)]||'null')||{...defaults,limits:standardLimits}
const day=86400000, key=t=>new Date(t).toISOString().slice(0,10)
function wall(t){
 return t+(timezone==='local'?-new Date(t).getTimezoneOffset()*60000:19800000)
}
const currentDay=()=>key(wall(Date.now()))
const stamp=d=>Date.parse(d+'T00:00Z')
const label=(d,opts={month:'short',day:'numeric',year:'numeric'})=>new Date(stamp(d)).toLocaleDateString('en-US',{...opts,timeZone:'UTC'})
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let data=JSON.parse(store[snapshotKey()]||'null')
if(data?.user.handle.toLowerCase()!==handle.toLowerCase())data=null
let logStart=""
let today=currentDay(),selected='',days={},solved=new Set(),limit=7
function theme(dark){
 document.documentElement.classList.toggle('dark',dark)
 $('theme').textContent=dark?'☼':'☾'
 store.mode=dark?'dark':'light'
}
theme(store.mode==='dark')
let transitioning=false
$('theme').onclick=async()=>{
 if(transitioning)return
 const dark=store.mode!=='dark'
 const root=document.documentElement
 if(!document.startViewTransition||window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  theme(dark);return
 }
 const {left,top,width,height}=$('theme').getBoundingClientRect()
 const x=left+width/2,y=top+height/2
 const radius=Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)))
 root.style.setProperty('--origin',x+'px '+y+'px')
 root.style.setProperty('--radius',radius+'px')
 transitioning=true
 try{
  const transition=document.startViewTransition(()=>theme(dark))
  await transition.finished
 }catch{theme(dark)}
 finally{transitioning=false}
}
function avatar(user){
 $('initials').textContent=handle.slice(0,2).toUpperCase()
 const photo=$('photo')
 const url=user?.titlePhoto||user?.avatar||''
 if(photo.dataset.source===url)return
 photo.dataset.source=url
 photo.hidden=true
 if(!/^https:\/\/(userpic\.codeforces\.org|codeforces\.com|assets\.leetcode\.com)\//.test(url))return
 photo.onload=()=>{photo.hidden=false}
 photo.onerror=()=>{photo.hidden=true}
 photo.src=url
}
function renderProfile(user){
 avatar(user)
 let streak=0
 for(let t=stamp(today)-(days[today]?0:day);days[key(t)];t-=day)streak++
 $('bio').textContent=[[user.firstName,user.lastName].filter(Boolean).join(' '),user.city,user.country].filter(Boolean).join(' · ')
 $('stats').innerHTML=[[user.total??solved.size,'Solved'],[days[today]?.length||0,'Today'],[streak+'d','Streak'],[user.rating||'Unrated',user.rank||'Rating']].map(([n,l])=>'<div><b>'+esc(n)+'</b>'+esc(l)+'</div>').join('')
}
function render(){
 if(!data)avatar()

 today=currentDay()
 $('date').max=$('plan').max=today
 $('handle').textContent=handle
 $('handle').href=(lc?'https://leetcode.com/u/':'https://codeforces.com/profile/')+encodeURIComponent(handle)
 days={};solved.clear()
 if(data){
 const {user,subs}=data
 for(const {problem:p,creationTimeSeconds:t,verdict} of [...subs].sort((a,b)=>a.creationTimeSeconds-b.creationTimeSeconds)){
 const id=p.contestId+p.index
 if(verdict!=='OK'||solved.has(id))continue
 solved.add(id)
 ;(days[key(wall(t*1000))]??=[]).push({...p,id,t})
 }
 renderProfile(user)
 }
 chart();log();list();dailyProblem()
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
let view={range:'auto',interval:1,graphic:true,spin:true,cycle:0,speed:1,structure:'graph',...JSON.parse(store.display||'{}')}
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
 $('summary').innerHTML=data?[[total,'Solved'],[active,'Active days'],[best,'Best day']].map(([value,name])=>'<span><b>'+value+'</b>'+name+'</span>').join(''):'Waiting for '+platform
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
 if(p.slug)return '<a target="_blank" rel="noopener" href="https://leetcode.com/problems/'+encodeURIComponent(p.slug)+'/">'+esc(p.id)+' · '+esc(p.name)+'</a>'
 let path=p.id.replace(/^(\d+)/,'$1/')
 return '<a target="_blank" rel="noopener" href="https://codeforces.com/problemset/problem/'+encodeURI(path)+'?locale=en">'+esc(p.id)+(p.name?' · '+esc(p.name):'')+'</a>'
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
function validLimits(values){
 return values.length===3&&values.every((n,i)=>Number.isInteger(n)&&n>=1&&n<=9999&&(!i||n>values[i-1]))
}
function rangeNames([easy,medium,hard]){
 return [easy+'–'+(medium-1),medium+'–'+(hard-1),hard+'+']
}
function difficulty(rating){
 if(!Number.isFinite(rating)||rating<limits[0])return -1
 return rating<limits[1]?0:rating<limits[2]?1:2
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
 return '<em class="'+level+'" title="'+level+'">'+(lc?level:p.rating||'Unrated')+'</em>'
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
 $('insights').disabled=$('find').disabled=!data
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
 const ranges=rangeNames(limits)
 ;['Easy','Medium','Hard'].forEach((level,i)=>{
  const goal=goals[i],n=counts[i]
  const row=document.createElement('div')
  row.className='item'
  row.innerHTML='<em class="'+level+'">'+level+'</em><small>'+(lc?'':ranges[i])+'</small><b class="'+(goal&&n>=goal?'met':'')+'">'+n+(goal?' / '+goal:'')+'</b>'
  if(goal){
   const progress=document.createElement('span')
   progress.className='track'
   progress.innerHTML='<span class="tone'+i+'" style="width:'+Math.min(100,100*n/goal)+'%"></span>'
   row.append(progress)
  }
  $('tasks').append(row)
 })
 $('excluded').textContent=excluded?excluded+(lc?' solves without difficulty data.':' of '+items.length+' solves outside the rating ranges or unrated.'):''
}
setInterval(()=>{
 if(currentDay()!==today){
  render()
  if(!$('refresh').disabled)sync()
 }
},30000)
function autoSync(){
 if(view.interval&&document.visibilityState==='visible'&&!dialog.open&&!library.open&&!picker.open&&!$('report').open&&!$('refresh').disabled&&
    (!data||Date.now()-data.time>=view.interval*60000))sync()
}
setInterval(autoSync,30000)
document.addEventListener('visibilitychange',autoSync)
let nextApiTime=0
async function api(path){
 const now=Date.now(),start=Math.max(nextApiTime,now)
 nextApiTime=start+2200
 if(start>now)await new Promise(resolve=>setTimeout(resolve,start-now))
 let response=await fetch('https://codeforces.com/api/'+path,{signal:AbortSignal.timeout(18000)})
 let body=await response.json()
 if(body.status!=='OK')throw Error()
 return body.result
}
const rotation=$('rotation')
function editRotation(){
 const options=Array.from($('structure').options)
 $('rotateInterval').innerHTML=$('cycle').innerHTML
 $('rotateInterval').value=String(view.cycle)
 $('modeList').replaceChildren()
 for(const option of options){
  const label=document.createElement('label')
  label.className='check'
  const input=document.createElement('input')
  input.type='checkbox';input.value=option.value
  input.checked=!view.included||view.included.includes(option.value)
  label.append(input,option.textContent)
  $('modeList').append(label)
 }
 $('cycleError').textContent=''
 rotation.showModal()
}
$('chooseCycle').onclick=$('settingsCycle').onclick=editRotation
$('checkAll').onclick=$('clearAll').onclick=e=>{
 for(const box of $('modeList').querySelectorAll('input'))box.checked=e.target.id==='checkAll'
}
$('cancelRotation').onclick=()=>rotation.close()
$('rotationForm').onsubmit=e=>{
 e.preventDefault()
 const chosen=Array.from($('modeList').querySelectorAll('input:checked'),box=>box.value)
 if(!chosen.length)return $('cycleError').textContent='Choose at least one structure.'
 view.included=chosen
 view.cycle=Number($('rotateInterval').value)
 store.display=JSON.stringify(view)
 window.configureStructure?.(view)
 rotation.close()
}

const dialog=$('preferences')
const inputs=[...dialog.querySelectorAll('#targets input')]
const cutoffs=[...dialog.querySelectorAll('#limits input')]
function previewLimits(){
 const values=cutoffs.map(f=>f.valueAsNumber)
 $('preview').textContent=validLimits(values)?rangeNames(values).map((range,i)=>levels[i]+' '+range).join(' · '):
  'Enter increasing minimums from 1 to 9999.'
}
function fillLimits(values){
 cutoffs.forEach((field,i)=>field.value=values[i])
 previewLimits()
}
$('limits').oninput=previewLimits
$('restore').onclick=()=>fillLimits(standardLimits)
$('editGoals').onclick=()=>{
 $('settings').onclick()
 ;(lc?inputs:cutoffs)[0].focus()
}
$('settings').onclick=()=>{
 $('range').value=view.range
 $('interval').value=view.interval
 $('graphic').checked=view.graphic
 $('spin').checked=view.spin
 $('structure').value=view.structure
 $('username').value=handle
 fillLimits(limits)
 inputs.forEach((field,i)=>field.value=goals[i])
 $('dailyLevel').value=dailyLevel
 $('timezone').value=timezone
 $('error').textContent=''
 dialog.showModal()
 dialog.scrollTop=0
}
$('username').onchange=()=>{
 const saved=JSON.parse(store[prefs($('username').value)]||'null')||defaults
 if(saved){
  fillLimits(lc?standardLimits:saved.limits||standardLimits)
  inputs.forEach((field,i)=>field.value=saved.goals[i])
  $('dailyLevel').value=saved.dailyLevel||'auto'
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
 const nextLimits=lc?standardLimits:cutoffs.map(field=>field.valueAsNumber)
 if(!validLimits(nextLimits)){
  ;(lc?inputs:cutoffs)[0].focus()
  return $('error').textContent='Easy must start below Medium, and Medium below Hard.'
 }
 const changes={name:$('username').value,goals:next,limits:nextLimits,dailyLevel:$('dailyLevel').value,timezone:$('timezone').value,
  display:{...view,range:$('range').value,interval:Number($('interval').value),graphic:$('graphic').checked,spin:$('spin').checked,structure:$('structure').value}}
 if(changes.name===handle){
  saveOptions(changes);render()
  if(verifiedDay!==handle+':'+today&&!$('refresh').disabled)sync()
 }else sync(changes)
}
function saveOptions(changes){
 dailyLevel=changes.dailyLevel||'auto'
 goals=changes.goals;timezone=changes.timezone;limits=changes.limits||standardLimits
 if(changes.display){
  view=changes.display;store.display=JSON.stringify(view);applyView()
 }
 store[prefs(handle)]=JSON.stringify({goals,timezone,limits,dailyLevel})
 store[scope+'activeHandle']=handle
 selected=logStart='';limit=7;$('daily').scrollTop=0
 dialog.close()
 window.refreshContestView?.()
}
async function sync(changes){
 const id=++request
 const name=changes?.name||handle
 const previous=$('status').textContent
 $('refresh').disabled=true;$('status').textContent='Syncing…'
 if(changes){$('save').disabled=true;$('error').textContent='Checking profile…'}
 try{
 // Check new handles before switching. On startup only submissions gate the daily pick.
 const profile=()=>api('user.info?handles='+encodeURIComponent(name)).then(rows=>rows[0])
 const result=lc?await leetProfile(name):null
 const user=lc?result.user:changes?await profile():data?.user||{handle:name}
 if(id!==request)return
 const history=lc?result.history:await api('user.status?handle='+encodeURIComponent(name))
 if(id!==request)return
 const subs=history.filter(s=>s.verdict==='OK').map(({problem,creationTimeSeconds,verdict})=>({problem,creationTimeSeconds,verdict}))
 handle=user.handle
 if(changes)saveOptions(changes)
 verifiedDay=handle+':'+currentDay()
 data={user,subs,failures:result?.failures,retries:retryRows(history),time:Date.now()};render()
 if(!lc&&!changes){
  // Give an uncached daily catalog the next API slot before refreshing the avatar.
  Promise.resolve(pendingCatalog).catch(()=>{}).then(()=>{
   if(id===request)return profile()
  }).then(fresh=>{
   if(!fresh||id!==request)return
   data.user=fresh
   renderProfile(fresh)
   try{store[snapshotKey()]=JSON.stringify(data)}catch{}
  }).catch(()=>{})
 }
 $('status').textContent='Synced '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})
 try{store[snapshotKey()]=JSON.stringify(data)}catch{}
 }catch{
 if(id!==request)return
 if(changes){
  $('error').textContent='Could not load this profile. Check the handle or retry in a few seconds.'
  $('status').textContent=previous==='Syncing…'?'Ready':previous
 }else{
  $('status').textContent=data?'Cached '+label(key(wall(data.time))):'Sync failed'
  if(verifiedDay!==handle+':'+today)dailyMessage('Sync to check your solve history.',true)
  if(!data)$('daily').textContent=platform+' unavailable. Try refreshing.'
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
 if($('bucket').value==='saved')return savedProblems().map(p=>({...p,date:key(wall(p.t*1000))}))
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
 const saved=new Set(savedProblems().map(p=>p.id))
 const chunk=matches.slice(shown,shown+40)
 $('results').insertAdjacentHTML('beforeend',chunk.map(p=>
  '<div class="item"><div>'+link(p)+'<small>'+esc([label(p.date),...(p.count?[p.count+' attempt'+(p.count===1?'':'s'),p.verdict]:[]),...(p.tags||[])].join(' · '))+'</small></div>'+ratingBadge(p)+star(p,saved)+'</div>').join(''))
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
 if(lc)for(const row of rows)row.splice(3,1)
 const csv=rows.map(row=>row.map(csvCell).join(',')).join('\r\n')
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a')
 a.href=url;a.download=handle+'-'+$('bucket').value+'.csv';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),10000)
}
// Bookmarks are independent of synced submissions and scoped to a handle.
function savedKey(){return scope+'saved:'+handle.toLowerCase()}
function savedProblems(){return JSON.parse(store[savedKey()]||'[]')}
function star(p,saved){
 const on=saved.has(p.id)
 return '<button class="star" data-id="'+p.id+'" aria-pressed="'+on+'" aria-label="'+(on?'Unsave ':'Save ')+p.id+'">'+(on?'★':'☆')+'</button>'
}
let suggestions=[],catalog=null
function toggleSaved(e){
 const button=e.target.closest('.star')
 if(!button)return
 const id=button.dataset.id
 const p=[...suggestions,...matches].find(p=>p.id===id)
 if(!p)return
 const saved=savedProblems()
 const index=saved.findIndex(p=>p.id===id)
 if(index<0)saved.unshift({id,slug:p.slug,name:p.name,rating:p.rating,tags:p.tags,t:Math.floor(Date.now()/1000)})
 else saved.splice(index,1)
 try{store[savedKey()]=JSON.stringify(saved)}catch{return alert('Unable to save. Check browser storage.')}
 if(library.open&&$('bucket').value==='saved')return filterProblems()
 button.setAttribute('aria-pressed',index<0)
 button.setAttribute('aria-label',(index<0?'Unsave ':'Save ')+id)
 button.textContent=index<0?'★':'☆'
}
$('results').onclick=$('suggestions').onclick=toggleSaved
const picker=$('picker')
function candidates(problems,level,topic){
 return problems.filter(p=>p.contestId&&p.type==='PROGRAMMING'&&difficulty(p.rating)===level&&
  !solved.has(p.contestId+p.index)&&!p.tags?.includes('*special')&&(!topic||p.tags?.includes(topic)))
}
function suggest(){
 if(!catalog)return
 const level=Number($('pickLevel').value)
 const pool=candidates(catalog,level,$('pickTag').value)
 const size=pool.length
 const previous=new Set(suggestions.map(p=>p.id))
 const fresh=pool.filter(p=>!previous.has(p.contestId+p.index))
 const options=fresh.length>=3?fresh:pool
 suggestions=[]
 while(options.length&&suggestions.length<3){
  const [p]=options.splice(Math.floor(Math.random()*options.length),1)
  suggestions.push({...p,id:p.contestId+p.index})
 }
 const saved=new Set(savedProblems().map(p=>p.id))
 $('suggestions').innerHTML=suggestions.map(p=>'<div class="item"><div>'+link(p)+'<small>'+
  esc(p.tags.join(' · '))+'</small></div>'+ratingBadge(p)+star(p,saved)+'</div>').join('')
 $('pickStatus').textContent=suggestions.length?(lc?levels[level]+' · No tracked solve':rangeNames(limits)[level]+' · Unsolved'):'No matches. Try another range or topic.'
 $('shuffle').disabled=size<=3
}
// The picker and daily challenge share one public problem catalog.
let pendingCatalog
async function catalogSource(){
 const url='https://codeforces.com/api/problemset.problems?lang=en'
 let cache
 try{
  cache=await window.caches.open('forceboard-problems-v1')
  const cached=await cache.match(url)
  if(cached&&Date.now()-Number(cached.headers.get('saved-at'))<3*day){
   const problems=await cached.json()
   if(Array.isArray(problems))return {problems}
  }
 }catch{} // Storage can be disabled or full.
 const result=await api('problemset.problems?lang=en')
 if(cache&&Array.isArray(result.problems)){
  cache.put(url,new Response(JSON.stringify(result.problems),{headers:{'saved-at':String(Date.now())}})).catch(()=>{})
 }
 return result
}
async function getCatalog(){
 if(catalog)return catalog
 if(!pendingCatalog){
  pendingCatalog=(lc?leetCatalog():catalogSource()).then(result=>{
   if(!Array.isArray(result.problems))throw Error('Missing catalog')
   catalog=result.problems.filter(hasEnglishStatement)
   const tags=[...new Set(catalog.flatMap(p=>p.tags||[]))].filter(t=>!t.startsWith('*')).sort()
   $('pickTag').innerHTML='<option value="">All topics</option>'+tags.map(tag=>'<option>'+esc(tag)+'</option>').join('')
   return catalog
  }).finally(()=>pendingCatalog=null)
 }
 return pendingCatalog
}
function hasEnglishStatement(p){
 if(p.slug)return true
 const id=p.id||String(p.contestId)+p.index
 return typeof englishIds!=='undefined'&&englishIds.has(id)&&!/[\p{Script=Cyrillic}]/u.test(p.name)
}
function dailyChoice(problems,user,date,accepted,recent,previous=[],band=null){
 const names=new Set(accepted.map(p=>p.name?.trim().toLowerCase()).filter(Boolean))
 const ids=new Set(accepted.map(p=>p.contestId+p.index))
 const ratings=recent.map(p=>p.rating).filter(Number.isFinite).sort((a,b)=>a-b)
 const target=problems[0]?.slug?(ratings[Math.floor(ratings.length/2)]||2):(ratings.length?ratings[Math.floor(ratings.length/2)]:800)+100
 const available=problems.filter(p=>(!band||(p.rating>=band[0]&&p.rating<band[1]))&&p.type==='PROGRAMMING'&&p.contestId&&p.rating&&
  !p.tags?.includes('*special')&&!ids.has(p.contestId+p.index)&&!names.has(p.name.trim().toLowerCase()))
 if(!available.length)return null
 const fresh=available.filter(p=>!previous.includes(p.contestId+p.index))
 const pool=fresh.length?fresh:available
 const delta=pool.reduce((d,p)=>Math.min(d,Math.abs(p.rating-target)),Infinity)
 const picks=pool.filter(p=>Math.abs(p.rating-target)===delta).sort((a,b)=>a.contestId-b.contestId||a.index.localeCompare(b.index))
 let seed=2166136261
 for(const c of user.toLowerCase()+date)seed=Math.imul(seed^c.charCodeAt(0),16777619)
 const p=picks[(seed>>>0)%picks.length]
 return {slug:p.slug,name:p.name,rating:p.rating,id:p.contestId+p.index,date}
}
let verifiedDay='',challengeRequest=0
function challengeStats(records,date){
 const dates=new Set(records.filter(r=>r.solvedOn===r.date&&r.date<=date).map(r=>r.date))
 let current=0,best=0,run=0,last
 for(const d of [...dates].sort()){
  const now=stamp(d)
  run=now-last===day?run+1:1
  best=Math.max(best,run)
  last=now
 }
 for(let t=stamp(date)-(dates.has(date)?0:day);dates.has(key(t));t-=day)current++
 return {current,best,onTime:dates.size}
}
function challengeSlot(){return scope+'challenge:'+handle.toLowerCase()}
function readChallenges(){return JSON.parse(store[challengeSlot()]||'[]')}
function reconcileChallenges(records,submissions){
 const first=new Map()
 for(const s of submissions){
  if(s.verdict!=='OK')continue
  const id=s.problem.contestId+s.problem.index
  first.set(id,Math.min(first.get(id)??Infinity,s.creationTimeSeconds*1000))
 }
 return records.map(p=>{
  const t=first.get(p.id)
  const reference=t??Date.now()
  const offset=p.offset??(wall(reference)-reference)
  const solvedOn=t==null?null:key(t+offset)
  return {...p,offset,solvedOn}
 })
}
function showStreak(records){
 const {current}=challengeStats(records,today)
 $('challengeStreak').textContent=current+'-day streak'
 if($('archive').open)showHistory()
}
function showHistory(){
 const records=readChallenges().sort((a,b)=>b.date.localeCompare(a.date))
 const stats=challengeStats(records,today)
 $('challengeStats').innerHTML=[[stats.current,'Current streak'],[stats.best,'Best streak'],[stats.onTime,'On time']].map(([n,title])=>'<div><b>'+n+'</b>'+title+'</div>').join('')
 const filter=$('historyFilter').value
 const rows=records.filter(p=>filter==='all'||(filter==='solved'?!!p.solvedOn:!p.solvedOn))
 $('historyList').innerHTML=rows.map(p=>{
  const status=p.solvedOn===p.date?'Solved on time':p.solvedOn?'Solved '+label(p.solvedOn):p.date===today?'Open':'Missed'
  return '<div class="item"><div><small>'+label(p.date)+' · '+(p.slug?levels[p.rating-1]:p.rating)+'</small>'+link(p)+'</div><span class="'+(p.solvedOn?'success':'')+'">'+status+'</span></div>'
 }).join('')||'<p>No challenges to show yet.</p>'
}
$('historyButton').onclick=()=>{
 $('historyFilter').value='all'
 showHistory()
 $('archive').showModal()
}
$('historyFilter').onchange=showHistory
$('archiveClose').onclick=()=>$('archive').close()

function dailyMessage(message,retry=false){
 $('dailyName').textContent=message
 $('dailyAction').replaceChildren()
 if(retry){
  const button=document.createElement('button')
  button.textContent='Retry';button.onclick=()=>sync()
  $('dailyAction').append(button)
 }
}
async function dailyProblem(){
 const run=++challengeRequest
 const slot=challengeSlot()
 let history=readChallenges()
 showStreak(history)
 if(verifiedDay!==handle+':'+today){
  const saved=history.find(p=>p.date===today)
  if(saved&&(saved.solvedOn===today||hasEnglishStatement(saved)))showDaily(saved,saved.solvedOn===today,true)
  else dailyMessage('Checking your solves…')
  return
 }
 history=reconcileChallenges(history,data.subs)
 store[slot]=JSON.stringify(history)
 showStreak(history)
 let pick=history.find(p=>p.date===today)
 const accepted=data.subs.map(s=>s.problem)
 const completed=pick?.solvedOn===today
 const band=dailyLevel==='auto'?null:[limits[+dailyLevel],limits[+dailyLevel+1]??Infinity]
 const mismatch=pick&&(band?difficulty(pick.rating)!==+dailyLevel:(pick.policy||'auto')!=='auto')
 if(!pick||(!completed&&(!hasEnglishStatement(pick)||mismatch||accepted.some(p=>p.contestId+p.index===pick.id||p.name===pick.name)))){
  dailyMessage('Finding an unsolved problem…')
  try{
   if(run!==challengeRequest)return
   const problems=await getCatalog()
   if(run!==challengeRequest)return
   pick=dailyChoice(problems,handle,today,accepted,solvedRows().slice(0,20),history.slice(0,30).map(p=>p.id),band)
   if(!pick)return dailyMessage('No English matches. Try another difficulty.')
   const now=Date.now()
   pick.offset=wall(now)-now
   pick.policy=dailyLevel
   history=[pick,...history.filter(p=>p.date!==today)]
   store[slot]=JSON.stringify(history)
   showStreak(history)
  }catch{
   if(run===challengeRequest)dailyMessage('Daily problem unavailable.',true)
   return
  }
 }
 showDaily(pick,completed)
}
function showDaily(pick,completed,checking=false){
 $('dailyName').textContent=pick.id+' · '+pick.name
 const level=levels[difficulty(pick.rating)]||'Other'
 const url=pick.slug?'https://leetcode.com/problems/'+encodeURIComponent(pick.slug)+'/':'https://codeforces.com/problemset/problem/'+encodeURI(pick.id.replace(/^(\d+)/,'$1/'))+'?locale=en'
 $('dailyAction').innerHTML='<em class="'+level+'">'+level+(pick.slug?'':' · '+pick.rating)+'</em>'+
  (completed?'<b>✓ Solved today</b>':'<a target="_blank" rel="noopener" href="'+url+'">'+(checking?'Open · checking status…':pick.slug?'Solve on LeetCode':'Solve on Codeforces')+'</a>')
}

async function loadSuggestions(topic=''){
 if(!catalog){
  $('pickStatus').textContent='Loading '+platform+' problems…'
  $('shuffle').disabled=$('pickLevel').disabled=$('pickTag').disabled=true
  try{
   await getCatalog()
  }catch{
   $('pickStatus').textContent=platform+' unavailable. Try again in a moment.'
   $('shuffle').textContent='Retry'
   return
  }finally{
   $('shuffle').disabled=$('pickLevel').disabled=$('pickTag').disabled=false
  }
 }
 if(topic)$('pickTag').value=topic
 $('shuffle').textContent='Shuffle'
 suggest()
}
function openPicker(topic=''){
 const counts=breakdown(days[today]||[])
 const next=goals.findIndex((goal,i)=>counts[i]<goal)
 $('pickLevel').innerHTML=levels.slice(0,3).map((level,i)=>'<option value="'+i+'">'+level+'</option>').join('')
 $('pickLevel').value=String(Math.max(next,0))
 $('pickTag').value=''
 picker.showModal()
 loadSuggestions(topic)
}
$('find').onclick=()=>openPicker()
$('shuffle').onclick=()=>loadSuggestions()
$('pickLevel').onchange=$('pickTag').onchange=suggest
$('closePicker').onclick=()=>picker.close()
// Compare equal-length calendar windows in the active handle's chosen time zone.
function periodStats(end,n){
 const counts=[0,0,0,0],tags=new Map()
 let total=0,streak=0,longest=0,goalDays=0,active=0
 for(let i=n-1;i>=0;i--){
  const items=days[key(end-i*day)]||[]
  const split=breakdown(items)
  split.forEach((count,j)=>counts[j]+=count)
  total+=items.length
  if(items.length){active++;streak++}else streak=0
  longest=Math.max(streak,longest)
  if(goals.every((goal,j)=>split[j]>=goal))goalDays++
  for(const p of items)for(const tag of p.tags||[]){
   if(!tag.startsWith('*'))tags.set(tag,(tags.get(tag)||0)+1)
  }
 }
 return {total,active,longest,goalDays,counts,topics:[...tags].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,6)}
}
$('insights').onclick=()=>{
 const n=Number($('period').value),end=stamp(today)
 const current=periodStats(end,n),previous=periodStats(end-n*day,n)
 $('reportDates').textContent=label(key(end-(n-1)*day))+' – '+label(today)+' · vs. prior '+n+' days'
 $('metrics').innerHTML=[['total','Solved'],['active','Active days'],['longest','Longest streak (days)'],['goalDays','Goals met (days)']].map(([field,name])=>{
  const delta=current[field]-previous[field]
  return '<div>'+name+'<b>'+current[field]+' <small>'+(delta>0?'+':'')+(delta||'No change')+'</small></b></div>'
 }).join('')
 $('mix').innerHTML=levels.map((level,i)=>'<div><span>'+level+'</span><span class="meter"><span class="tone'+i+'" style="width:'+100*current.counts[i]/(current.total||1)+'%"></span></span><b>'+current.counts[i]+'</b></div>').join('')
 $('topics').replaceChildren()
 if(!current.topics.length)$('topics').textContent='No tagged solves in this period.'
 for(const [tag,count] of current.topics){
  const button=document.createElement('button')
  button.textContent=tag+' · '+count
  button.onclick=()=>{$('report').close();openPicker(tag)}
  $('topics').append(button)
 }
 $('report').showModal()
}
$('closeReport').onclick=()=>$('report').close()
render();sync()
