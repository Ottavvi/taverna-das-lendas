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
const parse=vm.runInNewContext(source.split('\n')[0]+'\n'+source.slice(source.indexOf('function normalizeText'),source.indexOf('exportBtn.onclick'))+'parseSheet',{attrs:['FOR','DES','CON','INT','SAB','CAR'],inEdition:{value:'5e'},vals:{level:{},edition:{},combat3:{},customEffects:{}},pasteSheet:{addEventListener(){}},confirm:()=>true})
process.chdir(dir)
async function client(login){
 let cookie=''
 async function call(route,body){
 const r=await fetch('http://127.0.0.1:'+server.address().port+route,{method:body?'POST':'GET',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 assert.equal(r.status,200,route+' · '+r.status)
 return r.json()
 }
 await call('/auth',{action:'register',login,password:crypto.randomUUID()})
 return call
}
async function run(){
 const [gm,a,b]=await Promise.all(['titular','lua','sol'].map(client))
 const times=[]
 for(const edition of ['2024','5e','3.5']){
 const id=(await gm('/rooms',{title:'Ensaio',edition,public:true})).id
 const route='/s/'+id
 for(const [who,name] of [[a,'Lua'],[b,'Sol']]){
 const hero=parse(JSON.stringify({format:'darkus-v1',name,role:'Guerreiro',ac:15,hp:40,fields:{edition,level:'5',combat3:'Comum, Élfico'}}))
 assert.equal(hero.fields.edition,edition)
 const saved=(await who('/characters',{...hero,action:'save'})).characters.at(-1)
 await who(route,{name:saved.name,hp:saved.hp,role:saved.role,ac:saved.ac,fields:saved.fields,action:'save'})
 }
 const dates=[Date.now()+3600000,Date.now()+7200000]
 const session=(await gm(route,{action:'sessionDates',dates})).sessionTools.schedule
 const slotVote={action:'sessionSlots',schedule:session.id,slots:dates}
 await a(route,slotVote)
 const response=await b(route,{...slotVote,slots:[dates[1]]})
 assert.deepEqual(response.sessionTools.schedule.dates.map(t=>t.total),[1,2])
 assert.deepEqual(response.sessionTools.schedule.mine,[dates[1]])
 const finish={action:'sessionDateClose',schedule:session.id,date:dates[1]}
 await assert.rejects(a(route,finish),/400/)
 assert.equal((await gm(route,finish)).sessionTools.scheduledFor,dates[1])
 const attendance={action:'sessionAttendance',date:dates[1],status:'Confirmado'}
 assert.deepEqual((await a(route,attendance)).sessionTools.attendance,[{member:'lua',status:'Confirmado'}])
 await assert.rejects(b(route,{...attendance,status:'Faltou'}),/400/)
 await gm(route,{...attendance,member:'lua',status:'Presente'})
 await assert.rejects(a(route,attendance),/400/)
 await assert.rejects(b(route,slotVote),/400/)
 const pause=(await a(route,{action:'sessionPause'})).sessionTools
 assert.equal(pause.pause,true)
 await assert.rejects(b(route,{action:'sessionResume'}),/400/)
 assert.equal((await gm(route,{action:'sessionResume'})).sessionTools.pause,false)
 const poll={action:'sessionPoll',title:'Rota',choices:'Norte\nSul',secret:true}
 await assert.rejects(a(route,poll),/400/)
 const pollId=(await gm(route,poll)).sessionTools.poll.id
 const vote={action:'sessionVote',pollId,index:1}
 await a(route,vote)
 await a(route,{...vote,index:0})
 await b(route,vote)
 const view=(await gm(route)).sessionTools.poll
 assert.equal(view.count,2)
 assert.equal(view.mine,undefined)
 assert.ok(!JSON.stringify(view).includes('lua'))
 const closed=await gm(route,{action:'sessionClose',pollId})
 assert.ok((await a(route,{action:'ledger'})).entries.some(x=>x.type==='Decisão'&&x.title==='Rota'))
 assert.equal(closed.log.at(-1)[1],'Rota — Norte · 1 / Sul · 1')
 await assert.rejects(a(route,vote),/400/)
 assert.ok((await gm(route,{action:'sessionTimer',seconds:60})).sessionTools.until>Date.now())
 const pair=(await gm(route)).party
 const mage=pair[0],other=pair[1]
 await gm(route,{action:'save',id:mage.id,name:'Lua',role:'Mago',hp:40,ac:15,fields:{edition,auto:'on',level:'5',a3:'18'}})
 const speech={action:'languageMessage',id:other.id,language:'elfico',msg:'A lua voltou'}
 await b(route,speech)
 assert.equal((await a(route)).log.at(-1)[1],'[elfico] · Fala incompreensível')
 assert.equal((await gm(route)).log.at(-1)[1],'[elfico] A lua voltou')
 await assert.rejects(b(route,{...speech,language:'Dracônico'}),/400/)
 await b(route,{...speech,action:'mindMessage',target:other.id,msg:'pensamento reservado'})
 assert.ok(!JSON.stringify((await a(route)).log).includes('pensamento reservado'))
 const slot=edition==='3.5'?'Mago1':'slots1'
 const cast={action:'attack',id:mage.id,target:other.id,spellSlot:slot,rangeCells:6,count:1,sides:4,extra:1,bonus:4,factor:1}
 await gm(route,{action:'move',id:mage.id,x:1,y:1})
 await gm(route,{action:'move',id:other.id,x:4,y:1})
 await assert.rejects(gm(route,{...cast,rangeCells:1}),/400/)
 await gm(route,{action:'block',cell:20,type:'wall'})
 await assert.rejects(gm(route,cast),/400/)
 await gm(route,{action:'block',cell:20,type:'wall'})
 const magic=await gm(route,cast)
 assert.equal(JSON.parse(magic.party[0].fields.poolSpent)[slot],1)
 await assert.rejects(gm(route,{...cast,spellSlot:'hdMago'}),/400/)
 const targets=magic.party.slice(0,2).map(({id,hp,x,y})=>({id,hp,x,y}))
 const area={action:'areaCast',id:mage.id,edition,x:2,y:1,radius:2,range:4,formula:'1d4+2',kind:'damage',save:'',spellSlot:slot,targets}
 await assert.rejects(a(route,area),/400/)
 await assert.rejects(gm(route,{...area,targets:[targets[0],targets[0]]}),/400/)
 await assert.rejects(gm(route,{...area,radius:1}),/400/)
 const impact=await gm(route,area)
 assert.equal(JSON.parse(impact.party[0].fields.poolSpent)[slot],2)
 const loss=targets[0].hp-impact.party[0].hp
 assert.ok(loss>=3&&loss<=6)
 assert.equal(targets[1].hp-impact.party[1].hp,loss)
 await assert.rejects(gm(route,area),/400/)
 const refreshed=impact.party.slice(0,2).map(({id,hp,x,y})=>({id,hp,x,y}))
 const restored=await gm(route,{...area,targets:refreshed,kind:'heal',formula:'1d4',spellSlot:''})
 assert.ok(restored.party[0].hp>impact.party[0].hp)
 const checked=await gm(route,{...area,targets:restored.party.slice(0,2),save:'1',dc:12,spellSlot:''})
 assert.equal(checked.log.slice(-5).filter(line=>line[1]==='Salvaguarda').length,2)
 const map=await gm(route,{action:'dungeon',seed:'escada'})
 assert.ok(map.ext.blocks.length)
 const [first,last]=map.party
 const start=await gm(route,{action:'begin'})
 assert.equal(start.round,1)
 await gm(route,{action:'attack',id:first.id,target:last.id,bonus:10,count:1,sides:4,extra:2,factor:1,apply:true,turnKey:start.turnKey})
 const next=await gm(route,{action:'next',turnKey:start.turnKey})
 assert.notEqual(start.turnKey,next.turnKey)
 for(let i=0;i<10;i++){
 const t=performance.now()
 const result=await a(route,{action:'roll',id:first.id,formula:'2d20kh1+3'})
 const [m,p]=await Promise.all([gm(route),b(route)])
 assert.ok(Number.isFinite(result.log.at(-1)[5].rolledAt))
 assert.ok(Number.isFinite(m.serverTime))
 assert.deepEqual(m.log.at(-1),result.log.at(-1))
 assert.deepEqual(p.log.at(-1),result.log.at(-1))
 times.push(performance.now()-t)
 }
 await gm(route,{action:'snapshot',title:'Retorno'})
 const version=(await gm(route,{action:'ledger'})).versions[0].id
 await gm(route,{action:'remove',id:last.id})
 const restore=await gm(route,{action:'recover',version})
 const copy=await gm('/s/'+restore.id)
 assert.equal(copy.party.length,2)
 assert.deepEqual(copy.ext.blocks,map.ext.blocks)
 assert.equal(copy.public,false)
 assert.equal((await gm(route)).party.length,1)
 console.log(edition,'OK · importação, mapa, combate, 3 contas e recuperação')
 }
 times.sort((x,y)=>x-y)
 console.log('30 ciclos HTTP locais · mediana',times[15].toFixed(1),'ms · p95',times[28].toFixed(1),'ms · RSS Node',Math.round(process.memoryUsage().rss/1048576),'MiB')
 const files=fs.readdirSync(base).filter(f=>/^[0-9a-f]{16}\.json$/.test(f))
 for(const f of files){
 const original=fs.readFileSync(path.join(base,f)),before=JSON.parse(original)
 const key=crypto.randomBytes(8).toString('hex'),file=key+'.json'
 fs.writeFileSync(file,original,{flag:'wx'})
 if(!before.gm)await gm('/s/'+key,{action:'claim'})
 else vault.remember(file,before,'Referência','titular')
 const entry=vault.versions(file)[0]
 const old=vault.version(file,entry.id)
 assert.ok(JSON.stringify(old)===JSON.stringify(before),'Snapshot diferente')
 const recovered=await gm('/s/'+vault.copy(old,'titular').id)
 assert.equal(recovered.party.length,before.party.length)
 for(const [i,c] of before.party.entries())for(const field of ['id','name','hp','ac','role','notes','fields','x','y']){
 assert.ok(JSON.stringify(recovered.party[i][field])===JSON.stringify(c[field]),'Divergência em '+field)
 }
 fs.writeFileSync(file,original)
 assert.ok(fs.readFileSync(file).equals(original))
 assert.ok(fs.readFileSync(path.join(base,f)).equals(original))
 }
 console.log(files.length,'campanhas em cópias · dados originais intactos')
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e.message,e.stack.split('\n')[1]);process.exitCode=1}).finally(()=>{
 server.close();process.chdir(base)
 for(const file of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,file))
 fs.rmdirSync(dir)
}))
