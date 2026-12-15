'use strict'
// Reações de magia: Contramágica (2014 e 2024) e Repreensão Infernal.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const handler=require('./server.cjs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'reacoes-'))
const server=require('node:http').createServer(handler)
process.chdir(dir)
async function client(login){
 let cookie=''
 async function call(route,body){
 const r=await fetch('http://127.0.0.1:'+server.address().port+route,{method:body?'POST':'GET',headers:{cookie,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 const data=await r.json()
 if(r.status!==200)throw Error(r.status+' '+data.error)
 return data
 }
 await call('/auth',{action:'register',login,password:crypto.randomUUID()})
 return call
}
const find=(st,name)=>st.party.find(t=>t.name===name)
const mago=(edition,spells)=>({auto:'on',edition,level:'5',baseJob:'Mago',a0:'8',a1:'14',a2:'14',a3:'18',a4:'12',a5:'10',bio4:'32',spells1:spells})

// Mesa com uma maga que conhece Contramágica e um mago inimigo que conjura Bola de Fogo.
async function mesa(gm,ana,edition){
 const room='/s/'+(await gm('/rooms',{title:'Reações '+edition,edition,public:true})).id
 await ana(room,{action:'save',name:'Ana',role:'Mago',hp:32,ac:12,fields:mago(edition,'Contramágica\nEscudo')})
 await gm(room,{action:'save',name:'Mago inimigo',role:'Mago',hp:30,ac:12,npc:true,fields:mago(edition,'Bola de Fogo')})
 await gm(room,{action:'save',name:'Orc',role:'Criatura',hp:15,ac:10,npc:true,fields:{edition,bio4:'15',a1:'10'}})
 let st=await gm(room)
 const id=n=>find(st,n).id
 await gm(room,{action:'move',id:id('Ana'),x:2,y:5});await gm(room,{action:'move',id:id('Mago inimigo'),x:9,y:5});await gm(room,{action:'move',id:id('Orc'),x:3,y:6})
 st=await gm(room,{action:'begin'})
 return {room,id,st}
}

async function run(){
 const [gm,ana]=await Promise.all(['mestra','ana'].map(client))

 // ── 2014: Contramágica de 3º círculo anula sozinha uma magia de 3º; o espaço de quem conjurou é gasto ──
 {
 const {room,id}=await mesa(gm,ana,'5e')
 const fireball={action:'lendasCast',id:id('Mago inimigo'),spell:'fireball',slot:3,pool:'slots3',x:2,y:5,targets:[id('Ana'),id('Orc')]}
 let st=await gm(room,fireball)
 assert.match(st.log.at(-1)[1],/Começa a conjurar Bola de Fogo \(3º círculo\) · Ana pode responder com Contramágica/)
 const view=await ana(room)
 assert.equal(view.pending.kind,'counter')
 assert.deepEqual(view.pending.choices,['Contramágica'])
 assert.equal(view.pending.spell,'Bola de Fogo')
 await assert.rejects(gm(room,{action:'next',turnKey:st.turnKey}),/Resolva/,'o turno não anda com a Contramágica pendente')
 await assert.rejects(gm(room,fireball),/Resolva/,'não dá para conjurar outra magia por cima')
 st=await ana(room,{action:'resolveReaction',id:id('Ana'),event:view.pending.id,choice:'Contramágica'})
 assert.equal(st.pending,undefined)
 assert.ok(st.log.some(r=>/^Contramágica \(3º círculo\) · Magias · 3º · restam 1 de 2 · anula sozinha .* Bola de Fogo foi anulada$/.test(r[1])))
 assert.ok(!st.log.some(r=>/^Conjura Bola de Fogo/.test(r[1])),'a Bola de Fogo não aconteceu')
 st=await gm(room)
 assert.equal(find(st,'Ana').hp,32)
 assert.ok(st.log.some(r=>r[0]==='Mago inimigo'&&/Bola de Fogo anulada · Magias · 3º · restam 1 de 2/.test(r[1])),'2014: o espaço de quem conjurou é gasto')
 assert.equal(find(st,'Ana').reacted,true)
 // Com a reação gasta, a próxima magia sai direto
 st=await gm(room,fireball)
 assert.ok(st.log.some(r=>/^Conjura Bola de Fogo/.test(r[1])))
 assert.equal(st.pending,undefined)
 console.log('OK · Contramágica 2014: anula magia de 3º, gasta os dois espaços e só uma vez por rodada')
 }

 // ── 2024: salvaguarda de Constituição de quem conjura; "Passar" deixa a magia acontecer ──
 {
 const {room,id}=await mesa(gm,ana,'2024')
 const fireball={action:'lendasCast',id:id('Mago inimigo'),spell:'fireball',slot:3,pool:'slots3',x:2,y:5,targets:[id('Ana'),id('Orc')]}
 let st=await gm(room,fireball),view=await ana(room)
 st=await ana(room,{action:'resolveReaction',id:id('Ana'),event:view.pending.id,choice:'Passar'})
 assert.ok(st.log.some(r=>/^Conjura Bola de Fogo/.test(r[1])),'passar retoma a conjuração')
 assert.ok(!st.log.some(r=>/^Contramágica/.test(r[1])))
 assert.notEqual(find(st,'Ana').reacted,true,'passar não gasta a reação')
 // Nova rodada não é necessária: a reação continua livre, então a próxima magia pausa de novo
 st=await gm(room,{...fireball,slot:3,pool:'slots3'})
 view=await ana(room)
 assert.equal(view.pending.kind,'counter')
 st=await ana(room,{action:'resolveReaction',id:id('Ana'),event:view.pending.id,choice:'Contramágica'})
 const line=st.log.find(r=>/^Contramágica/.test(r[1]))[1]
 assert.match(line,/salvaguarda de Constituição \(CD 15\)/)
 const save=st.log.find(r=>/^Salvaguarda de Constituição · Contramágica/.test(r[1]))
 assert.equal(save[5].dc,15)
 if(/foi anulada/.test(line))assert.ok(!st.log.some((r,i)=>i>st.log.indexOf(save)&&/^Conjura Bola de Fogo/.test(r[1])),'anulada: a magia não acontece')
 else assert.ok(st.log.some((r,i)=>i>st.log.indexOf(save)&&/^Conjura Bola de Fogo/.test(r[1])),'resistiu: a magia acontece')
 st=await gm(room)
 assert.ok(!st.log.some(r=>/Bola de Fogo anulada · Magias/.test(r[1])),'2024: o espaço de quem conjurou não é gasto')
 console.log('OK · Contramágica 2024: salvaguarda de Constituição, Passar retoma a magia')
 }

 // ── Repreensão Infernal: depois do dano, fogo em quem atacou ──
 {
 const room='/s/'+(await gm('/rooms',{title:'Repreensão',edition:'2024',public:true})).id
 const bruxo={auto:'on',edition:'2024',level:'5',baseJob:'Bruxo',a0:'8',a1:'14',a2:'14',a3:'10',a4:'12',a5:'18',bio4:'200',spells1:'Repreensão Infernal'}
 await ana(room,{action:'save',name:'Ana',role:'Bruxo',hp:200,ac:5,fields:bruxo})
 await gm(room,{action:'save',name:'Ogro',role:'Criatura',hp:300,ac:10,npc:true,fields:{edition:'2024',bio4:'300',a1:'10'}})
 let st=await gm(room)
 const id=n=>find(st,n).id
 await gm(room,{action:'move',id:id('Ana'),x:2,y:5});await gm(room,{action:'move',id:id('Ogro'),x:3,y:5})
 st=await gm(room,{action:'begin'})
 let done=false
 for(let i=0;i<40&&!done;i++){
 st=await gm(room,{action:'attack',id:id('Ogro'),target:id('Ana'),mode:'normal',bonus:10,count:1,sides:6,extra:0,factor:1,apply:true,turnKey:st.turnKey})
 const view=await ana(room)
 if(!view.pending){if(st.turn===id('Ana'))st=await gm(room,{action:'next',turnKey:st.turnKey});continue}
 assert.ok(view.pending.choices.includes('Repreensão Infernal'))
 const before=find(await gm(room),'Ogro').hp,hp=find(await gm(room),'Ana').hp
 st=await ana(room,{action:'resolveReaction',id:id('Ana'),event:view.pending.id,choice:'Repreensão Infernal'})
 st=await gm(room)
 assert.equal(find(st,'Ana').hp,hp-view.pending.damage,'o dano do ataque entra inteiro')
 assert.ok(find(st,'Ogro').hp<before,'o Ogro sofreu o fogo')
 assert.ok(st.log.some(r=>/^Repreensão Infernal · .*Ogro (passou|falhou) \(CD 15\) e sofreu \d+ de dano/.test(r[1])))
 assert.ok(st.log.some(r=>/^Salvaguarda de Destreza · Repreensão Infernal/.test(r[1])))
 done=true
 }
 assert.ok(done,'algum ataque acertou')
 console.log('OK · Repreensão Infernal depois do dano, com salvaguarda de Destreza')
 }
}

server.listen(0,'127.0.0.1',async()=>{
 try{await run();console.log('Todos os testes de reações passaram.')}
 catch(e){console.error(e);process.exitCode=1}
 finally{server.close();process.chdir(__dirname);fs.rmSync(dir,{recursive:true,force:true})}
})
