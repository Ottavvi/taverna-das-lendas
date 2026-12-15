'use strict'
// Testes dos recursos novos: clima, cartão X, sessão zero, avaliação, memórias,
// estatísticas, cronômetro por turno, modo TV e formatos de área.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const geometry=require('./geometry')

// Formatos de área
{
 const o={x:3,y:5},c={x:9,y:5}
 const cone=geometry.area(c,4,{},[],'cone',o)
 assert.ok(cone.includes(4+18*5)&&cone.includes(7+18*5),'cone alcança 4 casas à frente')
 assert.ok(!cone.includes(8+18*5),'cone não passa do comprimento')
 assert.ok(!cone.includes(2+18*5)&&!cone.includes(3+18*5),'cone não inclui a origem nem o que está atrás')
 assert.ok(cone.includes(7+18*3)&&!cone.includes(5+18*2),'cone abre conforme avança')
 const line=geometry.area(c,6,{},[],'line',o)
 assert.deepEqual(line,[4,5,6,7,8,9].map(x=>x+18*5))
 assert.equal(geometry.area(c,3,{},[],'cube').length,9)
 assert.equal(geometry.area(c,2,{},[],'cube').length,4)
 assert.deepEqual(geometry.area(c,2,{},[],'sphere'),geometry.area(c,2,{}))
 assert.equal(geometry.area(o,3,{},[],'cone',o).length,0,'direção igual à origem não gera área')
 const wall={blocks:[{cell:5+18*5,type:'wall'}]}
 assert.ok(!geometry.area(c,6,wall,[],'line',o).includes(6+18*5),'parede bloqueia a linha')
 assert.ok(geometry.area({x:9,y:5},3,{grid:'Hexagonal'},[],'cone',{x:3,y:5}).length>3,'cone funciona na grade hexagonal')
 console.log('OK · formatos de área: esfera, cubo, cone e linha')
}

