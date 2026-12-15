'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm')
const geometry=require('./geometry')
const center={x:4,y:4}
assert.equal(geometry.area(center,1,{}).length,9)
assert.equal(geometry.area(center,1,{grid:'Hexagonal'}).length,7)
assert.equal(geometry.area(center,1,{},[76]).length,0)
assert.ok(!geometry.area(center,3,{blocks:[{cell:77,type:'wall'}]}).includes(78))
const handler=require('./server.cjs'),vault=require('./archive.cjs')
const base=__dirname,dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'darkus-local-'))
const server=require('node:http').createServer(handler)
const source=fs.readFileSync(path.join(base,'import.js'),'utf8')
const parse=vm.runInNewContext(source.split('\n')[0]+'\n'+source.slice(source.indexOf('function normalizeText'),source.indexOf('exportBtn.onclick'))+'parseSheet',{attrs:['FOR','DES','CON','INT','SAB','CAR'],inEdition:{value:'5e'},vals:{level:{},edition:{}},pasteSheet:{addEventListener(){}},confirm:()=>true})
process.chdir(dir)
const samplePassword=crypto.randomUUID()
console.log('Prévia local · titular · senha descartável',samplePassword)
async function client(login){
 let cookie=''
 async function call(route,body){
 const r=await fetch('http://127.0.0.1:'+server.address().port+route,{method:body?'POST':'GET',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 assert.equal(r.status,200,route+' · '+r.status)
 return r.json()
 }
 await call('/auth',{action:'register',login,password:samplePassword})
 return call
}
async function run(){
 const [gm,a,b]=await Promise.all(['titular','lua','sol'].map(client))
 const times=[]
 for(const edition of ['2024']){
 const id=(await gm('/rooms',{title:'Ensaio',edition,public:true})).id
 const route='/s/'+id
 for(const [who,name] of [[a,'Lua'],[b,'Sol']]){
 const hero=parse(JSON.stringify({format:'darkus-v1',name,role:'Guerreiro',ac:15,hp:40,fields:{edition,level:'5'}}))
 assert.equal(hero.fields.edition,edition)
 const saved=(await who('/characters',{...hero,action:'save'})).characters.at(-1)
 await who(route,{name:saved.name,hp:saved.hp,role:saved.role,ac:saved.ac,fields:saved.fields,action:'save'})
 }
 const pair=(await gm(route)).party
 const mage=pair[0],other=pair[1]
 await gm(route,{action:'save',id:mage.id,name:'Lua',role:'Mago',hp:40,ac:15,fields:{edition,auto:'on',level:'5',a3:'18'}})
 const slot=edition==='3.5'?'Mago1':'slots1'
 const cast={action:'attack',id:mage.id,target:other.id,spellSlot:slot,rangeCells:6,count:1,sides:4,extra:1,bonus:4,factor:1}
 await gm(route,{action:'move',id:mage.id,x:1,y:1})
 await gm(route,{action:'move',id:other.id,x:4,y:1})
}}
server.listen(3297,'127.0.0.1',run);setTimeout(()=>server.close(),900000).unref()
