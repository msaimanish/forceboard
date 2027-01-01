// Codeforces supplies UTC start times and durations in seconds.
function availableContests(entries,now,division=''){
 return entries.filter(c=>['BEFORE','CODING'].includes(c.phase)&&
  (c.startTimeSeconds+c.durationSeconds)*1000>now&&
  (!division||(c.leetcode?c.name.toLowerCase().startsWith(division+' '):new RegExp('div[.]?\\s*'+division+'\\b','i').test(c.name))))
  .sort((a,b)=>a.startTimeSeconds-b.startTimeSeconds||a.id-b.id)
}
// Link to registration on the schedule, since contest rooms can open a problem.
function contestUrl(c){
 if(c.leetcode)return 'https://leetcode.com/contest/'+encodeURIComponent(c.id)+'/'
 const name=encodeURIComponent(c.name.trim()).replace(/[-!'()*]/g,ch=>'%'+ch.charCodeAt(0).toString(16).toUpperCase())
 return 'https://codeforces.com/contests#:~:text='+name
}
function contestCalendar(c,now){
 const utc=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z')
 const title=c.name.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,'\\$&')
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Forceboard//Contests//EN',
  'BEGIN:VEVENT','UID:'+(c.leetcode?'lc-':'cf-')+c.id+'@forceboard.vercel.app','DTSTAMP:'+utc(now),
  'DTSTART:'+utc(c.startTimeSeconds*1000),'DTEND:'+utc((c.startTimeSeconds+c.durationSeconds)*1000),
  'SUMMARY:'+title,'URL:'+contestUrl(c),
  'BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:'+(c.leetcode?'LeetCode':'Codeforces')+' contest starts in 15 minutes',
  'END:VALARM','END:VEVENT','END:VCALENDAR']
 const enc=new TextEncoder()
 return lines.map(line=>{
  let out='',len=0
  for(const ch of line){
   const bytes=enc.encode(ch).length
   if(len+bytes>75){out+='\r\n ';len=1}
   out+=ch;len+=bytes
  }
  return out
 }).join('\r\n')+'\r\n'
}
;(()=>{
 const cache=JSON.parse(store[scope+'contestCache']||'null')
 let entries=cache?.entries||[],fetched=cache?.time||0,loading=false,failed=false
 const dialog=$('schedule')
 function time(c){
  const zone=timezone==='local'?undefined:'Asia/Kolkata'
  return new Date(c.startTimeSeconds*1000).toLocaleString('en-US',{
   timeZone:zone,month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'
  })
 }
 function countdown(c,now){
  const diff=c.startTimeSeconds*1000-now
  const live=diff<=0
  const mins=Math.max(1,Math.ceil((diff+(live?c.durationSeconds*1000:0))/60000))
  const d=Math.floor(mins/1440),h=Math.floor(mins%1440/60),m=mins%60
  return (live?'Ends in ':'In ')+(d?d+'d ':'')+(h?h+'h ':'')+(d?'':m+'m')
 }
 function title(c){
  return '<a target="_blank" rel="noopener" title="View registration on '+platform+'" href="'+contestUrl(c)+'">'+esc(c.name)+'</a>'
 }
 function paint(){
  const now=Date.now(),all=availableContests(entries,now),next=all[0]
  const empty=failed?'Contest feed unavailable':loading?'Loading contests…':'No contests scheduled'
  $('nextContest').innerHTML=next?title(next):empty
  $('countdown').textContent=next?countdown(next,now):''
  $('contestTag').textContent=next&&next.startTimeSeconds*1000<=now?'Live contest':'Next contest'
  $('contestTime').textContent=next?(failed?'Cached · ':'')+time(next):''
  $('allContests').textContent=all.length?'Contests ('+all.length+')':'Contests'
  if(!dialog.open)return
  $('scheduleNote').textContent=failed?'Refresh failed. Showing any saved contests.':
   loading?'Updating schedule…':fetched?'Updated '+new Date(fetched).toLocaleTimeString():''
  const list=availableContests(entries,now,$('division').value)
  $('contestList').replaceChildren()
  if(!list.length)$('contestList').textContent=next?'No contests match this filter.':empty
  for(const c of list){
   const row=document.createElement('div')
   row.className='item'
   row.innerHTML='<div>'+title(c)+'<small>'+esc(time(c))+' · '+Math.round(c.durationSeconds/60)+' min</small><small class="remaining">'+countdown(c,now)+'</small></div>'
   const button=document.createElement('button')
   button.textContent='Calendar'
   button.title='Download calendar event (.ics)'
   button.onclick=()=>{
    const url=URL.createObjectURL(new Blob([contestCalendar(c,Date.now())],{type:'text/calendar;charset=utf-8'}))
    const a=document.createElement('a')
    a.href=url;a.download=platform.toLowerCase()+'-'+c.id+'.ics';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),10000)
   }
   row.append(button);$('contestList').append(row)
  }
 }
 async function refresh(){
  if(loading)return
  loading=true;$('reloadContests').disabled=true;paint()
  try{
   let rows
   try{
    const response=await fetch(lc?'api/leetcode?feed=contests':'api/schedule',{signal:AbortSignal.timeout(4000)})
    if(!response.ok)throw Error()
    rows=await response.json()
    if(!Array.isArray(rows))throw Error()
   }catch{
    if(lc)throw Error()
    // Static hosts and temporary edge failures use the original API.
    rows=await api('contest.list?gym=false')
   }
   if(lc)rows.push(...entries.filter(c=>c.startTimeSeconds*1000<=Date.now()&&!rows.some(r=>r.id===c.id)))
   entries=availableContests(rows,Date.now())
   failed=false;fetched=Date.now()
   try{store[scope+'contestCache']=JSON.stringify({entries,time:fetched})}catch{}
  }catch{failed=true}
  finally{loading=false;$('reloadContests').disabled=false;paint()}
 }
 $('allContests').onclick=()=>{dialog.showModal();paint();if(failed||!fetched)refresh()}
 $('scheduleClose').onclick=()=>dialog.close()
 $('division').onchange=paint
 $('reloadContests').onclick=refresh
 window.refreshContestView=paint
 function check(){
  if(document.hidden)return
  if(Date.now()-fetched>15*60000&&!failed)refresh()
  else paint()
 }
 document.addEventListener('visibilitychange',check)
 setInterval(check,60000)
 if(fetched)paint()
 check()
})()
