// Only fixed, public queries. Never forward cookies or user-supplied GraphQL.
const profileQuery=`query Dashboard($username:String!){
 matchedUser(username:$username){
  username profile{realName userAvatar countryName}
  submitStatsGlobal{acSubmissionNum{difficulty count}}
 }
 userContestRanking(username:$username){rating attendedContestsCount}
 recentSubmissionList(username:$username,limit:20){title titleSlug timestamp statusDisplay}
 recentAcSubmissionList(username:$username,limit:20){title titleSlug timestamp}
}`
module.exports=async function leetcode(req,res){
 const {username,feed}=req.query
 const contests=feed==='contests'
 res.setHeader('Cache-Control','no-store')
 if(!contests&&(typeof username!=='string'||!/^[-\w.]{1,30}$/.test(username)))return res.status(400).json({error:'Invalid username'})
 try{
  const query=contests?'{upcomingContests{title titleSlug startTime duration}}':profileQuery
  const response=await fetch('https://leetcode.com/graphql/',{
   method:'POST',headers:{'Content-Type':'application/json',Referer:'https://leetcode.com/'},
   body:JSON.stringify({query,variables:contests?{}:{username}}),signal:AbortSignal.timeout(12000)
  })
  const {data,errors}=await response.json()
  if(!response.ok||errors?.length||!data)throw Error()
  if(contests){
   const rows=data.upcomingContests.map(c=>({id:c.titleSlug,name:c.title,phase:'BEFORE',
    startTimeSeconds:Number(c.startTime),durationSeconds:c.duration,leetcode:true}))
   res.setHeader('Cache-Control','public, max-age=60, s-maxage=300, stale-while-revalidate=600')
   return res.status(200).json(rows)
  }
  if(!data.matchedUser)return res.status(404).json({error:'Profile not found'})
  return res.status(200).json(data)
 }catch{
  return res.status(503).json({error:'LeetCode unavailable'})
 }
}
