'use strict'
// O que cada perfil enxerga e pode fazer: mestre, mestre auxiliar, jogador, bloqueado,
// quem não foi convidado e o Modo TV. Procura vazamentos de conteúdo do mestre.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const handler=require('./server.cjs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'acesso-'))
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
const SECRET='SEGREDO-DO-MESTRE'
async function run(){
 const [gm,ana,caio,duda,eva]=await Promise.all(['mestra','ana','caio','duda','eva'].map(client))
 const room='/s/'+(await gm('/rooms',{title:'Acesso',edition:'2024',public:false})).id
 const invite=(await gm(room)).invite
 for(const who of [ana,caio,duda])await who(room,undefined,{'x-invite':invite})
 await assert.rejects(eva(room),/Campanha privada/,'sem convite não entra')
 await ana(room,{action:'save',name:'Ana',role:'Guerreiro',hp:20,ac:15,fields:{edition:'2024',bio4:'20',notas:'diário da Ana'}})
 await gm(room,{action:'save',name:'Lich',role:'Morto-vivo',hp:135,ac:17,npc:true,notes:SECRET+' notas',fields:{edition:'2024',bio4:'135',plano:SECRET}})
 await gm(room,{action:'save',name:'Espião',role:'Humanoide',hp:10,ac:12,npc:true,fields:{edition:'2024'}})
 let st=await gm(room)
 const id=n=>st.party.find(t=>t.name===n).id
 await gm(room,{action:'move',id:id('Ana'),x:1,y:1});await gm(room,{action:'move',id:id('Lich'),x:3,y:1});await gm(room,{action:'move',id:id('Espião'),x:16,y:10})
 // Conteúdo do mestre espalhado pelos módulos
 await gm(room,{action:'campaign',secret:SECRET+' campanha'})
 await gm(room,{action:'page',kind:'Lugar',title:'Covil',text:SECRET+' página',secret:true})
 await gm(room,{action:'page',kind:'Lugar',title:'Vila',text:'pública',secret:false})
 await gm(room,{action:'fog',cell:16+18*10})
 await gm(room,{action:'lendasClue',kind:'Pista',title:'Carta',text:'achada',truth:'falsa',revealed:true})
 await gm(room,{action:'lendasClue',kind:'Pista',title:'Diário oculto',text:SECRET+' pista',revealed:false})
 await gm(room,{action:'lendasPuzzle',title:'Porta',kind:'Palavra',answer:'segredo do mestre',reward:SECRET+' recompensa',limit:0})
 await gm(room,{action:'lendasThread',kind:'Profecia',title:'Ruína',text:SECRET+' fio',secret:true}).catch(()=>{})
 await gm(room,{action:'lendasLegend',target:id('Lich'),perRound:3,resist:3,actions:[{name:'Toque',cost:2}],phases:[{below:50,label:'Fúria',note:SECRET+' fase'}],lair:[{name:'Sombras'}],lairActive:true})
 await gm(room,{action:'roll',formula:'1d20',label:'Oculta',scope:'master'})
 await gm(room,{action:'lendasPoint',label:'Antes do chefe'})
 await gm(room,{action:'lendasZero',lines:['aranhas'],veils:[]})
 await gm(room,{action:'health',id:id('Lich'),delta:-80})
 const g0=await gm(room)
 assert.ok(g0.log.some(r=>String(r[1]).includes(SECRET+' fase')),'o mestre recebe a anotação da fase')
 assert.ok(g0.lendas.threads.some(t=>t.secret),'pendência secreta criada')
 await ana(room,{action:'lendasZero',lines:['afogamento'],veils:[]})

 // ── Jogador ──
 const view=JSON.stringify(await ana(room))
 st=await ana(room)
 assert.ok(!view.includes(SECRET),'nenhum texto secreto chega ao jogador: '+(view.match(new RegExp('.{40}'+SECRET+'.{20}'))||[''])[0])
 assert.equal(st.ext.secret,undefined)
 assert.deepEqual(st.ext.pages.map(p=>p.title),['Vila'])
 assert.equal(st.invite,undefined,'convite só para o mestre titular')
 assert.equal(st.gm,false)
 assert.equal(st.lendas.legend,undefined);assert.equal(st.lendas.undo,undefined);assert.equal(st.lendas.points,undefined)
 assert.equal(st.lendas.zero.summary,undefined,'jogador não vê a sessão zero dos outros')
 assert.deepEqual(st.lendas.zero.mine.lines,['afogamento'])
 assert.deepEqual(st.lendas.clues.map(c=>[c.title,c.truth]),[['Carta',undefined]],'pista oculta e verdade escondidas')
 assert.equal(st.lendas.puzzles[0].answer,undefined);assert.equal(st.lendas.puzzles[0].reward,'')
 assert.ok(!st.party.some(t=>t.name==='Espião'),'criatura na névoa não aparece')
 const lich=st.party.find(t=>t.name==='Lich')
 assert.ok(lich&&lich.fields===undefined&&lich.notes===undefined&&!lich.edit,'ficha da criatura não vem para o jogador')
 assert.ok(st.party.find(t=>t.name==='Ana').edit,'a própria ficha vem completa')
 assert.ok(!st.log.some(r=>r[1]==='Oculta'),'rolagem oculta do mestre')
 const ledger=await ana(room,{action:'ledger'})
 assert.deepEqual([ledger.versions,ledger.audit,ledger.members,ledger.blocked],[[],[],[],[]])
 for(const action of ['backup','recover','snapshot','visibility','access','world','link'])await assert.rejects(ana(room,{action,member:'duda',role:'assistant',version:'x'}),/400|403|não permitida/,'jogador: '+action)
 const gmOnly=[
 {action:'begin'},{action:'next'},{action:'finish'},{action:'fog',mode:'clear'},{action:'map',map:1},{action:'remove',id:id('Lich')},
 {action:'campaign',secret:'x'},{action:'page',title:'x'},{action:'block',cell:5,type:'wall'},{action:'sight',radius:3},
 {action:'status',target:id('Lich'),effect:'stunned',label:'x',rounds:1},{action:'edition',edition:'5e'},
 {action:'lendasWeather',kind:'rain',time:'day',intensity:1},{action:'lendasUndo'},{action:'lendasPoint'},{action:'lendasRestore',point:'x'},
 {action:'lendasLegend',target:id('Lich')},{action:'lendasLegendUse',target:id('Lich'),index:0},{action:'lendasLair',target:id('Lich'),index:0},
 {action:'lendasCastApply',cast:'x'},{action:'lendasClue',kind:'Pista',title:'x'},{action:'lendasPuzzle',title:'x',kind:'Palavra',answer:'x'},
 {action:'lendasTravelDay',pace:'normal',terrain:'estrada'},{action:'lendasTactics'},{action:'lendasMemorial',fate:'Caído',name:'x'},{action:'lendasStatsReset'}]
 for(const a of gmOnly)await assert.rejects(ana(room,a),/400/,'jogador não pode: '+a.action)
 // Fichas dos outros
 await assert.rejects(ana(room,{action:'health',id:id('Lich'),delta:-50}),/400/)
 await assert.rejects(ana(room,{action:'move',id:id('Lich'),x:5,y:5}),/400/)
 await assert.rejects(ana(room,{action:'save',id:id('Lich'),name:'Lich',hp:1,ac:1}),/400/)
 await assert.rejects(ana(room,{action:'lendasCast',id:id('Lich'),spell:'fireball'}),/400/)
 assert.equal((await gm(room)).party.find(t=>t.name==='Lich').hp,55,'os PV não mudaram com as tentativas do jogador')
 console.log('OK · jogador: nada do mestre no que recebe e '+gmOnly.length+' ações do mestre recusadas')

 // ── Mestre auxiliar ──
 await gm(room,{action:'access',member:'caio',role:'assistant'})
 st=await caio(room)
 assert.equal(st.gm,true,'auxiliar ajuda a mestrar');assert.ok(st.lendas.legend)
 assert.equal(st.invite,undefined,'convite continua com o titular')
 const aux=await caio(room,{action:'ledger'})
 assert.deepEqual([aux.versions,aux.audit,aux.members],[[],[],[]],'histórico, auditoria e membros só para o titular')
 for(const action of ['backup','recover','snapshot','visibility','access'])await assert.rejects(caio(room,{action,member:'ana',role:'block',version:'x'}),/400|403|não permitida/,'auxiliar: '+action)
 assert.equal((await gm(room)).public,false,'auxiliar não abriu a mesa')
 console.log('OK · mestre auxiliar ajuda na mesa sem mexer em acesso, cópias e histórico')

 // ── Bloqueado e Modo TV ──
 await gm(room,{action:'access',member:'duda',role:'block'})
 await assert.rejects(duda(room),/Acesso suspenso/)
 const tv=JSON.stringify(await gm(room,undefined,{'x-view':'tv'}))
 assert.ok(!tv.includes(SECRET),'Modo TV não mostra segredos mesmo aberto pelo mestre')
 st=JSON.parse(tv)
 assert.equal(st.gm,false);assert.equal(st.invite,undefined);assert.ok(!st.party.some(t=>t.name==='Espião'))
 const audit=(await gm(room,{action:'ledger'})).audit
 assert.ok(audit.some(e=>e.event==='Permissão alterada'&&e.target==='duda'),'auditoria registra o bloqueio')
 console.log('OK · bloqueado fica de fora, Modo TV sem segredos e auditoria do titular')

 // ── Edições simultâneas ──
 st=await ana(room)
 const mine=st.party.find(t=>t.name==='Ana')
 await gm(room,{action:'save',id:mine.id,name:'Ana',role:'Guerreiro',hp:mine.hp,ac:16,fields:mine.fields,baseVersion:mine.baseVersion})
 await assert.rejects(ana(room,{action:'save',id:mine.id,name:'Ana',role:'Guerreiro',hp:mine.hp,ac:14,fields:mine.fields,baseVersion:mine.baseVersion}),/A ficha mudou/,'a segunda edição não apaga a primeira')
 await Promise.all(Array.from({length:24},(_,i)=>(i%2?ana:gm)(room,{action:'chat',msg:'mensagem '+i})))
 const after=await gm(room)
 assert.equal(after.log.filter(r=>/^mensagem \d+$/.test(r[1])).length,24,'24 mensagens ao mesmo tempo, nenhuma perdida')
 assert.equal(after.party.find(t=>t.name==='Ana').ac,16)
 const file=fs.readdirSync('.').find(f=>/^[a-f0-9]{16}\.json$/.test(f))
 JSON.parse(fs.readFileSync(file,'utf8'))
 console.log('OK · edições simultâneas: conflito de ficha detectado e 24 ações paralelas gravadas')
}
server.listen(0,'127.0.0.1',async()=>{
 try{await run();console.log('Todos os testes de acesso passaram.')}
 catch(e){console.error(e);process.exitCode=1}
 finally{server.close();process.chdir(__dirname);fs.rmSync(dir,{recursive:true,force:true})}
})
