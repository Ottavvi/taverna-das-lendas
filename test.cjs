const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const handler=require('./server.cjs'),server=http.createServer(handler)
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'darkus-test-'))
process.chdir(dir)
server.listen(0,'127.0.0.1',async()=>{
try{
const base='http://127.0.0.1:'+server.address().port
function client(login){
 let cookie=''
 return async (p,body,status=200,invite='')=>{
 const r=await fetch(base+p,{method:body?'POST':'GET',headers:{cookie,'Content-Type':'application/json','X-Invite':invite},body:body?JSON.stringify(body):undefined})
 const data=await r.json()
 assert.equal(r.status,status,JSON.stringify(data))
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 return data
 }
}
const gm=client(),player=client()
await gm('/rooms',null,401)
for(const [f,login] of [[gm,'mestre'],[player,'jogador']])await f('/auth',{action:'register',login,password:require('node:crypto').randomUUID()})
await client()('/characters',null,401)
const hero=(await player('/characters',{action:'save',name:'Lua',ac:-1,fields:{edition:'2e',legacy0:'15'},notes:'secreto'})).characters[0]
assert.equal((await gm('/characters')).characters.length,0)
await gm('/characters',{...hero,action:'delete'},400)
await gm('/characters',{...hero,action:'save'},400)
await player('/characters',{...hero,action:'save',hp:17})
await player('/characters',{...hero,action:'save',hp:16},400)
assert.equal((await player('/characters')).characters[0].hp,17)
{
 const before=(await player('/characters')).characters[0]
 const changed=(await player('/characters',{...before,action:'save',hp:9})).characters[0]
 assert.equal(changed.hp,9)
 await player('/characters',{...before,action:'save'},400)
 const restored=(await player('/characters',{...before,action:'save',revision:changed.revision})).characters[0]
 assert.deepEqual({...restored,revision:before.revision},before)
}
const p='/s/'+(await gm('/rooms',{title:'Teste'})).id
await player(p,null,403)
const s=await gm(p,{action:'save',name:'Guardião',npc:true})
const c=s.party[0]
await player(p,null,200,s.invite)
await player(p,{action:'move',id:c.id,x:0,y:0},400)
await player(p,{action:'map',map:1},400)
await gm(p,{action:'map',map:1})
await gm(p,{action:'fog',mode:'all'})
assert.equal((await player(p)).party.length,0)
await gm(p,{action:'fog',mode:'clear'})
const id=(await player(p,{action:'save',name:'Lia',fields:{a1:'16'}})).party[1].id
assert.equal((await gm(p)).party[1].fields.a1,'16')
await player(p,{action:'move',id,x:3,y:2})
assert.equal((await gm(p)).party[1].x,3)
await gm(p,{action:'visibility'})
assert.equal((await player('/rooms')).rooms.length,1)
await gm(p,{action:'visibility'})
await player(p,null,403,s.invite)
assert.equal((await gm(p,{action:'roll',d:20})).log.at(-1)[3],20)
await gm(p,{action:'edition',edition:'2e'})
const ad=await gm(p,{action:'save',ac:-2,name:'Teste AD&D',fields:{edition:'2e',legacy0:'14'}})
assert.equal(ad.party.at(-1).ac,-2)
assert.equal(ad.edition,'2e')
const after=await gm(p,{action:'save',name:'Modelo',template:true})
assert.equal(after.party.length,ad.party.length)
const persisted=JSON.parse(fs.readFileSync(p.slice(3)+'.json'))
assert.equal(persisted.bestiary[0].name,'Modelo')
const current=(await player('/characters')).characters[0]
assert.equal(current.fields.legacy0,'15')
assert.equal((await player('/characters',{action:'delete',id:current.id,revision:current.revision})).characters.length,0)
const v='/s/'+(await gm('/rooms',{title:'Estação',public:true})).id
const guide=(await gm(v,{action:'save',name:'Guia',init:12,hp:30,ac:15})).party[0]
const pc=(await player(v,{action:'save',name:'Maya',hp:20,fields:{bio4:23,bio5:3}})).party.at(-1)
const act=(action,props={})=>gm(v,{action,...props})
const pcAct=(action,props={},status=200)=>player(v,{id:pc.id,action,...props},status)
await act('campaign',{secret:'invisível',mission:'pública'})
await act('page',{secret:true,title:'Segredo',text:'invisível'})
await act('page',{title:'Notícia',text:'pública'})
const publicState=await player(v)
assert(!JSON.stringify(publicState).includes('invisível'))
assert.equal(publicState.ext.pages.length,1)
await pcAct('campaign',{secret:'oi'},400)
await act('sight',{grid:'Hexagonal',radius:4})
await act('block',{type:'wall',cell:9*18+9})
await pcAct('move',{x:10,y:9},400)
await act('scene',{title:'Ponte'})
await act('block',{clear:true})
await pcAct('move',{x:10,y:9})
const scene=(await gm(v)).ext.scenes[0]
await act('scene',{entry:scene.id})
assert.equal((await player(v)).party.at(-1).x,8)
assert.equal((await player(v)).ext.scenes,undefined)
const order=await act('begin')
assert.equal(order.round,1)
await act('status',{target:pc.id,label:'Lento',rounds:1})
await act('next')
const next=await act('next')
assert.equal(next.round,2)
assert.deepEqual(next.party.at(-1).conditions,[])
await pcAct('finish',{},400)
await act('finish')
await pcAct('health',{delta:-7})
assert.equal((await player(v)).party.at(-1).hp,16)
await pcAct('health',{delta:70})
assert.equal((await player(v)).party.at(-1).hp,23)
await pcAct('attack',{target:guide.id,mode:'adv',bonus:99,count:2,sides:6,extra:1,factor:1,apply:true})
assert.equal((await gm(v)).party[0].hp,30)
await act('gold',{target:pc.id,delta:10})
const shop=await act('stock',{label:'Mapa',qty:1,price:4,weight:100})
const sku=shop.ext.stock[0].id
await pcAct('buy',{entry:sku})
await pcAct('buy',{entry:sku},400)
await pcAct('sell',{entry:sku})
await pcAct('give',{target:guide.id,amount:3})
assert.equal((await player(v)).ext.funds[pc.id],5)
await pcAct('gold',{target:pc.id,delta:100},400)
await pcAct('treasury',{amount:5})
await pcAct('treasury',{amount:1,withdraw:true},400)
await act('treasury',{id:pc.id,amount:5,withdraw:true})
const second=(await act('stock',{label:'Livro',price:10,qty:5,weight:400})).ext.stock[1].id
await pcAct('buy',{entry:sku})
const recipe=(await act('recipe',{material:sku,product:second,qty:1,cost:1})).ext.recipes[0]
await pcAct('craft',{entry:recipe.id})
await pcAct('gift',{entry:second,target:guide.id})
assert.equal((await gm(v)).party[0].bag[second],1)
assert.equal((await act('xp',{amount:100,target:pc.id})).party.at(-1).fields.bio3,'100')
const call=await act('voice')
const other=await pcAct('voice')
assert.equal(other.peers[0].id,call.me)
await act('voice',{recipient:other.me,description:{type:'offer',sdp:'teste'}})
assert.equal((await pcAct('voice')).queue[0].sdp,'teste')
await act('voice',{leave:true})
assert.equal((await pcAct('voice')).peers.length,0)
for(const f of [gm,player])await f('/community',{action:'profile',public:true,bio:'teste'})
await gm('/community',{action:'message',to:'jogador',text:'oi'},400)
await gm('/community',{action:'friend',to:'jogador'})
await player('/community',{action:'accept',to:'mestre'})
await gm('/community',{action:'message',to:'jogador',text:'oi'})
assert.equal((await player('/community')).messages.at(-1).text,'oi')
const geom=require('./geometry.js')
// Áreas: quadrado 3x3, hexágono de 7, casa excluída e parede bloqueando (vieram do antigo preview-area.cjs).
{const center={x:4,y:4}
assert.equal(geom.area(center,1,{}).length,9)
assert.equal(geom.area(center,1,{grid:'Hexagonal'}).length,7)
assert.equal(geom.area(center,1,{},[76]).length,0)
assert.ok(!geom.area(center,3,{blocks:[{cell:77,type:'wall'}]}).includes(78))}
// Sombra projetada por parede: a luz em (2,5) não passa da parede em (5,5)
{const sh=geom.shade({ext:{dark:true,lights:[{x:2,y:5,r:6}],blocks:[{cell:5+18*5,type:'wall'}]},party:[]})
assert.ok(!sh.has(2+18*5)&&!sh.has(4+18*5),'antes da parede, iluminado')
assert.ok(sh.has(6+18*5)&&sh.has(7+18*5),'atrás da parede, sombra')
assert.ok(!sh.has(2+18*3),'para o outro lado a luz chega')
assert.ok(sh.has(15+18*5),'fora do alcance, sombra')
assert.equal(geom.shade({ext:{dark:false,lights:[]},party:[]}).size,0,'mapa claro não tem sombra')
assert.equal(geom.shade({ext:{dark:true},party:[{x:9,y:9,light:2,hp:5}]}).has(9+18*9),false,'tocha carregada ilumina')}
for(const grid of ['Hexagonal','Quadrada']){
 for(let y=0;y<12;y++)for(let x=0;x<18;x++){
 const pos=geom.point(x,y,{grid})
 assert.deepEqual(geom.locate(...pos,{grid}),{x,y})
 }
}

{const q='/s/'+(await gm('/rooms',{title:'Crônicas',public:true})).id
await player(q,{action:'note',title:'Pista',text:'segredo'})
await gm(q,{action:'note',title:'Vilão',private:true})
assert.equal((await player(q,{action:'ledger'})).entries.length,1)
await player(q,{action:'backup'},400)
await player(q,{action:'roll',formula:'4d6kh3',scope:'private',label:'privado'})
assert.equal((await gm(q)).log.length,1)
for(const params of [{action:'chat',msg:'/r 4d6kh3-2d4+3'},{action:'roll',d:20,mode:'dis',mod:-1,dc:13},{action:'roll',formula:'2d8+4',damageFactor:.5}]){
 const row=(await player(q,params)).log.at(-1)
 assert.deepEqual((await gm(q)).log.at(-1),row)
 assert.equal(row[2],row[5].terms.reduce((v,t)=>v+t.value,0))
 if(params.damageFactor)assert.equal(row[5].effect.amount,Math.floor(row[2]/2))
}
const pkg=await gm(q,{action:'backup'})
assert.ok(!pkg.data.includes('privado'))
await player('/restore',pkg,400)
await gm('/restore',{...pkg,data:pkg.data+' '},400)
const clone=await gm('/restore',pkg)
await player('/s/'+clone.id,null,403)
await gm(q,{action:'snapshot',title:'Teste'})
const v=(await gm(q,{action:'ledger'})).versions[0]
assert.equal(v.action,'Teste')
const recovered=await gm(q,{action:'recover',version:v.id})
assert.notEqual(recovered.id,q.slice(3))
await gm(q,{action:'link'})
await gm(q,{action:'world',kind:'market',title:'Porto'})
await gm(q,{action:'world',kind:'day'})
assert.equal((await player(q,{action:'ledger'})).world.day,2)
const worldAction=(kind,options={})=>gm(q,{action:'world',kind,...options})
await worldAction('schedule',{title:'Festival',day:3,impact:-10})
const linked='/s/'+recovered.id
await gm(linked,{action:'link',code:q.slice(3)})
assert.equal((await gm(linked,{action:'ledger'})).world.schedule[0].name,'Festival')
assert.deepEqual((await player(q,{action:'ledger'})).world.schedule,[])
const local=(await player(q,{action:'save',name:'Vale'})).party.at(-1)
const other=(await gm(q,{action:'save',name:'Destino'})).party.at(-1)
await gm(q,{action:'gold',target:local.id,delta:100})
await player(q,{action:'bank',id:local.id,amount:40})
await player(q,{action:'bank',id:local.id,amount:41,withdraw:true},400)
await player(q,{action:'discovery',id:local.id,label:'Ilha'})
await gm(q,{action:'estate',id:local.id,label:'Solar'})
await player(q,{action:'estate',id:local.id,label:'Solar 2'},400)
const item=(await gm(q,{action:'stock',label:'Fruta',price:100,qty:2,weight:1})).ext.stock[0]
const index=(await gm(q,{action:'ledger'})).world.markets[0].rate
assert.equal(item.price,Math.round(index*1.2))
await player(q,{action:'buy',id:local.id,entry:item.id,quote:1},400)
await worldAction('day',{current:2})
await gm(q,{action:'world',kind:'day',current:2},400)
const publicWorld=(await player(q,{action:'ledger'})).world
assert.equal(publicWorld.events.filter(e=>e.name==='Festival').length,1)
assert.ok(publicWorld.markets[0].weather)
assert.equal((await gm(linked,{action:'ledger'})).world.day,3)
assert.ok(!JSON.stringify(await gm(linked)).includes('Ilha'))
const after=await gm(q,{action:'legacy',id:local.id,target:other.id})
assert.equal(after.party.find(t=>t.id===other.id).bank,40)
assert.equal(after.ext.funds[other.id],60)
assert.equal(after.party.find(t=>t.id===other.id).estates[0].label,'Solar')
assert.equal((await player(q)).party.find(t=>t.id===other.id).bank,undefined)
await gm(q,{action:'access',role:'assistant',member:'jogador'})
assert.equal((await player(q)).gm,true)
await player(q,{action:'backup'},400)
const own=(await player(q,{action:'save',name:'Luz',notes:'texto pessoal'})).party.at(-1)
assert.ok(own.baseVersion)
const change={action:'save',name:'Luz',id:own.id,baseVersion:own.baseVersion,notes:'nova versão'}
await player(q,change)
await gm(q,{...change,notes:'conflito'},400)
assert.equal((await player(q)).party.at(-1).notes,'nova versão')
const history=(await gm(q,{action:'ledger'})).audit
assert.equal(history[0].target,'Luz')
assert.ok(!JSON.stringify(history).includes('nova versão'))
assert.deepEqual((await player(q,{action:'ledger'})).audit,[])
assert.deepEqual(JSON.parse((await gm(q,{action:'backup'})).data).s.audit,[])
await gm(q,{action:'access',role:'block',member:'jogador'})
await player(q,null,400)
const h=(await player('/characters',{action:'save',name:'Renascido'})).characters.at(-1)
await player('/characters',{...h,action:'delete'})
const trash=(await player('/characters',{action:'trash'})).list
assert.equal((await player('/characters',{action:'recover',version:trash[0].id})).characters.at(-1).name,'Renascido')
await gm(q,{action:'save',name:'Guardião'})
const caster=(await gm(q,{action:'save',name:'Orion',role:'Feiticeiro',fields:{auto:'on',edition:'5e',level:5,a2:16,res2:1,ruleFeats:'Conjurador de Guerra'}})).party.at(-1)
const focus=(await gm(q,{action:'check',kind:'focus',bonus:0,dc:10,id:caster.id})).log.at(-1)[5]
assert.equal(focus.terms[0].faces.length,2)
assert.equal(focus.total,Math.max(...focus.terms[0].faces.map(x=>x.n))+6)
const hero5=(await gm(q,{action:'save',name:'Tess',role:'Guerreiro',fields:{auto:'on',edition:'5e',level:5,subclass:'Mestre de Batalha',decisions:JSON.stringify({'5e:Guerreiro:Mestre de Batalha:moves':['Ataque ameaçador']})}})).party.at(-1)
const swing={action:'attack',id:hero5.id,target:caster.id,effects:['Manobra com dano'],count:1,sides:8,bonus:8,extra:3,factor:1}
await gm(q,{...swing,effects:['Frenesi']},400)
const strike=await gm(q,swing)
assert.match(strike.log.at(-1)[5].breakdown,/Manobra com dano/)
const spent=JSON.parse(strike.party.at(-1).fields.poolSpent)
assert.equal(spent.superiority||0,strike.log.at(-1)[5].damage?1:0)
const map=await gm(q,{action:'dungeon',seed:'Aurora'})
assert.ok(map.ext.blocks.length>50)
assert.deepEqual((await gm(q,{action:'dungeon',seed:'Aurora'})).ext.blocks,map.ext.blocks)
await gm(q,{action:'scene',entry:map.ext.scenes[0].id})
const rules=require('./rules.js')
for(const edition of ['5e','2024','3.5'])for(const level of [1,5,10,20]){
 for(const role of Object.keys(edition==='3.5'?rules.old:rules.modern)){
 const data=rules.calc({edition,level},role)
 assert.ok(Number.isFinite(data.hp)&&Number.isFinite(data.ac))
 if(level>1&&role!=='Mago')assert.equal(rules.calc({edition,level,otherJob:'Mago 1'},role).classes.length,2)
}
const stats=rules.calc({edition,level,a2:14},'Guerreiro')
 assert.equal(stats.hp,12+8*(level-1))
 if(edition==='3.5')assert.equal(stats.bab,level)
 else assert.equal(stats.prof,2+Math.floor((level-1)/4))
}
{
 for(const edition of ['5e','2024','3.5']){
 const room='/s/'+(await gm('/rooms',{title:'Apoio',edition,public:true})).id
 const source=(await gm(room,{action:'save',name:'Serena',role:'Paladino',hp:20,fields:{auto:'on',level:5,edition,a5:16}})).party[0]
 const rec=(await player(room,{action:'save',name:'Luz',hp:4,fields:{bio4:10,edition}})).party.at(-1)
 const offer={action:'offerAid',id:source.id,target:rec.id,key:'hands',amount:8}
 await player(room,offer,400)
 await gm(room,{action:'fog',mode:'all'})
 await player(room,{action:'offerAid',id:rec.id,target:source.id,key:'hands',amount:1},400)
 await gm(room,{action:'fog',mode:'clear'})
 await gm(room,offer)
 const offerId=(await player(room)).offers[0].id
 await player(room,{action:'resolveAid',id:rec.id,offer:offerId,accept:false})
 assert.ok(!(await gm(room)).party[0].fields.poolSpent)
 const offer2=(await gm(room,offer)).offers[0].id
 const yes={action:'resolveAid',offer:offer2,accept:true,id:rec.id}
 assert.equal((await player(room,yes)).party.at(-1).hp,10)
 await player(room,yes,400)
 assert.equal(JSON.parse((await gm(room)).party[0].fields.poolSpent).hands,6)
 await gm(room,{action:'save',id:source.id,name:'Serena',baseResources:'["",""]'},400)
 const bard=(await gm(room,{action:'save',name:'Tina',role:'Bardo',fields:{auto:'on',level:8,edition,a5:16,ranks35:JSON.stringify({'Atuação':[5,3,0,true]})}})).party.at(-1)
 const key=edition==='3.5'?'song':'inspire'
 const music=(await gm(room,{...offer,id:bard.id,key,amount:1})).offers[0].id
 const recipient=(await player(room,{...yes,offer:music})).party.find(x=>x.id===rec.id)
 if(edition==='3.5')assert.equal(recipient.aid.courage.value,2)
 else{
 assert.equal(recipient.aid.die.value,8)
 const roll=(await player(room,{action:'roll',id:rec.id,d:20})).log.at(-1)
 const spend={action:'spendInspiration',roll:roll[4],id:rec.id,failed:true}
 const total=(await player(room,spend)).log.at(-1)[2]
 assert.ok(total>roll[2]&&total<=roll[2]+8)
 await player(room,spend,400)
 }
 }
}
{
 const url='/s/'+(await gm('/rooms',{title:'Reações',edition:'2024',public:true})).id
 const source=(await gm(url,{action:'save',name:'Vento',role:'Guerreiro',hp:60,fields:{edition:'2024',level:6,auto:'on'}})).party[0]
 const defender=(await player(url,{action:'save',name:'Lua',role:'Ladino',hp:60,ac:10,fields:{edition:'2024',level:6,auto:'on',bio4:60}})).party[1]
 const init=await gm(url,{action:'begin'})
 const swing={action:'attack',id:source.id,target:defender.id,count:1,sides:4,extra:6,factor:1,apply:true,bonus:30,melee:true,turnKey:init.turnKey}
 let attack
 for(let i=0;i<10&&!attack?.pending;i++)attack=await gm(url,swing)
 assert.ok(attack.pending)
 assert.equal(attack.party[1].hp,60)
 await gm(url,{action:'next'},400)
 const input={action:'resolveReaction',id:defender.id,event:attack.pending.id,choice:'Esquiva sobrenatural'}
 const outcomes=await Promise.allSettled([player(url,input),gm(url,input)])
 assert.equal(outcomes.filter(t=>t.status==='fulfilled').length,1)
 const state=await player(url)
 assert.equal(state.party[1].hp,60-Math.floor(attack.pending.damage/2))
 assert.equal(state.party[1].reacted,true)
 await player(url,input,400)
 await gm(url,{action:'next',turnKey:init.turnKey})
 await gm(url,{action:'next',turnKey:init.turnKey},400)
}
console.log('OK · campanhas, permissões, dados, lixeira, mundo e 12 cenários de ficha')}
{
 const path='/s/'+(await gm('/rooms',{title:'Encontro',public:true})).id
 const a=(await player(path,{action:'save',name:'Lua',fields:{bio3:'1.000'}})).party.at(-1)
 const b=(await gm(path,{action:'save',name:'Sol'})).party.at(-1)
 const boss=(await gm(path,{action:'save',name:'Nuvem',npc:true,hp:5})).party.at(-1)
 const plan={action:'planEncounter',version:'',title:'Teste privado',heroes:[a.id,b.id],enemies:[{id:boss.id,threshold:6,phase:'Névoa',variant:'Chefe',xp:101}]}
 await player(path,plan,400)
 await gm(path,{...plan,heroes:[a.id,a.id]},400)
 await gm(path,{action:'campaign',capacity:1})
 const guest=client()
 await guest('/auth',{action:'register',login:'visitante',password:require('node:crypto').randomUUID()})
 const vacancies=async()=> (await guest('/rooms')).rooms.find(x=>x.id===path.slice(3)).seats
 assert.equal(await vacancies(),0)
 await guest(path,null,403)
 await gm(path,{action:'campaign',capacity:2})
 assert.equal(await vacancies(),1)
 await guest(path)
 assert.equal(await vacancies(),0)
 const npc={scope:'npc',actor:boss.id}
 const recall=(client,params)=>client(path,{action:'recall',...params})
 await gm(path,{action:'remember',...npc,text:'O gato se chama Rubi.'})
 await player(path,{action:'remember',...npc,text:'Outro'},400)
 await player(path,{action:'recall',...npc},400)
 assert.equal((await recall(gm,npc)).items.length,1)
 const second=(await gm(path,{action:'save',name:'Lua nova',npc:true})).party.at(-1)
 assert.equal((await recall(gm,{...npc,actor:second.id})).items.length,0)
 await player(path,{action:'remember',scope:'solo',text:'fato individual'})
 assert.equal((await recall(gm,{scope:'solo'})).items.length,0)
 assert.ok(!(await gm(path,{action:'backup'})).data.includes('fato individual'))
 await gm(path,{action:'remember',scope:'campaign',text:'fato oculto'})
 await gm(path,{action:'remember',scope:'campaign',text:'fato comum',shared:true})
 const known=(await recall(player,{scope:'campaign'})).items
 assert.deepEqual(known.map(x=>x.text),['fato comum'])
 await player(path,{action:'remember',scope:'campaign',remove:known[0].id},400)
 const notes=async()=> (await gm(path,{action:'ledger'})).entries
 const note=async data=>{await gm(path,{action:'note',...data});return (await notes()).at(-1)}
 const chapter=await note({type:'Capítulo',title:'I'})
 const session=await note({type:'Sessão',title:'Começo',parent:chapter.id})
 const storyScene=await note({type:'Cena',title:'Praça',parent:session.id})
 await gm(path,{action:'note',entry:chapter.id,type:'Capítulo',title:'I',revision:1,parent:storyScene.id},400)
 const secret=await note({type:'Pergaminho',title:'Segredo',private:true})
 const quest=await note({type:'Missão',title:'Explorar',goals:'Entrar',paths:'A\nB',choice:'B',reward:'10 PO',links:[secret.id,storyScene.id]})
 assert.equal(quest.choice,'B')
 const publicNotes=(await player(path,{action:'ledger'})).entries
 assert.deepEqual(publicNotes.at(-1).links,[storyScene.id])
 assert.ok(!JSON.stringify(publicNotes).includes(secret.id))
 const advance={action:'objective',entry:quest.id,index:0,revision:1}
 await player(path,advance,400)
 await gm(path,{action:'resolve',entry:quest.id,revision:1},400)
 await gm(path,advance)
 await gm(path,advance,400)
 await gm(path,{action:'resolve',entry:quest.id,revision:2})
 assert.equal((await notes()).at(-1).done,true)
 await note({type:'Carta',title:'Entrega',private:true,recipient:'jogador'})
 assert.equal((await player(path,{action:'ledger'})).entries.at(-1).title,'Entrega')
 const paint={action:'paintLayer',layer:'floor',kind:'wood',from:0,to:19,version:0}
 await player(path,paint,400)
 assert.equal((await gm(path,paint)).ext.tiles.length,4)
 await gm(path,paint,400)
 await gm(path,{...paint,layer:'plants',kind:'tree',from:0,to:0,version:1})
 await gm(path,{action:'fog',cell:0})
 assert.equal((await player(path)).ext.tiles.length,3)
 assert.equal((await player(path)).paintingState,undefined)
 const scene=(await gm(path,{action:'scene',title:'Bosque'})).ext.scenes.at(-1)
 assert.equal((await gm(path,{...paint,op:'undo',version:2})).ext.tiles.length,4)
 assert.equal((await gm(path,{...paint,op:'redo',version:3})).ext.tiles.length,5)
 assert.equal((await gm(path,{...paint,kind:'erase',version:4})).ext.tiles.length,1)
 const restoredScene=await gm(path,{action:'scene',entry:scene.id})
 assert.equal(restoredScene.ext.tiles.length,5)
 assert.equal(restoredScene.paintingState.undo,0)
 const saved=(await gm(path,plan)).encounter
 assert.equal(saved.enemies[0].phase,'Névoa')
 assert.equal((await player(path)).encounter,undefined)
 const reward={action:'awardEncounter',version:saved.version}
 await player(path,reward,400)
 const paid=await gm(path,reward)
 assert.equal(paid.party[0].fields.bio3,'1050')
 assert.equal(paid.party[1].fields.bio3,'50')
 assert.equal(paid.encounter.paid.remainder,1)
 await gm(path,reward,400)
 await gm(path,{...reward,version:paid.encounter.version},400)
}
}finally{server.close();process.chdir(__dirname);for(const f of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,f));fs.rmdirSync(dir)}
})




