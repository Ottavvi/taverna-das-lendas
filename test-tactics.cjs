'use strict'
const assert=require('node:assert/strict'),T=require('./tactics.cjs')
const tok=(name,x,y,npc=false,hp=10)=>({name,x,y,npc,hp,id:name})
// Meia cobertura: uma criatura entre o arqueiro e o alvo
let s={edition:'5e',party:[tok('Arqueira',2,5),tok('Guerreiro',5,5),tok('Orc',8,5,true)],ext:{}}
let r=T.evaluate(s,s.party[0],s.party[2],false)
assert.equal(r.ac,2);assert.match(r.lines[0],/Meia cobertura por Guerreiro/)
s.party[1].hp=0
assert.equal(T.evaluate(s,s.party[0],s.party[2],false).ac,0,'criatura caída não dá cobertura')
s.party[1].hp=10;s.party[1].y=7
assert.equal(T.evaluate(s,s.party[0],s.party[2],false).ac,0,'fora da linha')
// 3.5: cobertura leve +4 só contra ataque à distância
s={edition:'3.5',party:[tok('A',2,5),tok('B',5,5),tok('Orc',8,5,true)],ext:{}}
assert.equal(T.evaluate(s,s.party[0],s.party[2],false).ac,4)
// Flanqueamento: 3.5 sempre, 5e só com a regra opcional
s={edition:'3.5',party:[tok('A',4,5),tok('B',6,5),tok('Orc',5,5,true)],ext:{}}
r=T.evaluate(s,s.party[0],s.party[2],true);assert.equal(r.hit,2);assert.match(r.lines[0],/Flanqueando com B/)
s.party[1].x=5;s.party[1].y=6
assert.equal(T.evaluate(s,s.party[0],s.party[2],true).hit,0,'ao lado não é flanquear')
s.party[1].x=6;s.party[1].y=6
assert.equal(T.evaluate(s,s.party[0],s.party[2],true).hit,2,'na diagonal oposta também flanqueia')
assert.equal(T.evaluate(s,s.party[0],s.party[2],true,t=>t.name==='B').hit,0,'aliado incapacitado não flanqueia')
s.edition='5e'
assert.equal(T.evaluate(s,s.party[0],s.party[2],true).advantage,false)
s.lendas={tactics:{flanking:true,cover:true,opportunity:true}}
assert.equal(T.evaluate(s,s.party[0],s.party[2],true).advantage,true)
s.lendas.tactics.cover=false
assert.equal(T.evaluate({...s,party:[tok('A',2,5),tok('B',5,5),tok('Orc',8,5,true)]},tok('A',2,5),tok('Orc',8,5,true),false).ac,0)
// Ataque de oportunidade ao sair do alcance
s={edition:'5e',round:1,party:[tok('Ana',5,5),tok('Orc',6,5,true),tok('Lobo',4,4,true)],ext:{}}
let p=T.provoked(s,s.party[0],{x:5,y:5},{x:3,y:5})
assert.deepEqual(p.map(t=>t.name),['Orc'],'o lobo continua adjacente, só o orc')
assert.deepEqual(T.provoked(s,s.party[0],{x:5,y:5},{x:5,y:4}).map(t=>t.name),[],'continua perto dos dois')
s.party[1].reacted=true
assert.deepEqual(T.provoked(s,s.party[0],{x:5,y:5},{x:3,y:5}),[],'reação já usada')
s.round=0;s.party[1].reacted=false
assert.deepEqual(T.provoked(s,s.party[0],{x:5,y:5},{x:3,y:5}),[],'fora de combate não avisa')
// Cobertura por objetos do cenário: meia (+2) por móveis, três quartos (+5) por árvore e rocha; vale a melhor
const tile=(x,y,kind,layer='furniture')=>({cell:x+18*y,kind,layer})
s={edition:'5e',party:[tok('Arqueira',2,5),tok('Orc',8,5,true)],ext:{tiles:[tile(5,5,'table')]}}
r=T.evaluate(s,s.party[0],s.party[1],false)
assert.equal(r.ac,2);assert.match(r.lines[0],/^Meia cobertura por Mesa · CA \+2$/)
s.ext.tiles.push(tile(6,5,'tree','plants'))
r=T.evaluate(s,s.party[0],s.party[1],false)
assert.equal(r.ac,5,'árvore e mesa no caminho: só a árvore conta');assert.match(r.lines[0],/^Três quartos de cobertura por Árvore · CA \+5$/)
s.party.splice(1,0,tok('Guerreiro',4,5))
assert.equal(T.evaluate(s,s.party[0],s.party[2],false).ac,5,'criatura (+2) e árvore (+5) não somam')
s.ext.tiles=[tile(5,5,'table')]
r=T.evaluate(s,s.party[0],s.party[2],false)
assert.equal(r.ac,2);assert.match(r.lines[0],/Meia cobertura por Mesa, Guerreiro/)
// Objeto na casa de quem ataca ou do alvo não protege; tocha e piso não são cobertura
s={edition:'5e',party:[tok('Arqueira',2,5),tok('Orc',8,5,true)],ext:{tiles:[tile(2,5,'table'),tile(8,5,'bed'),tile(5,5,'torch','objects'),tile(4,5,'stone','floor')]}}
assert.equal(T.evaluate(s,s.party[0],s.party[1],false).ac,0)
// Fora da linha não conta; corpo a corpo adjacente não tem cobertura
s.ext.tiles=[tile(5,7,'tree','plants')]
assert.equal(T.evaluate(s,s.party[0],s.party[1],false).ac,0)
s={edition:'5e',party:[tok('A',4,5),tok('Orc',5,5,true)],ext:{tiles:[tile(5,5,'tree','plants')]}}
assert.equal(T.evaluate(s,s.party[0],s.party[1],true).ac,0)
// 3.5: cobertura +4, seja móvel, árvore ou criatura
s={edition:'3.5',party:[tok('A',2,5),tok('Orc',8,5,true)],ext:{tiles:[tile(5,5,'rock','objects')]}}
r=T.evaluate(s,s.party[0],s.party[1],false);assert.equal(r.ac,4);assert.match(r.lines[0],/^Cobertura por Rocha · CA \+4$/)
// A regra de cobertura desligada vale também para objetos
s={edition:'5e',lendas:{tactics:{cover:false}},party:[tok('A',2,5),tok('Orc',8,5,true)],ext:{tiles:[tile(5,5,'tree','plants')]}}
assert.equal(T.evaluate(s,s.party[0],s.party[1],false).ac,0)
console.log('OK · cobertura, flanqueamento, ataques de oportunidade e cobertura por objetos do cenário')
