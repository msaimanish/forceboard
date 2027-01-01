// Local equivalent of the static site and its two Vercel functions.
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'}
const routes=new Map([['/api/leetcode',require('../dist/api/leetcode')],['/api/schedule',require('../dist/api/schedule')]])
http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost')
 const handler=routes.get(url.pathname)
 if(handler){
  req.query=Object.fromEntries(url.searchParams)
  res.status=code=>{res.statusCode=code;return res}
  res.json=data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))}
  return handler(req,res)
 }
 const file=url.pathname==='/'?'index.html':url.pathname.slice(1)
 if(!/^[\w.-]+$/.test(file)||!types[path.extname(file)])return res.writeHead(404).end()
 fs.readFile(path.join(__dirname,'../dist',file),(err,data)=>{
  if(err)return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':types[path.extname(file)]}).end(data)
 })
}).listen(Number(process.env.PORT||8080),'127.0.0.1',function(){
 console.log('Forceboard at http://127.0.0.1:'+this.address().port)
})
