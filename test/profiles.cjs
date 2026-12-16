// Run with node --test. Stub the browser and API to avoid touching real profiles.
const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')
test('daily counts survive upgrades and stay separate across profiles',async()=>{
 const elements={}
 const element=()=>({
  style:{setProperty(){}},classList:{toggle(){}},setAttribute(){},
  append(){},replaceChildren(){},querySelectorAll(){return []},close(){}
 })
 const context=vm.createContext({
  window:null,localStorage:{},setInterval(){},setTimeout:fn=>fn(),AbortSignal,
  document:{documentElement:element(),createElement:element,getElementById:id=>elements[id]??=element()},
  fetch:async url=>({json:async()=>({
   status:url.endsWith('invalid')?'FAILED':'OK',
   result:url.includes('user.info')?[{handle:url.split('=').pop()}]:[]
  })})
 })
 context.window=context
 const run=code=>vm.runInContext(code,context)
 for(const file of ['config','app'])run(fs.readFileSync(path.join(__dirname,'../dist',file+'.js'),'utf8'))
 run("store['practice-'+today]='[1,0,0]'")
 await run('sync()')
 assert.equal(elements.count.textContent,'1 / 10 done')
 await run("sync({name:'second',goals:[2,2,1],timezone:'local'})")
 assert.equal(elements.count.textContent,'0 / 5 done')
 assert.equal(context.localStorage.activeHandle,'second')
 await run("sync({name:'invalid',goals:[1,1,1],timezone:'local'})")
 assert.equal(elements.handle.textContent,'second')
 await run("sync({name:defaults.handle,goals:defaults.goals,timezone:defaults.timezone})")
 assert.equal(elements.count.textContent,'1 / 10 done')
 assert.equal(run("key(wall(Date.parse('2026-12-16T19:00Z')))"),'2026-12-17')
})
