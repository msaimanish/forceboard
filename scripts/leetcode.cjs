// Refresh the public catalog independently of profile requests.
const fs=require('node:fs')
async function refresh(){
 const query='{allQuestions{questionFrontendId titleSlug title difficulty isPaidOnly topicTags{name}}}'
 const response=await fetch('https://leetcode.com/graphql/',{
  method:'POST',headers:{'Content-Type':'application/json',Referer:'https://leetcode.com/'},
  body:JSON.stringify({query})
 })
 const {data}=await response.json()
 const rows=data.allQuestions.map(q=>[q.questionFrontendId,q.titleSlug,q.title,
  ['Easy','Medium','Hard'].indexOf(q.difficulty)+1,q.isPaidOnly,q.topicTags.map(t=>t.name)])
 if(!rows.length||rows.some(row=>!row[3]))throw Error('Incomplete catalog')
 fs.writeFileSync(__dirname+'/../dist/leetcode.json',JSON.stringify(rows)+'\n')
 console.log(rows.length,'questions')
}
refresh()
