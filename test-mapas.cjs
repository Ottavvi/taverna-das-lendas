'use strict'
// Bloco 5 · Mapas e masmorras: portais, elevação, terreno e armadilhas, baús, escuridão e anotações.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const handler=require('./server.cjs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'mapas-'))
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
 const [gm,ana]=await Promise.all(['mestra','ana'].map(client))
 const room='/s/'+(await gm('/rooms',{title:'Masmorra',edition:'2024',public:true})).id
 await ana(room,{action:'save',name:'Ana',role:'Guerreiro',hp:30,ac:15,fields:{edition:'2024',bio4:'30',a1:'10'}})
 await gm(room,{action:'save',name:'Morcego',role:'Fera',hp:5,ac:12,npc:true,fields:{edition:'2024',bio4:'5'}})
 let st=await gm(room);const id=n=>find(st,n).id
 await gm(room,{action:'move',id:id('Ana'),x:2,y:2});await gm(room,{action:'move',id:id('Morcego'),x:2,y:4})

 // Elevação no alcance
 st=await gm(room,{action:'lendasElevation',id:id('Morcego'),elev:9})
 assert.equal(find(await ana(room),'Morcego').elev,9,'jogador vê a altura')
 await assert.rejects(ana(room,{action:'attack',id:id('Ana'),target:id('Morcego'),melee:true,rangeCells:'1',mode:'normal',bonus:3,count:1,sides:8,extra:0,factor:1}),/fora do alcance/,'9 m acima: corpo a corpo não alcança')
 await ana(room,{action:'attack',id:id('Ana'),target:id('Morcego'),rangeCells:'16',mode:'normal',bonus:3,count:1,sides:8,extra:0,factor:1})
 await assert.rejects(ana(room,{action:'lendasElevation',id:id('Morcego'),elev:0}),/400/)
 console.log('OK · elevação entra no alcance')

 // Terreno e armadilha escondida
 await gm(room,{action:'lendasTerrain',cells:[3*1+18*2],kind:'dificil'})
 await gm(room,{action:'lendasTerrain',cell:4+18*2,kind:'armadilha',formula:'2d6',type:'Perfurante',save:1,dc:13})
 st=await ana(room)
 assert.deepEqual(st.ext.features.terrain.map(t=>t.kind),['dificil'],'armadilha escondida não aparece para o jogador')
 st=await ana(room,{action:'move',id:id('Ana'),x:3,y:2})
 assert.match(st.log.at(-1)[1],/Terreno difícil · cada 1,5 m custa 3 m/)
 st=await ana(room,{action:'move',id:id('Ana'),x:4,y:2})
 assert.ok(st.log.some(r=>r[1]==='Ativou uma armadilha!'))
 assert.ok(st.log.some(r=>/^Salvaguarda · Armadilha/.test(r[1])))
 assert.ok(find(st,'Ana').hp<30||st.log.some(r=>/Armadilha · sucesso/.test(r[1])))
 assert.ok((await ana(room)).ext.features.terrain.some(t=>t.kind==='armadilha'),'depois de ativada, a armadilha aparece')
 console.log('OK · terreno difícil e armadilha escondida com salvaguarda e dano')

 // Baú trancado
 await gm(room,{action:'lendasChest',cell:6+18*2,label:'Baú do ogro',contents:'Uma adaga de prata',gold:40,locked:true,dc:15})
 st=await ana(room)
 const chest=st.ext.features.chests[0]
 assert.equal(chest.contents,undefined,'conteúdo escondido até abrir')
 await assert.rejects(ana(room,{action:'lendasChestOpen',id:id('Ana'),chest:chest.id}),/Chegue ao lado/)
 await ana(room,{action:'move',id:id('Ana'),x:5,y:2})
 await assert.rejects(ana(room,{action:'lendasChestOpen',id:id('Ana'),chest:chest.id}),/trancado \(CD 15\)/)
 await gm(room,{action:'lendasChestUnlock',chest:chest.id})
 st=await ana(room,{action:'lendasChestOpen',id:id('Ana'),chest:chest.id})
 assert.match(st.log.at(-1)[1],/Abre Baú do ogro · Uma adaga de prata · 40 PO/)
 assert.equal(st.ext.funds[id('Ana')],40)
 assert.equal(st.ext.features.chests[0].contents,'Uma adaga de prata')
 await assert.rejects(ana(room,{action:'lendasChestOpen',id:id('Ana'),chest:chest.id}),/já foi aberto/)
 console.log('OK · baú trancado, destrancado pelo mestre e aberto ao lado')

 // Escuridão, luzes e visão no escuro
 await gm(room,{action:'sight',radius:12})
 await gm(room,{action:'move',id:id('Morcego'),x:12,y:2})
 assert.ok(find(await ana(room),'Morcego'),'com luz, vê o morcego a 7 casas')
 await gm(room,{action:'lendasLight',dark:true})
 st=await ana(room)
 assert.ok(!find(st,'Morcego'),'no escuro, sem luz, não vê')
 assert.equal(st.fog.length,216,'tudo escuro')
 await ana(room,{action:'lendasSenses',id:id('Ana'),light:4,dv:0})
 st=await ana(room)
 assert.ok(st.fog.length<216&&!st.fog.includes(5+18*2),'a tocha ilumina em volta')
 assert.ok(!find(st,'Morcego'))
 await gm(room,{action:'lendasLight',cell:12+18*2,r:2})
 assert.ok(find(await ana(room),'Morcego'),'a luz no mapa revela o morcego')
 await gm(room,{action:'lendasLight',cell:12+18*2})
 await ana(room,{action:'lendasSenses',id:id('Ana'),light:0,dv:18})
 st=await ana(room)
 assert.ok(find(st,'Morcego'),'visão no escuro de 18 m (12 casas) alcança o morcego a 7 casas')
 await ana(room,{action:'lendasSenses',id:id('Ana'),light:0,dv:6})
 assert.ok(!find(await ana(room),'Morcego'),'com 6 m de visão no escuro, não')
 // Sombra: só o mestre recebe, e a luz do mapa clareia em volta
 await gm(room,{action:'lendasLight',cell:3+18*8,r:3})
 st=await gm(room)
 assert.ok(st.shade.length<216&&!st.shade.includes(3+18*8),'a luz do mapa tira a sombra em volta')
 assert.ok(st.shade.includes(17),'longe da luz continua na sombra')
 assert.equal((await ana(room)).shade,undefined,'jogador não recebe a sombra')
 await gm(room,{action:'lendasLight',cell:3+18*8})
 console.log('OK · escuridão, tocha, luz no mapa e visão no escuro e sombra do mestre')

 // Anotações
 await ana(room,{action:'lendasPin',x:1,y:1,text:'Marcas de garra'})
 await assert.rejects(ana(room,{action:'lendasPin',x:1,y:1,text:'x',secret:true}),/Só o mestre/)
 await gm(room,{action:'lendasPin',x:2,y:1,text:'Emboscada aqui',secret:true})
 assert.deepEqual((await ana(room)).ext.features.pins.map(p=>p.text),['Marcas de garra'])
 console.log('OK · anotações públicas e secretas')

 // Portal entre andares
 await gm(room,{action:'lendasLight',dark:false})
 await gm(room,{action:'scene',title:'Andar de cima'})
 await gm(room,{action:'map',map:1})
 await gm(room,{action:'scene',title:'Porão'})
 st=await gm(room)
 const [up,down]=st.ext.scenes
 await gm(room,{action:'scene',entry:up.id})
 st=await gm(room)
 assert.equal(st.ext.features.chests.length,1,'o andar de cima tem o baú')
 await gm(room,{action:'lendasPortal',cell:5+18*3,scene:down.id,label:'Escada para o porão',to:9+18*9})
 st=await ana(room,{action:'move',id:id('Ana'),x:5,y:3})
 assert.ok(!st.log.some(r=>/Chegou ao portal/.test(r[1])),'aviso do portal só para o mestre')
 assert.ok((await gm(room)).log.some(r=>/Chegou ao portal Escada para o porão/.test(r[1])))
 st=await gm(room,{action:'lendasPortalGo',portal:(await gm(room)).ext.features.portals[0].id})
 assert.deepEqual([find(st,'Ana').x,find(st,'Ana').y],[9,9],'Ana chega na escada do porão')
 assert.equal(st.ext.features?.chests?.length||0,0,'o porão tem os próprios objetos')
 assert.match(st.log.at(-1)[1],/Ana atravessa Escada para o porão/)
 console.log('OK · portal entre andares guardados como cenas')
}
server.listen(0,'127.0.0.1',async()=>{
 try{await run();console.log('Todos os testes de mapas passaram.')}
 catch(e){console.error(e);process.exitCode=1}
 finally{server.close();process.chdir(__dirname);fs.rmSync(dir,{recursive:true,force:true})}
})
