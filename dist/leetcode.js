function setupLeetCode(){
 document.title='Forceboard · LeetCode progress'
 $('profileTag').textContent='LEETCODE PROFILE'
 $('refresh').setAttribute('aria-label','Refresh LeetCode')
 $('usernameLabel').textContent='LeetCode username'
 $('username').maxLength=30
 $('editGoals').textContent='Edit goals'
 $('limits').disabled=true
 for(const id of ['limits','preview','restore'])$(id).style.display='none'
 $('levelHelp').textContent='Uses LeetCode difficulty. Changing difficulty can replace today’s unsolved problem.'
 $('sort').options[2].textContent='Difficulty ↑'
 $('sort').options[3].textContent='Difficulty ↓'
 $('scheduleTitle').textContent='LeetCode contests'
 $('contestPlatform').textContent='LeetCode'
 $('division').setAttribute('aria-label','Contest type')
 $('division').innerHTML='<option value="">All contests</option><option value="weekly">Weekly</option><option value="biweekly">Biweekly</option>'
 $('coverage').hidden=false
 $('coverage').textContent='LeetCode shares up to 20 recent acceptances and 20 recent submissions. Solved shows your lifetime total. Activity and streaks use the earliest acceptance seen here per problem. Older solves may appear in suggestions or retries.'
}

let questionIndex
async function leetCatalog(){
 const response=await fetch('leetcode.json')
 if(!response.ok)throw Error('Catalog unavailable')
 const rows=await response.json()
 // Match the dashboard's contestId + index key using LeetCode's display ID.
 const problems=rows.map(([contestId,slug,name,rating,paid,tags])=>({
  contestId,index:'',slug,name,rating,tags,type:paid?'PREMIUM':'PROGRAMMING'
 }))
 questionIndex=new Map(problems.map(p=>[p.slug,p]))
 return {problems:problems.filter(p=>p.type==='PROGRAMMING')}
}
async function leetProfile(name){
 const [response]=await Promise.all([
  fetch('api/leetcode?username='+encodeURIComponent(name),{signal:AbortSignal.timeout(16000)}),
  getCatalog()
 ])
 if(!response.ok)throw Error('Profile unavailable')
 const {matchedUser:m,userContestRanking:rank,recentSubmissionList,recentAcSubmissionList}=await response.json()
 const user={handle:m.username,firstName:m.profile.realName,country:m.profile.countryName,
  avatar:m.profile.userAvatar,total:m.submitStatsGlobal.acSubmissionNum.find(row=>row.difficulty==='All')?.count,
  rating:rank?.attendedContestsCount?Math.round(rank.rating):null}
 const previous=JSON.parse(store[leetKey(user.handle)]||'null')
 const accepted=new Map(),failed=new Map()
 function add(slug,title,t,verdict){
  const problem=questionIndex.get(slug)||{contestId:slug,index:'',slug,name:title,tags:[]}
  const row={problem,creationTimeSeconds:Number(t),verdict}
  if(verdict==='OK'){
   if(!accepted.has(slug)||accepted.get(slug).creationTimeSeconds>row.creationTimeSeconds)accepted.set(slug,row)
  }else failed.set(slug+':'+t,row)
 }
 for(const s of previous?.subs||[])add(s.problem.slug,s.problem.name,s.creationTimeSeconds,'OK')
 for(const [slug,title,t,status] of previous?.failures||[])add(slug,title,t,status)
 for(const s of recentAcSubmissionList)add(s.titleSlug,s.title,s.timestamp,'OK')
 for(const s of recentSubmissionList)add(s.titleSlug,s.title,s.timestamp,s.statusDisplay==='Accepted'?'OK':s.statusDisplay)
 const attempts=[...failed.values()].filter(s=>!accepted.has(s.problem.slug))
 const failures=attempts.map(s=>[s.problem.slug,s.problem.name,s.creationTimeSeconds,s.verdict])
 return {user,history:[...accepted.values(),...attempts],failures}
}
