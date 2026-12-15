'use strict'
// Mapas maiores: largura e altura próprias, renumeração das casas ao mudar o tamanho e cenas com tamanhos diferentes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const geo=require('./geometry.js')
const handler=require('./server.cjs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'tamanho-'))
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
const find=(st,n)=>st.party.find(t=>t.name===n)

function geometry(){
 // Padrão: igual ao de antes.
 assert.equal(geo.cols({}),18);assert.equal(geo.rows(undefined),12);assert.equal(geo.size({}),216)
 assert.deepEqual(geo.point(0,0,{}),[.5/18,.5/12])
 assert.equal(geo.ratio({}),1.5);assert.equal(geo.ratio({grid:'Hexagonal'}),1.5)
 const big={cols:40,rows:30}
 assert.equal(geo.size(big),1200);assert.equal(geo.cell({x:39,y:29},big),1199);assert.deepEqual(geo.at(1199,big),{x:39,y:29})
 assert.deepEqual(geo.locate(.999,.999,big),{x:39,y:29})
 const hex={...big,grid:'Hexagonal'}
 for(const p of [{x:0,y:0},{x:39,y:29},{x:20,y:15},{x:7,y:22}]){const [u,v]=geo.point(p.x,p.y,hex);assert.deepEqual(geo.locate(u,v,hex),p,'hexágono ida e volta')}
 // Área e sombra cobrem o mapa inteiro.
 assert.ok(geo.area({x:38,y:28},1,big).includes(geo.cell({x:39,y:29},big)))
 assert.equal(geo.shade({party:[],ext:{...big,dark:true}}).size,1200)
 console.log('OK · geometria com largura e altura próprias')
}

async function run(){
 geometry()
 const [gm,ana]=await Promise.all(['mestra','ana'].map(client))
 const room='/s/'+(await gm('/rooms',{title:'Grande',edition:'2024',public:true})).id
 await ana(room,{action:'save',name:'Ana',role:'Guerreiro',hp:30,ac:15,fields:{edition:'2024',bio4:'30'}})
 let st=await gm(room);const id=n=>find(st,n).id
 assert.equal(st.ext.cols,undefined,'mesa nova continua 18 × 12')
 st=await ana(room,{action:'move',id:id('Ana'),x:25,y:2})
 assert.equal(find(st,'Ana').x,17,'no mapa padrão, a coluna para na 17')

 // Coisas guardadas por casa antes de aumentar.
 await gm(room,{action:'move',id:id('Ana'),x:17,y:11})
 await gm(room,{action:'block',cell:5+18*3,type:'wall'})
 await gm(room,{action:'lendasTerrain',cell:17+18*11-1,kind:'dificil'})
 await gm(room,{action:'lendasLight',cell:2+18*10,r:3})
 await gm(room,{action:'lendasPin',x:16,y:1,text:'Aqui'})
 await gm(room,{action:'fog',cell:1+18*1})
 await assert.rejects(ana(room,{action:'lendasMapSize',cols:30,rows:20}),/400/,'só o mestre muda o tamanho')
 await assert.rejects(gm(room,{action:'lendasMapSize',cols:41,rows:20}),/400/,'máximo 40 × 30')
 await assert.rejects(gm(room,{action:'lendasMapSize',cols:30,rows:5}),/400/,'mínimo 8 × 6')

 st=await gm(room,{action:'lendasMapSize',cols:30,rows:20})
 const e=st.ext
 assert.equal(e.cols,30);assert.equal(e.rows,20)
 assert.deepEqual([find(st,'Ana').x,find(st,'Ana').y],[17,11],'a peça fica no mesmo lugar')
 assert.ok(e.blocks.some(b=>b.cell===5+30*3&&b.type==='wall'),'parede renumerada')
 assert.equal(e.features.terrain[0].cell,16+30*11,'terreno renumerado')
 assert.deepEqual([e.lights[0].x,e.lights[0].y],[2,10])
 assert.deepEqual(st.fog,[1+30*1],'névoa renumerada')
 assert.match(st.log.at(-1)[1],/30 × 20 casas/)

 // Agora dá para ir além da coluna 17.
 st=await gm(room,{action:'move',id:id('Ana'),x:29,y:19})
 assert.deepEqual([find(st,'Ana').x,find(st,'Ana').y],[29,19])
 st=await gm(room,{action:'block',cell:28+30*19,type:'wall'})
 await assert.rejects(gm(room,{action:'block',cell:600,type:'wall'}),/400/,'casa além do fim do mapa')

 // Diminuir: a peça de fora impede; o que sobra fora é apagado.
 await assert.rejects(gm(room,{action:'lendasMapSize',cols:20,rows:14}),/Ana/,'peça fora do novo tamanho')
 await gm(room,{action:'move',id:id('Ana'),x:3,y:3})
 st=await gm(room,{action:'lendasMapSize',cols:20,rows:14})
 assert.ok(!st.ext.blocks.some(b=>b.cell===28+30*19),'parede de fora removida')
 assert.ok(st.ext.blocks.some(b=>b.cell===5+20*3),'parede de dentro renumerada de novo')
 assert.match(st.log.at(-1)[1],/ficou de fora e foi removido/)

 // Névoa cobrindo tudo continua cobrindo tudo ao crescer.
 await gm(room,{action:'fog',mode:'all'})
 st=await gm(room,{action:'lendasMapSize',cols:24,rows:16})
 assert.equal(st.fog.length,24*16)
 await gm(room,{action:'fog',mode:'clear'})

 // Cenas guardam o próprio tamanho; cenas antigas (sem tamanho) voltam a 18 × 12.
 st=await gm(room,{action:'scene',title:'Salão'})
 const salao=st.ext.scenes.at(-1).id
 await gm(room,{action:'lendasMapSize',cols:18,rows:12})
 st=await gm(room)
 assert.equal(st.ext.cols,null,'voltar ao padrão não grava tamanho')
 st=await gm(room,{action:'scene',entry:salao})
 assert.equal(st.ext.cols,24);assert.equal(st.ext.rows,16)

 // Peça nova entra dentro do mapa mesmo num mapa pequeno.
 await gm(room,{action:'move',id:id('Ana'),x:0,y:0})
 await gm(room,{action:'lendasMapSize',cols:8,rows:6})
 st=await gm(room,{action:'save',name:'Lobo',role:'Fera',hp:5,ac:12,npc:true,fields:{edition:'2024',bio4:'5'}})
 const lobo=find(st,'Lobo');assert.ok(lobo.x<8&&lobo.y<6,'peça nova dentro do mapa 8 × 6')
 await assert.rejects(gm(room,{action:'dungeon',seed:'x'}),/pelo menos 18 × 12/)

 // Masmorra num mapa grande usa o espaço todo e fica dentro dele.
 await gm(room,{action:'lendasMapSize',cols:40,rows:30})
 st=await gm(room,{action:'dungeon',seed:'grande'})
 assert.ok(st.ext.blocks.every(b=>b.cell<1200))
 assert.ok(st.party.every(t=>t.x<40&&t.y<30&&!st.ext.blocks.some(b=>b.cell===t.x+40*t.y)),'peças no chão das salas')
 assert.ok(st.ext.marks.some(m=>m.x>=18||m.y>=12),'salas espalhadas pelo mapa grande')
 console.log('OK · mudar o tamanho renumera tudo, cenas guardam o tamanho, masmorra grande')
}
server.listen(0,'127.0.0.1',async()=>{
 try{await run();console.log('Todos os testes de tamanho passaram.')}
 catch(e){console.error(e);process.exitCode=1}
 finally{server.close();process.chdir(__dirname);fs.rmSync(dir,{recursive:true,force:true})}
})
