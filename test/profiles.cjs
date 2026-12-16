// Run with node --test. Stub the browser and API to avoid touching real profiles.
const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')
test('sync rebuilds practice goals from distinct daily solves per profile',async()=>{
 const elements={}
 let ratings=[800,900,1000,1000,1000,1100,1200,1400,1500,undefined]
 const time=Date.parse('2026-12-16T08:00Z')/1000
 const history=()=>ratings.map((rating,i)=>({problem:{rating,contestId:i+1,index:'A'},creationTimeSeconds:time,verdict:'OK'}))
 const element=()=>({
  dataset:{},addEventListener(){},style:{setProperty(){}},classList:{toggle(){}},setAttribute(){},
  append(){},replaceChildren(){},querySelectorAll(){return []},close(){}
 })
 const context=vm.createContext({
  window:null,localStorage:{},setInterval(){},setTimeout:fn=>fn(),AbortSignal,
  document:{addEventListener(){},documentElement:element(),createElement:element,getElementById:id=>elements[id]??=element()},
  fetch:async url=>({json:async()=>({
   status:url.endsWith('invalid')?'FAILED':'OK',
   result:url.includes('user.info')?[{handle:url.split('=').pop()}]:url.endsWith('second')?[]:[...history(),...history()]
  })})
 })
 context.window=context
 const run=code=>vm.runInContext(code,context)
 for(const file of ['config','app'])run(fs.readFileSync(path.join(__dirname,'../dist',file+'.js'),'utf8'))
 await run('sync()')
 run("choose('2026-12-16')")
 assert.equal(elements.count.textContent,'10 solved · 3 to go')
 assert.equal(elements.weeklyTotal.textContent,'10 solved')
 assert.equal(run("periodStats(stamp('2026-12-16'),30).total"),10)
 assert.equal(run("periodStats(stamp('2026-12-15'),30).total"),0)
 assert.equal(run("periodStats(stamp('2026-12-16'),30).goalDays"),0)
 assert.equal(run("JSON.stringify(breakdown(days['2026-12-16']))"),'[5,3,1,1]')
 assert.equal(elements.plan.value,elements.date.value)
 assert.match(elements.excluded.textContent,/1 of 10/)
 assert.match(elements.daily.innerHTML,/10 solved/)
 assert.equal(run('JSON.stringify([800,801,1099,1100,1101,1499,1500,1800,undefined].map(difficulty))'),'[0,0,0,1,1,1,2,2,-1]')
 assert.equal(run('validLimits([800,800,1400])'),false)
 assert.equal(run('validLimits([900,1200,1000])'),false)
 assert.equal(run('validLimits([900,1200,1600])'),true)
 run("saveOptions({goals,timezone,limits:[900,1200,1600]});render();choose('2026-12-16')")
 assert.equal(run("JSON.stringify(breakdown(days['2026-12-16']))"),'[5,3,0,2]')
 assert.deepEqual(JSON.parse(context.localStorage['preferences:msaimanish']).limits,[900,1200,1600])
 assert.equal(run("candidates([{contestId:1,index:'A',type:'PROGRAMMING',rating:900},{contestId:21,index:'A',type:'PROGRAMMING',rating:1000}],0,'').length"),1)
 run("saveOptions({goals,timezone,limits:standardLimits});render();choose('2026-12-16')")
 ratings=[800,900,1000,1100,1200,1300,1400,1400,1500,1700]
 await run('sync()')
 assert.equal(elements.count.textContent,'10 solved · Goal reached')
 assert.equal(run("periodStats(stamp('2026-12-16'),30).goalDays"),1)
 ratings.push(900,1800)
 await run('sync()')
 assert.equal(elements.count.textContent,'12 solved · Goal reached')
 ratings=[900,800]
 await run('sync()')
 assert.equal(elements.count.textContent,'2 solved · 8 to go')
 run("choose('2026-12-15')")
 assert.equal(elements.count.textContent,'0 solved · 10 to go')
 await run("sync({name:'second',goals:[2,2,1],timezone:'local'})")
 assert.equal(elements.count.textContent,'0 solved · 5 to go')
 assert.equal(context.localStorage.activeHandle,'second')
 await run("sync({name:'invalid',goals:[1,1,1],timezone:'local'})")
 assert.equal(elements.handle.textContent,'second')
 await run("sync({name:defaults.handle,goals:defaults.goals,timezone:defaults.timezone})")
 run("choose('2026-12-16')")
 assert.equal(elements.count.textContent,'2 solved · 8 to go')
 assert.equal(run("key(wall(Date.parse('2026-12-16T19:00Z')))"),'2026-12-17')
})
test('retry list groups failures and excludes solved or pending problems',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../dist/app.js'),'utf8')
 const retry=vm.runInNewContext(source.slice(source.indexOf('function retryRows'),source.indexOf('function problemRows'))+';retryRows')
 const sub=(index,verdict,creationTimeSeconds)=>({problem:{contestId:123,index},verdict,creationTimeSeconds})
 const rows=retry([sub('B','OK',3),sub('B','WRONG_ANSWER',1),sub('A','TIME_LIMIT_EXCEEDED',5),sub('A','WRONG_ANSWER',1),sub('C','TESTING',6)])
 assert.equal(rows.length,1)
 assert.equal(rows[0].id,'123A')
 assert.equal(rows[0].count,2)
 assert.equal(rows[0].verdict,'time limit exceeded')
})
test('daily pick excludes accepted IDs, duplicate names, specials and recent picks',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../dist/app.js'),'utf8')
 const pick=vm.runInNewContext(source.slice(source.indexOf('function dailyChoice('),source.indexOf('let verifiedDay'))+';dailyChoice')
 const problem=(n,name,tags=[])=>({name,contestId:n,index:'B',rating:900,type:'PROGRAMMING',tags})
 const problems=[problem(1,'accepted'),problem(2,'accepted'),problem(3,'special',['*special']),problem(4,'new'),problem(5,'yesterday')]
 const args=['test','2026-12-16',[problems[0]],[],['5B']]
 assert.equal(pick(problems,...args).id,'4B')
 assert.equal(pick(problems.slice().reverse(),...args).id,'4B')
 assert.equal(pick(problems.slice(0,3),...args),null)
})
