'use strict'
const assert=require('node:assert/strict'),E=require('./carga.js')
// 3.5: tabela do SRD e multiplicadores de tamanho
assert.equal(E.heavy35(10),100);assert.equal(E.heavy35(18),300);assert.equal(E.heavy35(29),1400)
assert.equal(E.heavy35(30),1600);assert.equal(E.heavy35(40),6400)
let r=E.calc({edition:'3.5',str:14,weight:50,speed:'9 m'})
assert.deepEqual([r.light,r.medium,r.heavy],[58,116,175]);assert.equal(r.status,'Carga leve')
r=E.calc({edition:'3.5',str:14,weight:100,speed:'9 m'})
assert.equal(r.status,'Carga média');assert.equal(r.maxDex,3);assert.equal(r.check,-3);assert.equal(Math.round(r.speed*10)/10,6);assert.equal(r.run,4)
r=E.calc({edition:'3.5',str:14,weight:150,speed:'6 m'})
assert.equal(r.status,'Carga pesada');assert.equal(r.maxDex,1);assert.equal(Math.round(r.speed*10)/10,4.5)
assert.equal(E.calc({edition:'3.5',str:14,weight:300}).status,'Acima da carga pesada')
assert.equal(E.calc({edition:'3.5',str:14,weight:800}).status,'Só arrastando')
assert.equal(E.calc({edition:'3.5',str:14,weight:900}).status,'Pesado demais')
assert.equal(E.calc({edition:'3.5',str:10,species:'Halfling',weight:0}).heavy,75,'Pequeno carrega 3/4')
assert.equal(E.calc({edition:'3.5',str:18,size:'Grande',quadruped:true,weight:0}).heavy,900,'cavalo pesado: quadrúpede Grande ×3')
// 5e e 5.5e
r=E.calc({edition:'2024',str:16,weight:100});assert.equal(r.capacity,240);assert.equal(r.push,480);assert.equal(r.status,'Dentro da capacidade')
assert.equal(E.calc({edition:'2024',str:16,weight:300}).status,'Acima da capacidade')
assert.equal(E.calc({edition:'2024',str:16,weight:500}).status,'Pesado demais')
assert.equal(E.calc({edition:'5e',str:16,size:'Grande',weight:0}).capacity,480)
assert.equal(E.calc({edition:'5e',str:16,size:'Miúdo',weight:0}).capacity,120)
assert.equal(E.calc({edition:'5e',str:10,species:'Gnomo',weight:0}).capacity,150,'Pequeno carrega igual ao Médio na 5e')
r=E.calc({edition:'5e',str:10,variant:true,weight:60,speed:'9 m'});assert.equal(r.status,'Sobrecarregado');assert.equal(r.speed,6)
r=E.calc({edition:'5e',str:10,variant:true,weight:120,speed:'9 m'});assert.equal(r.status,'Muito sobrecarregado');assert.equal(r.speed,3)
assert.equal(E.calc({edition:'5e',str:10,variant:true,weight:40}).status,'Dentro da carga')
assert.equal(E.calc({edition:'2024',str:10,variant:true,weight:60}).status,'Dentro da capacidade','a regra variante é só da 5e de 2014')
assert.equal(E.speedMetres('30 ft'),9);assert.equal(E.speedMetres('7,5 m'),7.5);assert.equal(E.speedMetres(''),9)
console.log('OK · carga e tamanho nas três edições')

// Recipientes: capacidade do SRD, peso do conteúdo somado, Bolsa Devoradora com peso fixo e ciclos ignorados
assert.deepEqual(E.containerFor('Mochila'),{cap:30,fixed:false})
assert.deepEqual(E.containerFor('Backpack'),{cap:30,fixed:false})
assert.deepEqual(E.containerFor('Bolsa Devoradora'),{cap:500,fixed:true})
assert.deepEqual(E.containerFor('Bolsa de componentes'),{cap:6,fixed:false})
assert.deepEqual(E.containerFor('Baú'),{cap:300,fixed:false})
assert.equal(E.containerFor('Espada longa'),null)
const bag=[
 {id:'m',name:'Mochila',qty:1,weight:5,ac:0,cap:30},
 {id:'b',name:'Bolsa',qty:1,weight:1,ac:0,cap:6,in:'m'},
 {id:'r',name:'Ração',qty:5,weight:2,ac:0,in:'m'},
 {id:'o',name:'Moedas',qty:50,weight:.02,ac:0,in:'b'},
 {id:'d',name:'Bolsa Devoradora',qty:1,weight:15,ac:0,cap:500,fixed:true},
 {id:'p',name:'Pedras',qty:10,weight:20,ac:0,in:'d'},
 {id:'e',name:'Espada longa',qty:1,weight:3,ac:0}
]
let p=E.pack(bag)
assert.equal(Math.round(p.total*100)/100,5+1+1+10+15+3,'mochila com bolsa e ração, Bolsa Devoradora só 15 lb, espada')
assert.deepEqual(p.rows.map(r=>r.item.id+r.depth),['m0','b1','o2','r1','d0','p1','e0'])
assert.equal(p.rows.find(r=>r.item.id==='m').inner,12)
assert.equal(p.rows.find(r=>r.item.id==='d').over,false,'200 lb cabem nas 500 da bolsa')
p=E.pack([...bag.slice(0,6),{id:'x',name:'Bigorna',qty:1,weight:40,ac:0,in:'m'}])
assert.equal(p.rows.find(r=>r.item.id==='m').over,true,'52 lb não cabem nas 30 da mochila')
// Não guarda um recipiente dentro dele mesmo nem dentro do que está dentro dele
assert.equal(E.canMove(bag,'m','b'),false);assert.equal(E.canMove(bag,'m','m'),false)
assert.equal(E.canMove(bag,'e','b'),true);assert.equal(E.canMove(bag,'e','r'),false,'ração não é recipiente')
assert.equal(E.canMove(bag,'b',''),true)
// Ciclo vindo de uma ficha editada à mão: os itens ficam soltos e nada some do peso
p=E.pack([{id:'a',name:'Saco',qty:1,weight:1,ac:0,cap:30,in:'c'},{id:'c',name:'Saco',qty:1,weight:1,ac:0,cap:30,in:'a'}])
assert.equal(p.total,2);assert.equal(p.rows.length,2)
// Fichas antigas, sem id nem recipiente: tudo solto como antes
p=E.pack([{name:'Corda',qty:1,weight:10,ac:0},{name:'Tocha',qty:3,weight:1,ac:0}])
assert.equal(p.total,13);assert.ok(p.rows.every(r=>r.depth===0))
console.log('OK · recipientes dentro de recipientes, capacidade e Bolsa Devoradora')
