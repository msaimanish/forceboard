// Only the public schedule passes through Vercel. Never forward client parameters.
module.exports = async function schedule(req,res){
 try{
  const response=await fetch('https://codeforces.com/api/contest.list?gym=false',{signal:AbortSignal.timeout(6000)})
  const {status,result}=await response.json()
  if(status!=='OK'||!Array.isArray(result))throw Error()
  const rows=result.filter(c=>c.phase==='BEFORE'||c.phase==='CODING')
   .map(({id,name,phase,startTimeSeconds,durationSeconds})=>({id,name,phase,startTimeSeconds,durationSeconds}))
  res.setHeader('Cache-Control','public, max-age=60, s-maxage=300, stale-while-revalidate=600')
  res.status(200).json(rows)
 }catch{
  res.setHeader('Cache-Control','no-store')
  res.status(503).json({error:'Schedule unavailable'})
 }
}
