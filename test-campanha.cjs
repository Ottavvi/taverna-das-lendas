'use strict'
// Blocos 6 e 9: missões com consequências, cartas, registros ligados, resumo da sessão, rotinas e clima do calendário.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const handler=require('./server.cjs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'campanha-'))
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
 const [gm,ana,bruno]=await Promise.all(['mestra','ana','bruno'].map(client))
 const room='/s/'+(await gm('/rooms',{title:'Crônicas',edition:'2024',public:true})).id
 await ana(room,{action:'save',name:'Ana',role:'Guerreiro',hp:30,ac:15,fields:{edition:'2024',bio4:'30',bio3:'100'}})
 await bruno(room,{action:'save',name:'Bruno',role:'Ladino',hp:20,ac:14,fields:{edition:'2024',bio4:'20'}})
 let st=await gm(room);const id=n=>find(st,n).id
 const ledger=async who=>(await who(room,{action:'ledger'})).entries

 // ── Missão ramificada ──
 await gm(room,{action:'note',type:'Lugar',title:'Cripta escondida',text:'Embaixo do templo',private:true})
 await gm(room,{action:'note',type:'Missão',title:'O ídolo roubado',text:'Recuperar o ídolo',goals:'Achar o ladrão\nRecuperar o ídolo',paths:'Devolver ao templo\nVender ao mercador',reward:'Depende'})
 let entries=await ledger(gm)
 const mission=entries.find(e=>e.title==='O ídolo roubado'),crypt=entries.find(e=>e.title==='Cripta escondida')
 assert.ok(!(await ledger(ana)).some(e=>e.title==='Cripta escondida'),'registro secreto escondido')
 await gm(room,{action:'lendasMissionPlan',entry:mission.id,outcomes:{'Devolver ao templo':{gold:101,xp:300,faction:'Templo do Sol',rep:20,reveal:[crypt.id],text:'Os sacerdotes abrem a cripta'},'Vender ao mercador':{gold:500,faction:'Templo do Sol',rep:-30}}})
 await assert.rejects(gm(room,{action:'lendasMissionReward',entry:mission.id,targets:[id('Ana'),id('Bruno')]}),/Conclua a missão/)
 const fresh=async()=>(await ledger(gm)).find(e=>e.id===mission.id)
 for(const index of [0,1])await gm(room,{action:'objective',entry:mission.id,index,revision:(await fresh()).revision||0})
 await gm(room,{action:'resolve',entry:mission.id,revision:(await fresh()).revision||0})
 await assert.rejects(gm(room,{action:'lendasMissionReward',entry:mission.id,targets:[id('Ana')]}),/caminho/)
 const m=await fresh()
 await gm(room,{action:'note',entry:mission.id,revision:m.revision,type:'Missão',title:m.title,text:m.text,goals:m.goals.map(g=>g.label).join('\n'),paths:m.paths.join('\n'),choice:'Devolver ao templo',reward:m.reward}).catch(e=>{if(!/Reabra a missão/.test(e.message))throw e})
 // Missão concluída não aceita edição: reabre, escolhe o caminho e conclui de novo
 if(!(await fresh()).choice){
 await gm(room,{action:'resolve',entry:mission.id,revision:(await fresh()).revision})
 const m2=await fresh()
 await gm(room,{action:'note',entry:mission.id,revision:m2.revision,type:'Missão',title:m2.title,text:m2.text,goals:m2.goals.map(g=>g.label).join('\n'),paths:m2.paths.join('\n'),choice:'Devolver ao templo',reward:m2.reward})
 await gm(room,{action:'resolve',entry:mission.id,revision:(await fresh()).revision})
 }
 st=await gm(room,{action:'lendasMissionReward',entry:mission.id,targets:[id('Ana'),id('Bruno')]})
 assert.equal(st.log.at(-1)[1],'O ídolo roubado · Devolver ao templo · 101 PO (50 para cada, 1 no tesouro) · 300 XP para cada · Templo do Sol +20 · revelado: Cripta escondida · Os sacerdotes abrem a cripta')
 assert.equal(find(st,'Ana').fields.bio3,'400')
 assert.equal((await ana(room)).ext.funds[id('Ana')],50)
 assert.ok((await ledger(ana)).some(e=>e.title==='Cripta escondida'),'consequência revela o registro')
 assert.deepEqual(st.lendas.fame['Templo do Sol'],{fame:4,infamy:0})
 await assert.rejects(gm(room,{action:'lendasMissionReward',entry:mission.id,targets:[id('Ana')]}),/já foi entregue/)
 await assert.rejects(ana(room,{action:'lendasMissionReward',entry:mission.id,targets:[id('Ana')]}),/400/)
 console.log('OK · missão ramificada: caminho escolhido, PO, XP, reputação e registro revelado uma única vez')

 // ── Cartas ──
 st=await ana(room)
 assert.ok(st.mailbox.some(r=>r.user==='bruno'&&r.names.includes('Bruno')))
 await ana(room,{action:'lendasLetter',id:id('Ana'),kind:'Carta',title:'Plano',text:'Encontre-me no cais à meia-noite.',to:['bruno'],seal:'Lobo de prata',vanish:true})
 assert.equal((await gm(room)).lendas.letters.length,0,'o mestre não lê carta entre jogadores')
 st=await bruno(room)
 const letter=st.lendas.letters[0]
 assert.deepEqual([letter.from,letter.seal,letter.read,letter.text],['Ana','Lobo de prata',false,'Encontre-me no cais à meia-noite.'])
 await bruno(room,{action:'lendasLetterRead',letter:letter.id})
 assert.deepEqual((await ana(room)).lendas.letters[0].readBy,['bruno'],'a remetente vê que foi lida')
 await assert.rejects(ana(room,{action:'lendasLetterRead',letter:letter.id}),/não encontrada/)
 await gm(room,{action:'lendasLetter',kind:'Pergaminho',title:'Profecia',text:'O sol cairá.',to:['ana','bruno'],signature:'O Oráculo'})
 assert.equal((await ana(room)).lendas.letters.find(x=>x.kind==='Pergaminho').from,'O Oráculo')
 await assert.rejects(ana(room,{action:'lendasLetter',kind:'Carta',text:'x',to:['ninguem']}),/destinatário/)
 console.log('OK · cartas e pergaminhos com destinatários, selo, leitura e mensagem que some')

 // ── Registros ligados a fichas e ao mapa ──
 await gm(room,{action:'lendasEntryLink',entry:mission.id,who:[id('Ana')],cell:40})
 await gm(room,{action:'note',type:'Evento',title:'Traição',text:'segredo',private:true})
 const secretEntry=(await ledger(gm)).find(e=>e.title==='Traição')
 await gm(room,{action:'lendasEntryLink',entry:secretEntry.id,who:[id('Ana')],cell:41})
 st=await ana(room)
 assert.deepEqual(Object.keys(st.lendas.entryLinks),[mission.id],'ligação de registro secreto não aparece')
 assert.equal(Object.keys((await gm(room)).lendas.entryLinks).length,2)
 console.log('OK · registros ligados a fichas e ao mapa, respeitando o que é secreto')

 // ── Resumo para retomar ──
 await gm(room,{action:'roll',formula:'1d20',label:'Oculta',scope:'master'})
 st=await gm(room,{action:'lendasSessionMark',label:'Sessão 1',note:'Lembrar do ladrão'})
 const recap=(await ana(room)).lendas.sessions[0]
 assert.equal(recap.label,'Sessão 1');assert.equal(recap.note,undefined)
 assert.ok(recap.lines.some(r=>/ídolo/.test(r[1])));assert.ok(!recap.lines.some(r=>/Oculta/.test(r[1])),'rolagem oculta fora do resumo')
 assert.deepEqual(recap.party.map(p=>p.name),['Ana','Bruno'])
 console.log('OK · resumo da sessão para retomar')

 // ── Rotinas e calendário ──
 await gm(room,{action:'lendasRoutine',npc:'Ferreiro Brom',plan:{'Manhã':'Forja','Tarde':'Forja','Noite':'Taverna'},days:[0,1,2,3,4],public:true})
 await gm(room,{action:'lendasRoutine',npc:'Espião',plan:{'Noite':'Esgotos'},public:false})
 st=await ana(room)
 assert.deepEqual(st.lendas.routines.map(r=>r.npc),['Ferreiro Brom'],'rotina secreta escondida e só as de hoje')
 await gm(room,{action:'link'})
 await gm(room,{action:'world',kind:'market',title:'Porto Real'})
 await gm(room,{action:'lendasWeatherFollow',on:true})
 st=await gm(room,{action:'world',kind:'day',text:'Passa um dia'})
 st=await gm(room,{action:'world',kind:'day',text:'Passa outro'})
 assert.ok(st.log.some(r=>/^Dia 3 · .* em Porto Real$/.test(r[1])),'o clima do mapa segue o calendário')
 assert.equal(st.lendas.day,3)
 for(let d=0;d<3;d++)st=await gm(room,{action:'world',kind:'day',text:'dia'})
 assert.equal((await ana(room)).lendas.routines.length,0,'no sexto dia da semana o ferreiro não trabalha')
 console.log('OK · rotinas de PdM pelo dia da semana e clima seguindo o calendário')
}
server.listen(0,'127.0.0.1',async()=>{
 try{await run();console.log('Todos os testes de campanha passaram.')}
 catch(e){console.error(e);process.exitCode=1}
 finally{server.close();process.chdir(__dirname);fs.rmSync(dir,{recursive:true,force:true})}
})
