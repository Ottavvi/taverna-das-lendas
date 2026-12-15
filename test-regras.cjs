'use strict'
// Regras dos livros: origens da 5.5e na criação, exaustão nas rolagens, Inspiração Heroica e Metamagia.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const Origens=require('./origens.js')
const handler=require('./server.cjs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'regras-'))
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
async function run(){
 // Origens: antecedente, espécie e equipamento.
 const f={a0:15,a1:14,a2:13,a3:12,a4:10,a5:8}
 const notes=Origens.apply(f,{background:'Acólito',species:'Anão',job:'Clérigo',bonus:[0,0,0,0,2,1],bgKit:'B',classKit:'A'})
 assert.equal(f.a4,12);assert.equal(f.a5,9);assert.equal(f.ruleFeats,'Iniciado em Magia')
 assert.equal(f.p41,'1');assert.equal(f.p34,'1');assert.equal(f.coinPO,57)
 assert.ok(notes.some(n=>/Anão/.test(n)))
 assert.throws(()=>Origens.apply({a0:10,a1:10,a2:10,a3:10,a4:10,a5:10},{background:'Soldado',bonus:[0,0,0,2,1,0]}),/Distribua/)
 const capped={a0:19,a1:10,a2:10,a3:10,a4:10,a5:10};Origens.apply(capped,{background:'Soldado',bonus:[2,1,0,0,0,0]})
 assert.equal(capped.a0,20,'nenhum atributo passa de 20')
 assert.equal(Origens.metamagicKnown('2024',17),6);assert.equal(Origens.metamagicKnown('5e',10),3)

 const [gm,ana]=await Promise.all(['mestra','ana'].map(client))
 const room='/s/'+(await gm('/rooms',{title:'Regras',edition:'2024',public:true})).id
 await ana(room,{action:'save',name:'Ana',role:'Feiticeiro',hp:30,ac:12,fields:{edition:'2024',auto:'on',level:'5',baseJob:'Feiticeiro',a0:'8',a1:'14',a2:'14',a3:'10',a4:'12',a5:'17',bio4:'30',gear:'[]'}})
 let st=await ana(room);const id=st.party.find(t=>t.name==='Ana').id

 // Exaustão: só o dono ou o mestre mudam; na 5.5e tira 2 por nível do d20.
 st=await ana(room,{action:'lendasExaustao',target:id,delta:2})
 assert.equal(st.party.find(t=>t.id===id).exhaustion,2)
 st=await ana(room,{action:'roll',id,d:20,mod:3,label:'Percepção'})
 const roll=st.log.at(-1)
 assert.match(roll[5].formula,/1d20\+?-?1$|1d20-1$/,'3 de bônus menos 4 da exaustão')
 assert.match(roll[5].breakdown,/Exaustão −4/)
 st=await ana(room,{action:'roll',id,formula:'1d20+5',label:'Ataque'})
 assert.equal(st.log.at(-1)[5].formula,'1d20+5-4')
 st=await ana(room,{action:'roll',id,formula:'2d6+3',label:'Dano'})
 assert.equal(st.log.at(-1)[5].formula,'2d6+3','dano não sofre exaustão')
 await assert.rejects(ana(room,{action:'lendasExaustao',target:id,level:7}),/0 a 6/)
 st=await gm(room,{action:'lendasExaustao',target:id,delta:-1,rest:true})
 assert.match(st.log.at(-1)[1],/Descanso longo · Exaustão desce para 1/)

 // Inspiração Heroica: precisa ter a inspiração e um d20 recente.
 await assert.rejects(ana(room,{action:'lendasRelancar',id}),/não tem Inspiração Heroica/)
 await gm(room,{action:'lendasInspire',target:id})
 st=await ana(room,{action:'roll',id,d:20,mod:0,label:'Furtividade',dc:12})
 const first=st.log.at(-1)
 st=await ana(room,{action:'lendasRelancar',id})
 const again=st.log.at(-1)
 assert.match(again[1],/Furtividade · de novo/)
 assert.match(again[5].breakdown,new RegExp('antes '+first[2]))
 assert.ok(['Sucesso','Falha'].includes(again[5].outcome))
 assert.ok(!st.party.find(t=>t.id===id).inspired,'a inspiração foi gasta')

 // Metamagia: Feiticeiro 5 tem 5 pontos.
 st=await ana(room,{action:'lendasMetamagia',id,option:'Magia Acelerada',spell:'Bola de Fogo'})
 assert.match(st.log.at(-1)[1],/Magia Acelerada em Bola de Fogo · 2 pontos de feitiçaria · restam 3/)
 st=await ana(room,{action:'lendasMetamagia',id,option:'Magia Sutil'})
 st=await ana(room,{action:'lendasMetamagia',id,option:'Magia Agravada'})
 assert.match(st.log.at(-1)[1],/restam 0/)
 await assert.rejects(ana(room,{action:'lendasMetamagia',id,option:'Magia Distante'}),/insuficientes/)
 await assert.rejects(ana(room,{action:'lendasMetamagia',id,option:'Magia Inventada'}),/Escolha uma opção/)
 assert.equal(JSON.parse(st.party.find(t=>t.id===id).fields.poolSpent).sorcery,5)
 console.log('regras: origens, exaustão, inspiração heroica e metamagia ok')
}
server.listen(0,'127.0.0.1',()=>run().then(()=>{server.close();process.exit(0)},e=>{console.error(e);server.close();process.exit(1)}))
