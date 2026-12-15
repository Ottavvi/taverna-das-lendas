'use strict'
// Bloco 7 · O que a IA local recebe de contexto para cada pessoa: memória da campanha,
// do PdM e da aventura solo, sem segredos do mestre. Não precisa do modelo rodando.
const assert=require('node:assert/strict')
const vault=require('./archive.cjs')
const s={gm:'mestra',members:['ana','bruno'],party:[{id:'npc1',name:'Taverneiro Olaf',npc:true,owner:'mestra'},{id:'pc1',name:'Ana',owner:'ana'}],
 journal:[
 {id:'j1',type:'Lugar',title:'Porto Real',text:'Cidade portuária com mercado de peixes',private:false},
 {id:'j2',type:'Segredo',title:'Culto no porto',text:'O culto do mercado de peixes adora o kraken',private:true,recipient:''},
 {id:'j3',type:'Diário',title:'Visão da Ana',text:'Ana sonhou com o mercado de peixes em chamas',private:true,recipient:'ana'}],
 ext:{pages:[{title:'Mapa do porto',text:'mercado de peixes no cais',secret:false},{title:'Plano do vilão',text:'incendiar o mercado de peixes',secret:true}]},
 memories:[]}
const remember=(user,gm,a)=>vault.rememberFact(s,user,gm,a)
remember('mestra',true,{scope:'campaign',text:'O grupo salvou o porto',shared:true})
remember('mestra',true,{scope:'campaign',text:'O prefeito é o líder do culto'})
remember('mestra',true,{scope:'npc',actor:'npc1',text:'Olaf deve dinheiro ao culto'})
remember('ana',false,{scope:'solo',text:'Na aventura solo, Ana achou uma chave'})
remember('bruno',false,{scope:'solo',text:'Bruno fugiu da prisão'})
assert.throws(()=>remember('ana',false,{scope:'campaign',text:'Eu sou a rainha'}),'jogador não grava fato da campanha')
assert.throws(()=>remember('ana',false,{scope:'npc',actor:'npc1',text:'x'}),'jogador não grava memória de PdM')
const ask=(user,gm,scope,extra={})=>vault.context(s,user,gm,{scope,input:'O que acontece no mercado de peixes?',...extra})

let c=ask('ana',false,'campaign')
assert.ok(c.input.includes('O grupo salvou o porto'))
for(const secret of ['líder do culto','adora o kraken','incendiar','Olaf deve'])assert.ok(!c.input.includes(secret),'jogadora não recebe: '+secret)
assert.ok(c.input.includes('sonhou'),'o diário enviado à Ana entra no contexto dela')
assert.ok(!ask('bruno',false,'campaign').input.includes('sonhou'),'e não no do Bruno')
c=ask('mestra',true,'campaign')
assert.ok(c.input.includes('líder do culto'));assert.ok(c.sources.length<=2,'no máximo dois documentos citados')
console.log('OK · contexto da campanha respeita segredos, diários e páginas ocultas')

assert.throws(()=>ask('ana',false,'npc',{actor:'npc1'}),/mestre/)
c=ask('mestra',true,'npc',{actor:'npc1'})
assert.match(c.input,/Interprete Taverneiro Olaf usando apenas o conhecimento deste NPC/)
assert.ok(c.input.includes('Olaf deve dinheiro'));assert.ok(!c.input.includes('salvou o porto'),'PdM só sabe o que é dele')
console.log('OK · memória de PdM só com o mestre e só o que o PdM sabe')

assert.ok(ask('ana',false,'solo').input.includes('achou uma chave'))
assert.ok(!ask('ana',false,'solo').input.includes('Bruno fugiu'),'aventura solo de cada um é separada')
assert.equal(ask('ana',false,'none').count,0,'sem memória quando a caixa não está marcada')
// Revisão humana: nada da resposta da IA vira memória sozinho; só o fato que a pessoa grava.
assert.equal(s.memories.length,5)
assert.throws(()=>remember('ana',false,{scope:'solo',text:'Na aventura solo, Ana achou uma chave'}),/já foi registrado/)
console.log('OK · aventura solo separada por pessoa e memória só com fato revisado')
const r=vault.context(s,'ana',false,{scope:'campaign',input:'Como funciona a Bola de Fogo contra um Ogro?'})
assert.ok(r.sources.includes('SRD 5.1 (D&D 2014) · Magias · Bola de Fogo'),'cita a magia com edição e documento')
assert.ok(r.sources.includes('SRD 5.1 (D&D 2014) · Bestiário · Ogro'))
assert.match(r.input,/Ogro: ND 2, CA 11, 59 PV/)
console.log('OK · compêndio citado com edição e documento junto das notas da campanha')
console.log('Todos os testes de contexto da IA passaram.')
