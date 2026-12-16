const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,'../dist',file+'.js'),'utf8')
const src=read('app')
const start=src.indexOf('function dailyChoice')
const ctx={TextEncoder,day:86400000,stamp:d=>Date.parse(d+'T00:00Z'),key:t=>new Date(t).toISOString().slice(0,10),wall:t=>t+19800000,store:{}}
vm.runInNewContext(src.slice(start,src.indexOf('function showStreak'))+read('contests').split(';(()=>')[0],ctx)
test('challenge streak spans month boundaries, resets after a miss, excludes late solves',()=>{
 const rows=['2026-11-30','2026-12-01','2026-12-02','2026-12-03','2026-12-04'].map((date,i)=>({date,id:i+'A'}))
 const subs=['2026-11-29T19:00Z','2026-12-01T08:00Z','2026-12-03T08:00Z','2026-12-03T10:00Z'].map((t,i)=>({verdict:'OK',problem:{contestId:i,index:'A'},creationTimeSeconds:Date.parse(t)/1000}))
 const history=ctx.reconcileChallenges(rows,subs)
 assert.equal(history[0].solvedOn,'2026-11-30')
 assert.equal(history[2].solvedOn,'2026-12-03')
 assert.equal(history[4].solvedOn,null)
 const stats=ctx.challengeStats(history,'2026-12-04')
 assert.equal(stats.current,1)
 assert.equal(stats.best,2)
 assert.equal(stats.onTime,3)
 assert.equal(ctx.challengeStats(history,'2026-12-05').current,0)
})
test('daily problem stays inside selected rating band and excludes accepted problems',()=>{
 const pool=[800,1000,1100,1400,1500,1800].map(rating=>({rating,contestId:rating,index:'A',name:String(rating),type:'PROGRAMMING'}))
 const pick=band=>ctx.dailyChoice(pool,'demo','2026-12-16',[pool[2]],[],[],band)
 assert.equal(pick([800,1100]).rating,800)
 assert.equal(pick([1100,1500]).rating,1400)
 assert.equal(pick([1500,Infinity]).rating,1500)
 assert.equal(pick([1100,1200]),null)
})
test('live and upcoming contests open the registration schedule, including in calendars',()=>{
 for(const c of [{name:'ICPC, Online & Teams',phase:'CODING',id:1},{name:'Round 1142 (Div. 2)',phase:'BEFORE',id:2}]){
  const url=new URL(ctx.contestUrl(c))
  assert.equal(url.origin+url.pathname,'https://codeforces.com/contests')
  assert.equal(decodeURIComponent(url.hash),'#:~:text='+c.name)
  const event=ctx.contestCalendar({...c,startTimeSeconds:3600,durationSeconds:7200},0)
  assert.ok(event.replace(/\r\n /g,'').includes('URL:'+url.href))
 }
})
test('contest schedule excludes ended contests, matches divisions and exports UTC reminders',()=>{
 const item={id:23,phase:'BEFORE',startTimeSeconds:3600,durationSeconds:7200,name:'Round, Div. 2'}
 const rows=[item,{...item,phase:'FINISHED'},{...item,name:'Div. 3'}]
 assert.equal(ctx.availableContests(rows,5000000,'2').length,1)
 assert.equal(ctx.availableContests(rows,10800000).length,0)
 const event=ctx.contestCalendar(item,0)
 assert.ok(event.includes('DTSTART:19700101T010000Z'))
 assert.ok(event.includes('DTEND:19700101T030000Z'))
 assert.ok(event.includes('TRIGGER:-PT15M'))
 assert.ok(event.includes('SUMMARY:Round\\, Div. 2'))
})
test('today’s saved pick appears while solves are pending, without assigning a new one',async()=>{
 const saved={date:'2026-12-16',id:'17B',rating:1200,name:'Test'}
 const elements={dailyName:{},dailyAction:{}}
 const context={today:saved.date,challengeRequest:0,challengeSlot:()=>'',readChallenges:()=>[saved],
  showStreak(){},handle:'demo',verifiedDay:'',levels:['Easy','Medium'],difficulty:()=>1,$:id=>elements[id]}
 await vm.runInNewContext(src.slice(src.indexOf('async function dailyProblem'),src.indexOf('async function loadSuggestions'))+';dailyProblem()',context)
 assert.equal(elements.dailyName.textContent,'17B · Test')
 assert.match(elements.dailyAction.innerHTML,/checking status/)
})
test('public catalog cache skips the network until stale and survives storage denial',async()=>{
 let calls=0,age=0
 const cached={headers:{get:()=>Date.now()-age},json:async()=>['saved']}
 const cache={match:async()=>cached,put:async()=>{}}
 const context={window:{caches:{open:async()=>cache}},day:86400000,Response,api:async()=>{calls++;return {problems:['fresh']}}}
 const load=vm.runInNewContext(src.slice(src.indexOf('async function catalogSource'),src.indexOf('async function getCatalog'))+';catalogSource',context)
 assert.equal((await load()).problems[0],'saved')
 assert.equal(calls,0)
 age=4*context.day
 assert.equal((await load()).problems[0],'fresh')
 delete context.window.caches
 assert.equal((await load()).problems[0],'fresh')
 assert.equal(calls,2)
})
test('contest card starts immediately and falls back to Codeforces on static hosts',async()=>{
 for(const ok of [true,false]){
  const calls=[],elements={},row={name:'Upcoming',id:1,startTimeSeconds:Date.now()/1000+600,durationSeconds:3600,phase:'BEFORE'}
  const context={window:{},document:{addEventListener(){}},store:{},setInterval(){},AbortSignal,
   timezone:'local',esc:x=>x,$:id=>elements[id]??={},
   fetch:async url=>{calls.push(url);return {ok,json:async()=>[row]}},
   api:async path=>{calls.push(path);return [row]}}
  vm.runInNewContext(read('contests'),context)
  assert.equal(calls[0],'api/schedule')
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(calls.length,ok?1:2)
  assert.match(elements.nextContest.innerHTML,/Upcoming/)
 }
})
