'use strict'
// Blocos 15 a 20: magias próprias, notas do escudo, câmera, efeitos, cenário destrutível,
// enciclopédia, personalidade de PdM, trocas, cofre e itens misteriosos.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const handler=require('./server.cjs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'oficina-'))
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
const gearOf=t=>JSON.parse(t.fields.gear||'[]')
async function run(){
 const [gm,ana,bia]=await Promise.all(['mestra','ana','bia'].map(client))
 const room='/s/'+(await gm('/rooms',{title:'Oficina',edition:'2024',public:true})).id
 const bag=JSON.stringify([{name:'Corda',qty:2,weight:5,ac:0},{name:'Anel opaco',qty:1,weight:0,ac:0},{name:'Escudo',qty:1,weight:3,ac:2,on:true}])
 await ana(room,{action:'save',name:'Ana',role:'Mago',hp:30,ac:12,fields:{auto:'on',edition:'2024',level:'5',baseJob:'Mago',a3:'16',a2:'14',bio4:'30',gear:bag,spells1:'Lança de Gelo'}})
 await bia(room,{action:'save',name:'Bia',role:'Guerreiro',hp:30,ac:16,fields:{edition:'2024',bio4:'30'}})
 await gm(room,{action:'save',name:'Olaf',role:'Taverneiro',hp:9,ac:10,npc:true,fields:{edition:'2024',bio4:'9',a1:'10'}})
 let st=await gm(room);const id=n=>find(st,n).id
 await gm(room,{action:'move',id:id('Ana'),x:2,y:2});await gm(room,{action:'move',id:id('Bia'),x:3,y:2});await gm(room,{action:'move',id:id('Olaf'),x:8,y:2})

 // ── 15 · Magia própria no grimório ──
 await assert.rejects(ana(room,{action:'lendasHomebrewSpell',name:'x',level:1}),/400/)
 st=await gm(room,{action:'lendasHomebrewSpell',name:'Lança de Gelo',level:2,rangeM:18,attack:'ranged',formula:'3d8',perSlot:'1d8',type:'Frio',classes:['Mago'],desc:'Uma lança de gelo.'})
 const spell=st.lendas.homebrew.spells[0]
 assert.deepEqual([spell.range,spell.damage[0].damage_at_slot_level[4]],['60 feet','5d8'])
 assert.equal((await ana(room)).lendas.homebrew.spells.length,1,'jogadores recebem as magias próprias')
 st=await ana(room,{action:'lendasCast',id:id('Ana'),spell:spell.index,slot:3,pool:'slots3',targets:[id('Olaf')]})
 const shot=st.log.findLast(r=>/^Lança de Gelo · Olaf/.test(r[1]))
 assert.match(shot[5].breakdown,/Ataque de magia \+6 \(Mago\)/)
 if(shot[5].damage)assert.match(shot[5].damage.formula,/^(4|8)d8$/,'3d8 + 1d8 no 3º círculo')
 assert.equal(st.lendas.fx.kind,'raio','efeito da magia no mapa')
 await assert.rejects(bia(room,{action:'lendasCast',id:id('Bia'),spell:spell.index,targets:[id('Olaf')]}),/não está no grimório/)
 st=await gm(room,{action:'lendasHomebrewSpell',name:'Onda Curativa',level:3,self:true,areaShape:'sphere',areaM:9,formula:'2d6+MOD',perSlot:'1d6',heal:true})
 assert.equal(st.lendas.homebrew.spells[1].heal_at_slot_level[5],'4d6+MOD')
 console.log('OK · magias próprias no grimório: alcance, ataque, dano por círculo e cura')

 // ── 16 · Notas do escudo ──
 await gm(room,{action:'lendasShieldNote',title:'Regra da casa',text:'Poção como ação bônus',pinned:true})
 assert.equal((await gm(room)).lendas.shieldNotes[0].title,'Regra da casa')
 assert.equal((await ana(room)).lendas.shieldNotes,undefined,'notas do escudo só com o mestre')
 console.log('OK · notas do escudo privadas')

 // ── 17 · Câmera, efeito de ataque e parede derrubada ──
 await gm(room,{action:'lendasCamera',x:9,y:4})
 assert.deepEqual([(await ana(room)).lendas.camera.x,(await ana(room)).lendas.camera.y],[9,4])
 await assert.rejects(ana(room,{action:'lendasCamera',x:1,y:1}),/400/)
 st=await bia(room,{action:'attack',id:id('Bia'),target:id('Olaf'),rangeCells:'20',mode:'normal',bonus:3,count:1,sides:8,extra:0,factor:1})
 assert.equal(st.lendas.fx.kind,'flecha')
 await gm(room,{action:'block',cell:5+18*2,type:'wall'})
 st=await gm(room,{action:'lendasBreak',cell:5+18*2})
 assert.ok(!(st.ext.blocks||[]).some(b=>b.cell===5+18*2))
 assert.ok(st.ext.features.terrain.some(t=>t.cell===5+18*2&&t.kind==='dificil'))
 assert.match(st.log.at(-1)[1],/A parede desaba/)
 console.log('OK · câmera do mestre, efeito do ataque e parede derrubada')

 // ── 18 · Enciclopédia ──
 await gm(room,{action:'page',kind:'Divindade',title:'Solara',text:'Deusa do sol',year:-500})
 let pages=(await gm(room)).ext.pages
 await gm(room,{action:'page',kind:'Religião',title:'Igreja da Aurora',text:'Culto de [[Solara]]',year:120,parents:[pages[0].id]})
 pages=(await ana(room)).ext.pages
 assert.deepEqual(pages.map(p=>[p.title,p.year]),[['Solara',-500],['Igreja da Aurora',120]])
 assert.deepEqual(pages[1].parents,[pages[0].id])
 console.log('OK · enciclopédia com ano e origem')

 // ── 19 · Personalidade do PdM no contexto da IA ──
 await gm(room,{action:'lendasNpcProfile',target:id('Olaf'),personality:'Ranzinza mas generoso',voice:'Fala arrastado',goals:'Pagar a dívida'})
 assert.equal((await ana(room)).lendas.npcs,undefined)
 const vault=require('./archive.cjs')
 const raw=JSON.parse(fs.readFileSync(fs.readdirSync('.').find(f=>/^[a-f0-9]{16}\.json$/.test(f)),'utf8'))
 const ctx=vault.context(raw,'mestra',true,{scope:'npc',actor:id('Olaf'),input:'Bom dia'})
 assert.match(ctx.input,/Personalidade: Ranzinza mas generoso\. Jeito de falar: Fala arrastado\. Quer: Pagar a dívida/)
 console.log('OK · personalidade do PdM entra na fala da IA')

 // ── 20 · Trocas, cofre e itens misteriosos ──
 await assert.rejects(ana(room,{action:'lendasGive',id:id('Ana'),to:id('Bia'),item:'Escudo',qty:1}),/Desequipe/)
 await assert.rejects(bia(room,{action:'lendasGive',id:id('Ana'),to:id('Bia'),item:'Corda',qty:1}),/400/)
 st=await ana(room,{action:'lendasGive',id:id('Ana'),to:id('Bia'),item:'Corda',qty:1})
 assert.equal(st.log.at(-1)[1],'Entrega Corda para Bia')
 st=await gm(room)
 assert.deepEqual(gearOf(find(st,'Bia')).map(i=>[i.name,i.qty]),[['Corda',1]])
 assert.equal(gearOf(find(st,'Ana')).find(i=>i.name==='Corda').qty,1)
 await ana(room,{action:'lendasVaultPut',id:id('Ana'),item:'Corda',qty:1})
 assert.ok(!gearOf(find(await gm(room),'Ana')).some(i=>i.name==='Corda'))
 st=await bia(room,{action:'lendasVaultTake',id:id('Bia'),item:'Corda',qty:1})
 assert.equal(gearOf(find(await gm(room),'Bia')).find(i=>i.name==='Corda').qty,2)
 assert.equal(st.lendas.vault.length,0)
 await gm(room,{action:'lendasItemSecret',target:id('Ana'),item:'Anel opaco',real:'Anel da Fraqueza',curse:'−2 em Força enquanto usar',quality:'Raro',uses:3})
 assert.equal((await ana(room)).lendas.itemSecrets,undefined,'segredo do item fica com o mestre')
 st=await gm(room,{action:'lendasIdentify',target:id('Ana'),item:'Anel opaco'})
 assert.equal(st.log.at(-1)[1],'Anel opaco identificado · é Anel da Fraqueza · Raro · 3 usos restantes · MALDIÇÃO: −2 em Força enquanto usar')
 assert.ok(gearOf(find(st,'Ana')).some(i=>i.name==='Anel da Fraqueza'))
 console.log('OK · trocas, cofre do grupo e itens identificados com maldição')
}
server.listen(0,'127.0.0.1',async()=>{
 try{await run();console.log('Todos os testes da oficina passaram.')}
 catch(e){console.error(e);process.exitCode=1}
 finally{server.close();process.chdir(__dirname);fs.rmSync(dir,{recursive:true,force:true})}
})
