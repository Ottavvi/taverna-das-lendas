'use strict'
// Blocos 21 a 49: sobrevivência, mecanismos, inscrições, comércio, justiça, planos, identidades,
// festival, rumores, projetos, regras, negociação, refazer e correio com mensageiro.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const handler=require('./server.cjs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'vida-'))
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
const find=(st,n)=>st.party.find(t=>t.name===n)
async function run(){
 const [gm,ana,bia]=await Promise.all(['mestra','ana','bia'].map(client))
 const room='/s/'+(await gm('/rooms',{title:'Vida',edition:'2024',public:true})).id
 await ana(room,{action:'save',name:'Ana',role:'Mago',hp:30,ac:12,fields:{edition:'2024',bio4:'30',a2:'14',combat3:'Comum, Élfico',gear:'[]'}})
 await bia(room,{action:'save',name:'Bia',role:'Ladina',hp:25,ac:14,fields:{edition:'2024',bio4:'25',combat3:'Comum, Dracônico Antigo',gear:'[]'}})
 await gm(room,{action:'save',name:'Lobo',role:'Fera',hp:11,ac:13,npc:true,fields:{edition:'2024',bio4:'11'}})
 let st=await gm(room);const ids=Object.fromEntries(st.party.map(t=>[t.name,t.id])),id=n=>ids[n]
 const W=async(n,v)=>{const g=await gm(room);g.ext.wallet??={};/* carteira pelo tesouro do encontro */await gm(room,{action:'lendasLoot',amount:v,targets:[id(n)]})}

 // ── 21 · Aflições e masmorra ──
 await gm(room,{action:'lendasAffliction',target:id('Ana'),kind:'Doença',name:'Febre do pântano',save:2,dc:5,cure:1,stages:3,effect:'Desvantagem em CON'})
 st=await ana(room);const aff=st.lendas.afflictions[id('Ana')][0]
 assert.equal(aff.name,'Febre do pântano')
 assert.deepEqual(Object.keys((await bia(room)).lendas.afflictions),[],'cada um vê só as próprias aflições')
 st=await gm(room,{action:'lendasAfflictionCheck',target:id('Ana'),affliction:aff.id})
 assert.ok(st.log.some(r=>/Livre de Febre do pântano|Febre do pântano piora/.test(r[1])))
 await ana(room,{action:'lendasSenses',id:id('Ana'),light:4})
 for(let i=0;i<6;i++)st=await gm(room,{action:'lendasDungeonTurn',every:2})
 assert.match(st.log.filter(r=>/Turno de exploração/.test(r[1])).at(-1)[1],/Turno de exploração 6 · 1 h 0 min.*tochas/)
 assert.equal(find(st,'Ana').light,undefined,'a tocha acabou depois de uma hora')
 assert.equal(st.log.filter(r=>/Teste de encontro/.test(r[1])).length,3,'três testes secretos de encontro')
 assert.ok(!(await ana(room)).log.some(r=>/Teste de encontro/.test(r[1])))
 console.log('OK · doenças com salvaguarda e turnos de masmorra com tochas e encontros secretos')

 // ── 22 · Inspiração ──
 await gm(room,{action:'lendasInspire',target:id('Ana'),reason:'Ótima cena'})
 assert.equal(find(await bia(room),'Ana').inspired,true,'todos veem quem tem inspiração')
 st=await ana(room,{action:'lendasInspireUse',id:id('Ana'),give:id('Bia')})
 assert.equal(find(st,'Bia').inspired,true);assert.equal(find(await gm(room),'Ana').inspired,undefined)
 console.log('OK · inspiração dada, passada a um aliado e usada')

 // ── 28 · Alavancas cooperativas ──
 await gm(room,{action:'block',cell:20,type:'door'})
 await gm(room,{action:'lendasLever',title:'Portão',count:3,target:'101',coop:2,door:20})
 let lever=(await ana(room)).lendas.levers[0]
 assert.equal(lever.target,undefined,'a combinação é segredo')
 await ana(room,{action:'lendasLeverPull',lever:lever.id,index:0})
 st=await ana(room,{action:'lendasLeverPull',lever:lever.id,index:2})
 assert.match(st.log.at(-1)[1],/falta mais gente/)
 await bia(room,{action:'lendasLeverPull',lever:lever.id,index:1})
 st=await bia(room,{action:'lendasLeverPull',lever:lever.id,index:1})
 assert.match(st.log.at(-1)[1],/o mecanismo cede e a passagem se abre/)
 assert.equal(st.ext.blocks.find(b=>b.cell===20).type,'open')
 console.log('OK · alavancas que precisam de duas pessoas e abrem a porta')

 // ── 29 · Inscrição antiga ──
 await gm(room,{action:'lendasInscription',title:'Lápide',language:'Élfico',related:'Dracônico Antigo',text:'Aqui jaz o rei que traiu a coroa e o dragão',dc:5})
 const insc=w=>w.lendas.inscriptions[0]
 assert.equal(insc(await ana(room)).level,'fluente');assert.equal(insc(await ana(room)).text,'Aqui jaz o rei que traiu a coroa e o dragão')
 const partial=insc(await bia(room))
 assert.match(partial.level,/50% decifrado/);assert.notEqual(partial.text,'Aqui jaz o rei que traiu a coroa e o dragão')
 for(let i=0;i<3;i++)await bia(room,{action:'lendasDecipher',id:id('Bia'),inscription:partial.id,bonus:20})
 assert.equal(insc(await bia(room)).level,'decifrada')
 console.log('OK · inscrição lida por quem sabe, meio lida por idioma parecido e decifrada aos poucos')

 // ── 30 e 31 · Dado físico, barganha, leilão e encomenda ──
 st=await ana(room,{action:'lendasPhysical',id:id('Ana'),formula:'1d20+5',total:18,label:'Furtividade'})
 assert.equal(st.log.at(-1)[1],'Dado físico · 1d20+5 = 18 · Furtividade')
 st=await bia(room,{action:'lendasHaggle',id:id('Bia'),item:'Corda',price:100,dc:15,bonus:2})
 assert.match(st.log.at(-1)[1],/^Corda · 100 PO → (80|90|100|110) PO/)
 await W('Ana',200)
 await bia(room,{action:'lendasAuction',id:id('Bia'),item:'Mapa do tesouro',min:20})
 const auc=(await ana(room)).lendas.auctions[0]
 await assert.rejects(ana(room,{action:'lendasBid',id:id('Ana'),auction:auc.id,amount:500}),/Sem PO/)
 await assert.rejects(bia(room,{action:'lendasBid',id:id('Bia'),auction:auc.id,amount:30}),/próprio leilão/)
 await ana(room,{action:'lendasBid',id:id('Ana'),auction:auc.id,amount:60})
 st=await bia(room,{action:'lendasAuctionClose',auction:auc.id})
 assert.equal(st.log.at(-1)[1],'Mapa do tesouro vendido para Ana por 60 PO')
 const funds=(await gm(room)).ext.funds
 assert.deepEqual([funds[id('Ana')],funds[id('Bia')]],[140,60])
 await ana(room,{action:'lendasOrder',id:id('Ana'),item:'Cajado entalhado',maker:'Brom',price:40,days:2})
 st=await gm(room,{action:'lendasOrderDeliver',order:(await gm(room)).lendas.orders[0].id})
 assert.equal((await gm(room)).ext.funds[id('Ana')],100);assert.ok(JSON.parse(find(st,'Ana').fields.gear).some(i=>i.name==='Cajado entalhado'))
 console.log('OK · dado físico, barganha, leilão com carteira e encomenda com sinal')

 // ── 32 · Justiça ──
 await gm(room,{action:'lendasLaw',region:'Porto',text:'Proibido magia no mercado',penalty:'10 PO'})
 await gm(room,{action:'lendasCrime',who:'Bia',what:'Roubo no mercado',bounty:50,status:'Procurado'})
 await gm(room,{action:'lendasCrime',who:'Duque',what:'Traição',secret:true})
 st=await ana(room)
 assert.deepEqual(st.lendas.crimes.map(c=>c.who),['Bia'],'crime secreto escondido')
 assert.ok(st.log.some(r=>/Procura-se Bia · Roubo no mercado · recompensa de 50 PO/.test(r[1])))
 console.log('OK · leis, procurados e registro secreto')

 // ── 34 e 35 · Planos, controle e disfarce ──
 await gm(room,{action:'lendasPlane',plane:'Sonho de Ana',targets:[id('Ana'),id('Lobo')],rate:'1 h = 1 min'})
 assert.ok(!find(await bia(room),'Lobo')&&!find(await bia(room),'Ana'),'Bia não vê quem está no sonho')
 assert.ok(find(await ana(room),'Lobo'),'Ana vê o lobo no sonho')
 await gm(room,{action:'lendasPlane',plane:'',targets:[id('Ana'),id('Lobo')]})
 await gm(room,{action:'lendasControl',target:id('Lobo'),user:'bia'})
 assert.ok(find(await bia(room),'Lobo').edit,'Bia controla o lobo')
 await bia(room,{action:'move',id:id('Lobo'),x:5,y:5})
 await gm(room,{action:'lendasControl',target:id('Lobo'),back:true})
 await assert.rejects(bia(room,{action:'move',id:id('Lobo'),x:6,y:5}),/400/)
 await bia(room,{action:'lendasDisguise',target:id('Bia'),name:'Lady Corvo',goal:'Roubar o selo'})
 st=await ana(room);assert.ok(find(st,'Lady Corvo')&&!find(st,'Bia'),'os outros veem só o nome falso')
 assert.ok(!st.log.some(r=>/Roubar o selo/.test(r[1])))
 st=await bia(room,{action:'lendasDisguise',target:id('Bia'),reveal:true})
 assert.equal(st.log.at(-1)[1],'Lady Corvo era Bia!')
 console.log('OK · planos separados, controle emprestado e devolvido, disfarce revelado')

 // ── 37 e 38 · Festival e rumores ──
 st=await gm(room,{action:'lendasContest',kind:'Bebida',targets:[id('Ana'),id('Bia')],bonuses:{},prize:10})
 assert.match(st.log.at(-1)[1],/^Bebida · Caneca 1 \(CD 10\)/)
 st=await gm(room,{action:'lendasContest',kind:'Arco e flecha',rounds:3,targets:[id('Ana'),id('Bia')],bonuses:{[id('Ana')]:5}})
 assert.match(st.log.at(-1)[1],/^Arco e flecha · Ana \d+ · Bia \d+/)
 await gm(room,{action:'lendasRumor',text:'Um dragão foi visto perto das 3 minas.',cities:'Porto, Vale, Forte',truth:'verdade'})
 await gm(room,{action:'lendasRumorSpread'});await gm(room,{action:'lendasRumorSpread'})
 const rumor=(await ana(room)).lendas.rumors[0]
 assert.deepEqual(Object.keys(rumor.reach),['Porto','Vale','Forte']);assert.equal(rumor.truth,undefined)
 console.log('OK · competições e rumores que mudam de cidade em cidade')

 // ── 39 e 42 · Projetos ──
 await ana(room,{action:'lendasProject',id:id('Ana'),kind:'Ação secreta',title:'Seguir o duque',goal:1,dc:5})
 const proj=(await ana(room)).lendas.projects[0]
 assert.equal((await bia(room)).lendas.projects.length,0,'ação secreta não aparece para os outros')
 st=await ana(room,{action:'lendasProjectWork',id:id('Ana'),project:proj.id,bonus:10})
 assert.ok(!(await bia(room)).log.some(r=>/Seguir o duque/.test(r[1])))
 assert.ok((await gm(room)).log.some(r=>/Seguir o duque está pronto/.test(r[1])))
 await gm(room,{action:'lendasProjectResolve',project:proj.id,result:'Descobre o esconderijo'})
 assert.equal((await ana(room)).lendas.projects[0].result,'Descobre o esconderijo')
 console.log('OK · projeto entre sessões com ação secreta para o mestre')

 // ── 48 · Trava de regras ──
 await gm(room,{action:'lendasRulesLock',on:true})
 await assert.rejects(gm(room,{action:'edition',edition:'5e'}),/travadas/)
 await gm(room,{action:'lendasRulesLock',on:false})
 console.log('OK · regras travadas durante a sessão')

 // ── 49 · Negociação e rivais ──
 await gm(room,{action:'lendasAttitude',target:id('Lobo'),attitude:1})
 st=await ana(room,{action:'lendasParley',id:id('Ana'),target:id('Lobo'),bonus:30})
 assert.equal(st.log.at(-1)[1],'Atitude: Indiferente → Amistoso · aceita conversar')
 await gm(room,{action:'lendasRival',target:id('Lobo'),rival:'Ana',note:'Ela o poupou',encounter:true})
 assert.equal((await gm(room)).lendas.rivals.Lobo.rivals[0],'Ana');assert.equal((await ana(room)).lendas.rivals,undefined)
 console.log('OK · negociação muda a atitude e rivalidades ficam com o mestre')

 // ── 26 · Refazer e ponto de restauração com ficha inteira ──
 await gm(room,{action:'lendasPoint',label:'Antes'})
 const ana0=find(await gm(room),'Ana')
 await ana(room,{action:'save',id:ana0.id,name:'Ana',role:'Mago',hp:ana0.hp,ac:12,fields:{...ana0.fields,gear:'[{"name":"Pena","qty":1,"weight":0,"ac":0}]'},baseVersion:ana0.baseVersion})
 const pts=(await gm(room)).lendas.points
 st=await gm(room,{action:'lendasRestore',point:pts.at(-1).id})
 assert.ok(JSON.parse(find(st,'Ana').fields.gear).some(i=>i.name==='Cajado entalhado'),'ponto de restauração devolve a mochila')
 st=await gm(room,{action:'begin'})
 const hp0=find(st,'Lobo').hp
 await gm(room,{action:'health',id:id('Lobo'),delta:-3})
 await gm(room,{action:'lendasUndo'})
 assert.equal(find(await gm(room),'Lobo').hp,hp0)
 st=await gm(room,{action:'lendasRedo'})
 assert.equal(find(st,'Lobo').hp,hp0-3,'refazer devolve o que o desfazer tirou')
 await assert.rejects(gm(room,{action:'lendasRedo'}),/Nada para refazer/)
 await gm(room,{action:'finish'})
 console.log('OK · refazer e restauração da ficha inteira')

 // ── 36 · Correio por mensageiro e interceptação ──
 await ana(room,{action:'lendasLetter',id:id('Ana'),kind:'Carta',title:'Plano',text:'Fuga ao amanhecer',to:['bia'],courier:'mensageiro',days:1,seal:'Rosa'})
 assert.equal((await bia(room)).lendas.letters.length,0,'ainda em trânsito')
 const transit=(await gm(room)).lendas.letters[0]
 assert.deepEqual([transit.transit,transit.text],[true,''],'mestre vê que existe, sem ler')
 st=await gm(room,{action:'lendasLetterIntercept',letter:transit.id})
 assert.ok(st.log.some(r=>r[1]==='Fuga ao amanhecer'),'interceptada: o mestre lê');assert.ok(!(await bia(room)).log.some(r=>r[1]==='Fuga ao amanhecer'),'em segredo')
 console.log('OK · carta por mensageiro em trânsito e interceptação')

 // ── 33 · Linha da investigação ──
 await gm(room,{action:'lendasClue',kind:'Pista',title:'Luva',text:'x',revealed:true,when:'Meia-noite',order:2})
 assert.equal((await ana(room)).lendas.clues[0].when,'Meia-noite')
 console.log('OK · pistas com quando e ordem para a linha da investigação')
}
server.listen(0,'127.0.0.1',async()=>{
 try{await run();console.log('Todos os testes de vida passaram.')}
 catch(e){console.error(e);process.exitCode=1}
 finally{server.close();process.chdir(__dirname);fs.rmSync(dir,{recursive:true,force:true})}
})
