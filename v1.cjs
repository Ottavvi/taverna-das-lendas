const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto')
process.chdir(__dirname)
const assets={'/':'index.html','/mapa.png':'mapa.png'}
const clean=(s,n=32)=>String(s??'').trim().slice(0,n)
const num=(x,max)=>Math.max(0,Math.min(max,Math.floor(+x||0)))
const handler=async(req,res)=>{
 try{
 const url=new URL(req.url,'http://localhost'),p=url.pathname
 if(Object.hasOwn(assets,p)){
 res.setHeader('Content-Type',p==='/'?'text/html; charset=utf-8':'image/png')
 return fs.createReadStream(assets[p]).pipe(res)}
 if(!/^\/s\/[a-f0-9]{16}$/.test(p))throw Error()
 const file=p.slice(3)+'.json'
 let body=''
 for await(const chunk of req){body+=chunk;if(body.length>32000)throw Error()}
 const s=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{party:[],log:[['Mestre','As quatro chamas se acendem sozinhas. Do outro lado da ponte, alguém chama vocês pelo nome. O que fazem?']]}
 if(req.method==='POST'){
 if(req.headers['content-type']!=='application/json')throw Error()
 const a=JSON.parse(body),c=s.party.find(t=>t.id===a.id),name=c?.name||'Mestre'
 const match=a.action==='chat'&&clean(a.msg).match(/^\/(?:r|roll) *(\d{0,2})d(4|6|8|10|12|20|100)([+-]\d{1,2})?$/i)
if(match&&+match[1]<=50&&match[1]!=='0'){
 const rolls=Array.from({length:+match[1]||1},()=>crypto.randomInt(1,+match[2]+1))
 s.log.push([name,match[0]+' → ['+rolls.join(', ')+']',rolls.reduce((x,y)=>x+y,Number(match[3]||0))])
}
else if(a.action==='next'&&s.party.length){
 const order=[...s.party].sort((a,b)=>b.init-a.init)
 s.turn=order[(order.findIndex(t=>t.id===s.turn)+1)%order.length].id
 s.log.push(['Turno',order.find(t=>t.id===s.turn).name])
 }
 else if(a.action==='chat'&&clean(a.msg))s.log.push([name,clean(a.msg,800)])
 else if(a.action==='roll'&&[4,6,8,10,12,20,100].includes(a.d)){
 const m=num(a.mod,99)-num(-a.mod,99),r=crypto.randomInt(1,a.d+1)
 s.log.push([name,'d'+a.d+' → '+r+(m?(m>0?' + ':' − ')+Math.abs(m):''),r+m])}
 else if(a.action==='move'&&c)Object.assign(c,{x:num(a.x,17),y:num(a.y,11)})
 else if(a.action==='save'&&clean(a.name)){
 const data={init:num(a.init,99),name:clean(a.name),role:clean(a.role),hp:num(a.hp,999),ac:num(a.ac,99),notes:clean(a.notes,3000)}
 if(c)Object.assign(c,data)
 else if(s.party.length<30){
 let i=0;while(s.party.some(t=>t.x===7+i%4&&t.y===9-Math.floor(i/4)))i++
 s.party.push({...data,id:crypto.randomUUID(),x:7+i%4,y:9-Math.floor(i/4)})}
 else throw Error()
 }else throw Error()
 s.log=s.log.slice(-150)
 fs.writeFileSync(file+'.tmp',JSON.stringify(s));fs.renameSync(file+'.tmp',file)
 }
 res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(s))
 }catch{res.writeHead(400);res.end()}
};http.createServer(handler).listen(3210,'127.0.0.1',()=>{
 console.log('Abra http://localhost:3210')
 for(const n of Object.values(require('node:os').networkInterfaces()).flat())if(n.family==='IPv4'&&n.address.startsWith('192.168.'))http.createServer(handler).listen(3210,n.address,()=>console.log('Na rede: http://'+n.address+':3210'))
})


