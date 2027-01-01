const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const read=file=>fs.readFileSync(__dirname+'/../dist/'+file+'.js','utf8')

test('LeetCode keeps distinct tracked solves and retries across refreshes, isolated from Codeforces',async()=>{
 const element=()=>({
  dataset:{},options:[{},{},{},{}],style:{setProperty(){}},classList:{toggle(){}},
  setAttribute(){},addEventListener(){},append(){},replaceChildren(){},querySelectorAll(){return []},close(){}
 })
 const elements={}
 const store={platform:'leetcode',activeHandle:'cf',snapshot:'untouched','preferences:msaimanish':'{"limits":[800,1100,1500]}'}
 const profile={matchedUser:{username:'msaimanish',profile:{},submitStatsGlobal:{acSubmissionNum:[{difficulty:'All',count:50}]}},
  recentAcSubmissionList:[{titleSlug:'two-sum',timestamp:100}],
  recentSubmissionList:[{titleSlug:'add',timestamp:110,statusDisplay:'Wrong Answer'}]}
 const rows=[['1','two-sum','Two Sum',1,false,['Array']],['2','add','Add',2,false,[]],['3','paid','Paid',2,true,[]]]
 const context=vm.createContext({localStorage:store,AbortSignal,setInterval(){},
  document:{addEventListener(){},documentElement:element(),createElement:element,getElementById:id=>elements[id]??=element()},
  fetch:async url=>({ok:true,json:async()=>url==='leetcode.json'?rows:profile})})
 context.window=context
 const run=code=>vm.runInContext(code,context)
 for(const file of ['config','leetcode','app'])run(read(file))
 await run('sync()')
 assert.equal(run('data.user.total'),50)
 assert.equal(run('data.retries[0].count'),1)
 assert.equal(run('difficulty(solvedRows()[0].rating)'),0)
 assert.equal(run('catalog.length'),2)
 assert.match(elements.dailyAction.innerHTML,/leetcode.com\/problems\/add\//)
 assert.equal(run('savedKey()'),'leetcode:saved:msaimanish')
 assert.equal(run('challengeSlot()'),'leetcode:challenge:msaimanish')
 profile.recentAcSubmissionList=[{titleSlug:'add',timestamp:130},{titleSlug:'two-sum',timestamp:140}]
 await run('sync()')
 assert.equal(run('data.retries.length'),0)
 assert.equal(run('solved.size'),2)
 assert.equal(run('solvedRows()[1].t'),100)
 profile.recentAcSubmissionList=[]
 await run('sync()')
 assert.equal(run('solved.size'),2)
 assert.equal(store.snapshot,'untouched')
 assert.equal(store.activeHandle,'cf')
})
test('Weekly contest filter excludes Biweekly and calendars link to LeetCode',()=>{
 const ctx={TextEncoder}
 vm.runInNewContext(read('contests').split(';(()=>')[0],ctx)
 const c={leetcode:true,id:'weekly-contest-99',name:'Weekly Contest 99',phase:'BEFORE',startTimeSeconds:600,durationSeconds:5400}
 const rows=[c,{...c,name:'Biweekly Contest 99'}]
 assert.equal(ctx.availableContests(rows,0,'weekly').length,1)
 assert.equal(ctx.availableContests(rows,0,'biweekly')[0].name,'Biweekly Contest 99')
 assert.match(ctx.contestCalendar(c,0),/URL:https:\/\/leetcode.com\/contest\/weekly-contest-99\//)
})