const handler=require('./server.cjs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'lendas-'))
const server=require('node:http').createServer(handler)
process.chdir(dir)
async function client(login){
 let cookie=''
 async function call(route,body,headers={}){
 const r=await fetch('http://127.0.0.1:'+server.address().port+route,{method:body?'POST':'GET',headers:{cookie,'Content-Type':'application/json',...headers},body:body?JSON.stringify(body):undefined})
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 const data=await r.json()
 if(r.status!==200)throw Error(r.status+' '+data.error)
 return data
 }
 await call('/auth',{action:'register',login,password:crypto.randomUUID()})
 return call
}

async function run(){
 const [gm,a,b]=await Promise.all(['mestra','ana','bruno'].map(client))
 const room='/s/'+(await gm('/rooms',{title:'Lendas',edition:'2024',public:true})).id
 for(const [who,name] of [[a,'Ana'],[b,'Bruno']])await who(room,{action:'save',name,role:'Guerreiro',hp:30,ac:15,fields:{edition:'2024',level:'3',bio4:'30'}})
 await gm(room,{action:'save',name:'Ogro',role:'Criatura',hp:59,ac:11,npc:true})

 // Clima
 await assert.rejects(a(room,{action:'lendasWeather',kind:'rain',time:'night',intensity:2}),/400/)
 await assert.rejects(gm(room,{action:'lendasWeather',kind:'lava',time:'night',intensity:2}),/400/)
 await assert.rejects(gm(room,{action:'lendasWeather',kind:'rain',time:'night',intensity:7}),/400/)
 const w=await gm(room,{action:'lendasWeather',kind:'storm',time:'night',intensity:3,announce:true})
 assert.equal(w.log.at(-1)[1],'Tempestade · noite')
 assert.deepEqual((await a(room)).lendas.weather,{kind:'storm',time:'night',intensity:3,version:1})
 console.log('OK · clima e luz')

 // Cartão X anônimo
 const x=await b(room,{action:'lendasXCard'})
 assert.ok(x.lendas.xcard>0)
 assert.equal(x.log.at(-1)[0],'Cartão X')
 const seen=await gm(room)
 assert.ok(!JSON.stringify(seen.lendas).includes('bruno')&&!JSON.stringify(seen.log).includes('bruno'),'ninguém vê quem tocou o cartão')
 assert.ok(!(await gm(room,{action:'ledger'})).versions.some(v=>v.user==='bruno'),'o histórico de cópias também não mostra quem foi')
 await assert.rejects(a(room,{action:'lendasXCard'}),/400/)
 await assert.rejects(a(room,{action:'lendasXClear'}),/400/)
 assert.equal((await gm(room,{action:'lendasXClear'})).lendas.xcard,0)
 console.log('OK · cartão X anônimo')

 // Avisos de conteúdo
 await assert.rejects(a(room,{action:'lendasWarnings',warnings:'x'}),/400/)
 assert.deepEqual((await gm(room,{action:'lendasWarnings',warnings:'aranhas\n\n tortura sugerida '})).lendas.warnings,['aranhas','tortura sugerida'])

 // Sessão zero sem nomes
 await a(room,{action:'lendasZero',lines:'ferir crianças',veils:'tortura',tone:{combate:5,humor:1},note:'prefiro mistério'})
 await b(room,{action:'lendasZero',lines:'aranhas\nferir crianças',veils:'',tone:{combate:3,humor:5}})
 const zg=(await gm(room)).lendas.zero
 assert.equal(zg.count,2)
 assert.deepEqual(zg.summary.lines,['aranhas','ferir crianças'])
 assert.equal(zg.summary.tone.combate,4)
 assert.equal(zg.summary.tone.humor,3)
 const za=(await a(room)).lendas.zero
 assert.equal(za.summary,undefined,'jogadores não veem o resumo')
 assert.deepEqual(za.mine.lines,['ferir crianças'])
 assert.equal((await b(room)).lendas.zero.mine.veils.length,0)
 const raw=JSON.parse(fs.readFileSync(room.slice(3)+'.json','utf8')).lendas.zero
 assert.ok(!JSON.stringify(raw).includes('ana')&&!JSON.stringify(raw).includes('bruno'),'as respostas não guardam o nome da conta')
 await assert.rejects(a(room,{action:'lendasZero',tone:{combate:9}}),/400/)
 assert.equal((await a(room,{action:'lendasZero',clear:true})).lendas.zero.mine,null)
 console.log('OK · sessão zero anônima')

 // Avaliação anônima
 await a(room,{action:'lendasFeedback',score:5,text:'Ótimo combate'})
 await b(room,{action:'lendasFeedback',score:2})
 await b(room,{action:'lendasFeedback',score:4,text:'Mudei de ideia'})
 const fb=(await gm(room)).lendas.feedback
 assert.equal(fb.count,2);assert.equal(fb.summary.average,4.5)
 assert.deepEqual(fb.summary.spread,[0,0,0,1,1])
 assert.equal((await a(room)).lendas.feedback.summary,undefined)
 assert.equal((await a(room)).lendas.feedback.voted,true)
 await assert.rejects(a(room,{action:'lendasFeedback',score:6}),/400/)
 assert.equal((await gm(room,{action:'lendasFeedbackReset'})).lendas.feedback.count,0)
 console.log('OK · avaliação anônima')

 // Momentos: jogador sugere, mestre aprova
 await a(room,{action:'lendasMoment',text:'Ana saltou do telhado',who:'Ana'})
 assert.equal((await b(room)).lendas.moments.length,0,'momento pendente fica oculto para os outros')
 const pend=(await gm(room)).lendas.moments[0]
 assert.equal(pend.approved,false);assert.equal(pend.by,undefined)
 await assert.rejects(a(room,{action:'lendasMomentReview',moment:pend.id}),/400/)
 await gm(room,{action:'lendasMomentReview',moment:pend.id})
 assert.equal((await b(room)).lendas.moments[0].text,'Ana saltou do telhado')
 await gm(room,{action:'lendasMoment',text:'A ponte caiu'})
 assert.equal((await b(room)).lendas.moments.length,2)
 console.log('OK · momentos memoráveis')

 // Memorial
 const party=(await gm(room)).party
 const bruno=party.find(t=>t.name==='Bruno')
 await assert.rejects(a(room,{action:'lendasMemorial',target:bruno.id,fate:'Caído'}),/400/)
 await assert.rejects(gm(room,{action:'lendasMemorial',target:bruno.id,fate:'Explodiu'}),/400/)
 const mem=await gm(room,{action:'lendasMemorial',target:bruno.id,fate:'Caído',epitaph:'Segurou a ponte',retire:true})
 assert.equal(mem.lendas.memorial[0].name,'Bruno')
 assert.ok(!mem.party.some(t=>t.id===bruno.id),'peça retirada da mesa')
 console.log('OK · memorial dos heróis')

 // Estatísticas: rolagens públicas contam, rolagens ocultas não
 const ana=party.find(t=>t.name==='Ana')
 for(let i=0;i<5;i++)await a(room,{action:'roll',id:ana.id,d:20,mod:0})
 await a(room,{action:'roll',id:ana.id,d:6,mod:0})
 await gm(room,{action:'roll',formula:'3d20',label:'Segredo',scope:'private'})
 const stats=(await gm(room)).lendas.stats
 assert.equal(stats.Ana.d20.rolls,5);assert.equal(stats.Ana.d6.rolls,1)
 assert.ok(!stats.Mestre,'rolagem oculta não entra nas estatísticas')
 assert.equal(Object.values(stats).reduce((n,s)=>n+(s.d20?.rolls||0),0),5)
 await a(room,{action:'chat',msg:'oi'})
 assert.equal((await gm(room)).lendas.stats.Ana.d20.rolls,5,'nada é contado duas vezes')
 assert.deepEqual((await gm(room,{action:'lendasStatsReset'})).lendas.stats,{})
 console.log('OK · estatísticas de todos os dados')

 // Cronômetro por turno
 await assert.rejects(a(room,{action:'lendasTurnTimer',seconds:60}),/400/)
 await assert.rejects(gm(room,{action:'lendasTurnTimer',seconds:6000}),/400/)
 await gm(room,{action:'lendasTurnTimer',seconds:60})
 const start=await gm(room,{action:'begin'})
 assert.ok(start.sessionTools.until>Date.now()+50000,'o cronômetro começa com o combate')
 await gm(room,{action:'sessionTimer',seconds:0})
 const next=await gm(room,{action:'next',turnKey:start.turnKey})
 assert.notEqual(next.turn,start.turn)
 assert.ok(next.sessionTools.until>Date.now()+50000,'o cronômetro reinicia na troca de turno')
 await gm(room,{action:'finish'})
 console.log('OK · cronômetro por turno')

 // Modo TV: nem o mestre recebe informação secreta
 await gm(room,{action:'page',kind:'Local',title:'Covil secreto',text:'Embaixo do poço',secret:true})
 const ogre=(await gm(room)).party.find(t=>t.name==='Ogro')
 await gm(room,{action:'move',id:ogre.id,x:15,y:2})
 await gm(room,{action:'fog',cell:15+18*2})
 const normal=await gm(room),tv=await gm(room,undefined,{'x-view':'tv'})
 assert.equal(normal.gm,true);assert.equal(tv.gm,false);assert.equal(tv.tv,true)
 assert.ok(normal.party.some(t=>t.id===ogre.id))
 assert.ok(!tv.party.some(t=>t.id===ogre.id),'criatura na névoa some no modo TV')
 assert.ok(normal.ext.pages.some(p=>p.secret)&&!tv.ext.pages.some(p=>p.secret),'registros privados somem no modo TV')
 assert.ok(!tv.party.some(t=>t.edit),'modo TV não edita fichas')
 assert.equal(tv.invite,undefined)
 assert.equal(tv.lendas.zero.summary,undefined)
 await gm(room,{action:'roll',formula:'1d20',label:'Escondido',scope:'private'})
 assert.ok((await gm(room)).log.some(r=>r[1]==='Escondido'))
 assert.ok(!(await gm(room,undefined,{'x-view':'tv'})).log.some(r=>r[1]==='Escondido'),'rolagem oculta não aparece na TV')
 console.log('OK · modo TV sem informações do mestre')

 // Área em cone pelo servidor
 const now=(await gm(room)).party
 const caster=now.find(t=>t.name==='Ana')
 await gm(room,{action:'move',id:caster.id,x:2,y:6})
 await gm(room,{action:'move',id:ogre.id,x:5,y:6})
 const fresh=(await gm(room)).party
 const target=fresh.find(t=>t.id===ogre.id)
 const cone={action:'areaCast',id:caster.id,edition:'2024',x:8,y:6,radius:4,shape:'cone',range:0,formula:'2d6',kind:'damage',save:'',targets:[{id:target.id,hp:target.hp,x:target.x,y:target.y}]}
 const hit=await gm(room,cone)
 assert.ok(hit.party.find(t=>t.id===ogre.id).hp<target.hp)
 assert.equal(hit.log.find(r=>r[1]==='Dano em cone')?.[0],'Ana')
 const moved=hit.party.find(t=>t.id===ogre.id)
 await assert.rejects(gm(room,{...cone,x:2,y:0,targets:[{id:moved.id,hp:moved.hp,x:moved.x,y:moved.y}]}),/400/,'alvo fora do cone é recusado')
 await assert.rejects(gm(room,{...cone,x:2,y:6,targets:[{id:moved.id,hp:moved.hp,x:moved.x,y:moved.y}]}),/400/,'cone sem direção é recusado')
 console.log('OK · dano em cone validado no servidor')
 
 // Companheiros ligados a fichas
 const mine=(await a(room)).party.find(t=>t.name==='Ana')
 const pet=await a(room,{action:'save',name:'Coruja',role:'Familiar',hp:1,ac:11,fields:{companionOf:mine.id,companionKind:'Familiar'}})
 const coruja=pet.party.find(t=>t.name==='Coruja')
 assert.ok(coruja.edit&&coruja.fields.companionOf===mine.id)
 await assert.rejects(b(room,{action:'save',name:'Intruso',hp:1,ac:10,fields:{companionOf:mine.id}}),/400/,'não liga a ficha dos outros')
 await assert.rejects(a(room,{action:'save',name:'Pulga',hp:1,ac:10,fields:{companionOf:coruja.id}}),/400/,'companheiro de companheiro não')
 await assert.rejects(a(room,{action:'save',name:'Fantasma',hp:1,ac:10,fields:{companionOf:'nao-existe'}}),/400/)
 await gm(room,{action:'save',name:'Cavalo',role:'Montaria',hp:13,ac:10,fields:{companionOf:mine.id,companionKind:'Montaria'}})
 const horse=(await a(room)).party.find(t=>t.name==='Cavalo')
 assert.ok(horse?.edit,'montaria criada pelo mestre fica com a dona da ficha')
 const ogreNow=(await gm(room)).party.find(t=>t.name==='Ogro')
 await gm(room,{action:'save',name:'Lobo do ogro',hp:11,ac:13,fields:{companionOf:ogreNow.id}})
 assert.equal((await gm(room)).party.find(t=>t.name==='Lobo do ogro').npc,true,'companheiro de criatura também é criatura')
 console.log('OK · companheiros ligados às fichas')
 
 // Formas alternativas
 const ana2=(await a(room)).party.find(t=>t.name==='Ana')
 const wolf={action:'lendasShape',id:ana2.id,name:'Lobo',sourceId:'wolf',mode:'2014',hp:11,ac:13,init:2,str:12,dex:15,con:12,speed:'12 m'}
 await assert.rejects(b(room,wolf),/400/,'só quem controla a ficha')
 let st=await a(room,wolf),me=st.party.find(t=>t.id===ana2.id)
 assert.equal(me.hp,11);assert.equal(me.ac,13);assert.equal(me.fields.bio6,'12 m')
 await assert.rejects(a(room,wolf),/400/,'uma forma de cada vez')
 await assert.rejects(a(room,{action:'save',id:ana2.id,name:'Ana',hp:11,ac:13,fields:me.fields,baseVersion:me.baseVersion}),/400/,'não salva a ficha durante a forma')
 st=await a(room,{action:'health',id:ana2.id,delta:-4});me=st.party.find(t=>t.id===ana2.id)
 assert.equal(me.hp,7);assert.ok(me.fields.shape)
 st=await a(room,{action:'health',id:ana2.id,delta:-10});me=st.party.find(t=>t.id===ana2.id)
 assert.equal(me.fields.shape,undefined,'a forma cai a 0 PV')
 assert.equal(me.hp,ana2.hp-3,'os 3 de dano excedente passam para a Ana')
 assert.equal(me.ac,ana2.ac);assert.equal(me.fields.bio4,ana2.fields.bio4)
 assert.ok(st.log.some(r=>/Lobo cai.*3 de dano excedente/.test(r[1])))
 // 5.5e: mantém os PV e ganha PV temporários
 st=await a(room,{...wolf,mode:'2024',temp:5});me=st.party.find(t=>t.id===ana2.id)
 assert.equal(me.hp,ana2.hp-3);assert.equal(me.fields.bio5,'5');assert.equal(me.ac,13)
 st=await a(room,{action:'health',id:ana2.id,delta:-8});me=st.party.find(t=>t.id===ana2.id)
 assert.equal(me.hp,ana2.hp-6);assert.ok(me.fields.shape,'na 5.5e a forma não cai pelo dano')
 st=await a(room,{action:'lendasShapeEnd',id:ana2.id});me=st.party.find(t=>t.id===ana2.id)
 assert.equal(me.ac,ana2.ac);assert.equal(me.fields.shape,undefined)
 // 3.5: os PV mudam com a nova CON
 st=await a(room,{...wolf,mode:'3.5',con:16});me=st.party.find(t=>t.id===ana2.id)
 assert.equal(me.hp,ana2.hp-6+9,'nível 3 e CON +3 dão 9 PV')
 st=await a(room,{action:'lendasShapeEnd',id:ana2.id});me=st.party.find(t=>t.id===ana2.id)
 assert.equal(me.hp,ana2.hp-6)
 await assert.rejects(a(room,{...wolf,mode:'4e'}),/400/)
 await assert.rejects(a(room,{...wolf,hp:5000}),/400/)
 console.log('OK · formas alternativas nas três edições')

 // Desfazer e pontos de restauração
 let snapRoom=await gm(room)
 const target3=snapRoom.party.find(t=>t.name==='Ana')
 const start3=await gm(room,{action:'begin'})
 await gm(room,{action:'lendasPoint',label:'Antes da ponte'})
 await gm(room,{action:'health',id:target3.id,delta:-5})
 await gm(room,{action:'health',id:target3.id,delta:-2})
 assert.equal((await gm(room)).party.find(t=>t.id===target3.id).hp,target3.hp-7)
 await assert.rejects(a(room,{action:'lendasUndo'}),/400/)
 let u=await gm(room,{action:'lendasUndo'})
 assert.equal(u.party.find(t=>t.id===target3.id).hp,target3.hp-5,'desfaz só o último')
 assert.ok(u.lendas.undo.length>=1&&u.lendas.undo[0].label)
 assert.equal((await a(room)).lendas.undo,undefined,'jogadores não veem as cópias')
 const point=u.lendas.points.at(-1)
 u=await gm(room,{action:'lendasRestore',point:point.id})
 assert.equal(u.party.find(t=>t.id===target3.id).hp,target3.hp,'volta ao ponto')
 assert.equal(u.turn,start3.turn)
 u=await gm(room,{action:'lendasUndo'})
 assert.equal(u.party.find(t=>t.id===target3.id).hp,target3.hp-5,'o retorno ao ponto também pode ser desfeito')
 await gm(room,{action:'finish'})
 console.log('OK · desfazer e pontos de restauração')

 // Votações e cargos
 await assert.rejects(a(room,{action:'lendasPoll',question:'Quem lidera?',options:'Ana'}),/400/)
 let v=await a(room,{action:'lendasPoll',question:'Quem lidera?',options:'Ana\nBruno',secret:true})
 const poll=v.lendas.polls.at(-1)
 await a(room,{action:'lendasVote',poll:poll.id,option:0})
 await gm(room,{action:'lendasVote',poll:poll.id,option:0})
 await b(room,{action:'lendasVote',poll:poll.id,option:1})
 v=await gm(room)
 const seen2=v.lendas.polls.find(p=>p.id===poll.id)
 assert.deepEqual(seen2.counts,[2,1]);assert.equal(seen2.voters,undefined,'voto secreto não mostra quem votou')
 assert.ok(!JSON.stringify(v).includes('"bruno"')||!JSON.stringify(v.lendas.polls).includes('bruno'))
 await assert.rejects(b(room,{action:'lendasPollClose',poll:poll.id}),/400/)
 v=await a(room,{action:'lendasPollClose',poll:poll.id})
 assert.ok(v.log.some(r=>r[0]==='Votação'&&r[1].includes('→ Ana')))
 await assert.rejects(a(room,{action:'lendasVote',poll:poll.id,option:1}),/400/)
 const open2=(await a(room,{action:'lendasPoll',question:'Rumo?',options:['Norte','Sul']})).lendas.polls.at(-1)
 await b(room,{action:'lendasVote',poll:open2.id,option:1})
 assert.deepEqual((await gm(room)).lendas.polls.find(p=>p.id===open2.id).voters,[['bruno',1]])
 await assert.rejects(a(room,{action:'lendasRoles',roles:{Líder:'Ana'}}),/400/)
 assert.deepEqual((await gm(room,{action:'lendasRoles',roles:{Líder:'Ana',Tesoureiro:'Bruno','':'x'}})).lendas.roles,{Líder:'Ana',Tesoureiro:'Bruno'})
 console.log('OK · votações e cargos')

 // Pendências, laços, fama e resultados
 await assert.rejects(a(room,{action:'lendasThread',kind:'Profecia',title:'X',secret:true}),/400/,'jogador não cria segredo')
 const th=(await a(room,{action:'lendasThread',kind:'Promessa',title:'Devolver o anel',due:'2027-01-10'})).lendas.threads.at(-1)
 assert.equal(th.mine,true);assert.equal(th.due,'2027-01-10')
 await gm(room,{action:'lendasThread',kind:'Profecia',title:'O eclipse',secret:true})
 assert.ok(!(await a(room)).lendas.threads.some(t=>t.title==='O eclipse'))
 assert.ok((await gm(room)).lendas.threads.some(t=>t.title==='O eclipse'))
 await assert.rejects(b(room,{action:'lendasThread',thread:th.id,kind:'Promessa',title:'Mudei'}),/400/)
 await a(room,{action:'lendasThread',thread:th.id,kind:'Promessa',title:'Devolver o anel',status:'resolvido'})
 assert.equal((await gm(room)).lendas.threads.find(t=>t.id===th.id).status,'resolvido')
 await gm(room,{action:'lendasBond',from:'Ana',to:'Taverneiro',affinity:2,trust:-1,note:'Deve um favor'})
 await gm(room,{action:'lendasBond',from:'Ana',to:'Taverneiro',affinity:3,trust:0})
 assert.equal((await a(room)).lendas.bonds.filter(x=>x.from==='Ana').length,1)
 await gm(room,{action:'lendasBond',from:'Ana',to:'Espiã',affinity:-2,trust:-3,secret:true})
 assert.ok(!(await a(room)).lendas.bonds.some(x=>x.to==='Espiã'))
 await assert.rejects(gm(room,{action:'lendasBond',from:'Ana',to:'X',affinity:9,trust:0}),/400/)
 assert.deepEqual((await gm(room,{action:'lendasFame',name:'Ana',fame:4,infamy:1})).lendas.fame.Ana,{fame:4,infamy:1})
 const res=await gm(room,{action:'lendasResult',title:'Emboscada na ponte',outcome:'Vitória'})
 assert.equal(res.lendas.results.at(-1).outcome,'Vitória')
 await assert.rejects(a(room,{action:'lendasResult',title:'x',outcome:'Vitória'}),/400/)
 console.log('OK · pendências, laços, fama e resultados')
 
 // Aviso de ataque de oportunidade pelo servidor
 const now4=(await gm(room)).party
 const ana4=now4.find(t=>t.name==='Ana'),ogre4=now4.find(t=>t.name==='Ogro')
 await gm(room,{action:'move',id:ana4.id,x:10,y:6});await gm(room,{action:'move',id:ogre4.id,x:11,y:6})
 await gm(room,{action:'begin'})
 const mv=await a(room,{action:'move',id:ana4.id,x:8,y:6})
 assert.ok(mv.log.some(r=>r[0]==='Ana'&&/Saiu do alcance de Ogro/.test(r[1])))
 await assert.rejects(a(room,{action:'lendasTactics',flanking:true}),/400/)
 assert.equal((await gm(room,{action:'lendasTactics',cover:true,opportunity:false,flanking:true})).lendas.tactics.flanking,true)
 await gm(room,{action:'finish'})
 console.log('OK · aviso de ataque de oportunidade e ajustes táticos')

 // Portas secretas
 await gm(room,{action:'block',cell:40,type:'secret'})
 assert.equal((await a(room)).ext.blocks.find(x=>x.cell===40).type,'wall','jogador vê parede')
 assert.equal((await gm(room)).ext.blocks.find(x=>x.cell===40).type,'secret')
 const rv=await gm(room,{action:'block',cell:40,type:'reveal'})
 assert.equal(rv.ext.blocks.find(x=>x.cell===40).type,'door');assert.ok(rv.log.some(r=>/passagem secreta/.test(r[1])))
 console.log('OK · portas secretas')

 // Enigmas
 await assert.rejects(a(room,{action:'lendasPuzzle',kind:'Palavra',title:'x',answer:'y'}),/400/)
 await gm(room,{action:'block',cell:41,type:'door'})
 let pz=await gm(room,{action:'lendasPuzzle',kind:'Palavra',title:'A esfinge',prompt:'O que tem dentes e não morde?',answer:'Pente',reward:'A porta se abre e revela o tesouro.',hint:'Use no cabelo',limit:3,door:41})
 const pid=pz.lendas.puzzles.at(-1).id
 let pa=(await a(room)).lendas.puzzles.find(p=>p.id===pid)
 assert.equal(pa.answer,undefined);assert.equal(pa.reward,'');assert.equal(pa.hint,'')
 pz=await a(room,{action:'lendasPuzzleTry',puzzle:pid,answer:'serrote'})
 assert.ok(pz.log.some(r=>/tentou "serrote".*2 tentativa/.test(r[1])))
 await gm(room,{action:'lendasPuzzleHint',puzzle:pid})
 assert.equal((await b(room)).lendas.puzzles.find(p=>p.id===pid).hint,'Use no cabelo')
 pz=await b(room,{action:'lendasPuzzleTry',puzzle:pid,answer:'  PÉNTE '})
 pa=pz.lendas.puzzles.find(p=>p.id===pid)
 assert.ok(pa.solved);assert.equal(pa.reward,'A porta se abre e revela o tesouro.')
 assert.equal(pz.ext.blocks.find(x=>x.cell===41).type,'open','a porta ligada ao enigma abre')
 await assert.rejects(a(room,{action:'lendasPuzzleTry',puzzle:pid,answer:'pente'}),/400/)
 const lim=(await gm(room,{action:'lendasPuzzle',kind:'Combinação',title:'Cofre',answer:'4 8 15',limit:1})).lendas.puzzles.at(-1).id
 await a(room,{action:'lendasPuzzleTry',puzzle:lim,answer:'1 2 3'})
 await assert.rejects(a(room,{action:'lendasPuzzleTry',puzzle:lim,answer:'4 8 15'}),/400/,'acabaram as tentativas')
 console.log('OK · enigmas')

 // Investigação
 let cl=await gm(room,{action:'lendasClue',kind:'Pista',title:'Pegada de bota',truth:'falsa',revealed:true})
 await gm(room,{action:'lendasClue',kind:'Depoimento',title:'O guarda viu um vulto',source:'Guarda Bento',revealed:false})
 const pl=(await a(room)).lendas.clues
 assert.equal(pl.length,1);assert.equal(pl[0].truth,undefined,'jogador não sabe se é falsa')
 const clueId=pl[0].id
 await a(room,{action:'lendasHypothesis',text:'Foi o mordomo',clues:[clueId,'inventada'],confidence:3})
 assert.deepEqual((await a(room)).lendas.hypotheses[0].clues,[clueId])
 assert.equal((await b(room)).lendas.hypotheses.length,0,'hipótese é pessoal')
 assert.equal((await gm(room)).lendas.hypotheses.length,0)
 assert.ok(cl.log.some(r=>/Nova pista: Pegada/.test(r[1])))
 console.log('OK · investigação')

 // Viagem e acampamento
 const ana5=(await a(room)).party.find(t=>t.name==='Ana')
 await a(room,{action:'lendasSupplies',id:ana5.id,food:1,water:5})
 await assert.rejects(b(room,{action:'lendasSupplies',id:ana5.id,food:9,water:9}),/400/)
 await assert.rejects(a(room,{action:'lendasTravelDay',pace:'normal',terrain:'estrada'}),/400/)
 let tv5=await gm(room,{action:'lendasTravelDay',pace:'normal',terrain:'floresta',hours:8})
 assert.equal(tv5.lendas.travel.days,1);assert.equal(tv5.lendas.travel.km,20)
 tv5=await gm(room,{action:'lendasTravelDay',pace:'rapido',terrain:'estrada',hours:10})
 assert.equal(tv5.lendas.travel.supplies[ana5.id].food,0)
 assert.ok(tv5.log.some(r=>/marcha forçada/.test(r[1])))
 tv5=await gm(room,{action:'lendasTravelDay',pace:'lento',terrain:'estrada'})
 assert.ok(tv5.log.some(r=>/Ana sem comida há 1 dia/.test(r[1])))
 assert.ok(tv5.log.some(r=>/Teste de encontro/.test(r[1])),'o mestre vê o teste de encontro')
 assert.ok(!(await a(room)).log.some(r=>/Teste de encontro/.test(r[1])),'jogadores não veem')
 assert.deepEqual((await gm(room,{action:'lendasWatch',shifts:['Ana','Bruno','','']})).lendas.travel.watch,['Ana','Bruno','',''])
 console.log('OK · viagem, suprimentos e vigília')
}
server.listen(0,'127.0.0.1',()=>run().then(()=>{server.close();console.log('Todos os testes da Taverna das Lendas passaram.')},e=>{console.error(e);process.exit(1)}))
