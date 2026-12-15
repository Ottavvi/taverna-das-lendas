'use strict'
// Testes do grimório no combate e das criaturas lendárias.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const G=require('./grimorio.js'),R=require('./rolling.js'),L=require('./lendarios.cjs')
const spells=require('./acervo/Spells.json'),equipment=require('./acervo/Equipment.json'),monsters=require('./acervo/Monsters.json')
const sp=i=>spells.find(x=>x.index===i)

// ── Perfis das magias ──
{
 assert.equal(spells.filter(x=>!G.PT[x.index]).length,0,'todas as 319 magias têm nome em português')
 let n=0
 for(const x of spells)for(const edition of ['5e','2024','3.5'])for(const slot of G.slots(x,edition))for(const level of [1,5,11,17]){
 const p=G.profile(x,{slot,level,mod:3,edition})
 if(p.formula&&!p.fixed){R.roll(p.formula,()=>1);if(p.kind==='attack')R.roll(G.double(p.formula),()=>1);n++}
 assert.ok(p.rangeCells>=0&&(!p.area||p.area.size>=1&&p.area.size<=17))
 }
 assert.ok(n>2000,'fórmulas conferidas: '+n)
 let p=G.profile(sp('fireball'),{slot:3})
 assert.deepEqual([p.kind,p.formula,p.rangeCells,p.area.shape,p.area.size,p.save.index,p.save.success,p.damageType],['save','8d6',30,'sphere',4,1,'half','Fogo'])
 assert.equal(G.profile(sp('fireball'),{slot:5}).formula,'10d6','espaço maior aumenta o dano')
 assert.equal(G.profile(sp('fireball'),{slot:5,edition:'3.5'}).slot,3,'na 3.5 não há espaço maior')
 assert.equal(G.profile(sp('fireball'),{edition:'3.5'}).save.index,1,'Destreza vira Reflexos')
 assert.equal(G.profile(sp('hold-person'),{edition:'3.5'}).save.index,2,'Sabedoria vira Vontade')
 assert.equal(G.profile(sp('fire-bolt'),{level:5}).formula,'2d10','truque cresce com o nível')
 assert.equal(G.profile(sp('fire-bolt'),{level:4}).formula,'1d10')
 p=G.profile(sp('cure-wounds'),{slot:2,mod:4});assert.deepEqual([p.kind,p.formula,p.rangeCells,p.touch],['heal','2d8+4',1,true])
 p=G.profile(sp('hold-person'),{slot:2});assert.deepEqual([p.condition.effect,p.condition.repeat,p.concentration,p.rounds],['paralyzed',true,true,10])
 assert.equal(G.profile(sp('flame-strike'),{}).area.size,2,'cilindro usa o raio do texto, não a altura')
 assert.equal(G.profile(sp('lightning-bolt'),{}).area.shape,'line')
 assert.equal(G.profile(sp('heal'),{slot:6}).fixed,true)
 assert.equal(G.double('2d6+1d4+3'),'4d6+2d4+3')
 console.log('OK · perfis das 319 magias do SRD')
}
// ── Grimório da ficha e armas da mochila ──
{
 const map=G.catalog(spells)
 const r=G.fromSheet({spells0:'Raio de Fogo · Fire Bolt · Truque',spells1:'Bola de fogo (3º), mísseis mágicos; Escudo\nTeia\nFeitiço inventado',spells2:'Bola de Fogo · Fireball · Círculo 3 · 1 action · 150 feet'},map)
 assert.deepEqual(r.found.map(x=>x.spell.index),['fire-bolt','fireball','magic-missile','shield','web'])
 assert.deepEqual(r.missing,['feitico inventado'])
 const w=G.weapons(JSON.stringify([{name:'Espada longa · Longsword',qty:1,weight:3,ac:0},{name:'Arco longo',qty:1,weight:2,ac:0},{name:'Corda',qty:1,weight:10,ac:0},{name:'Adaga',qty:2,weight:1,ac:0}]),G.catalog(equipment,G.WEAPON_EXTRA))
 assert.deepEqual(w.map(x=>x.index),['longsword','longbow','dagger'])
 assert.deepEqual([w[1].ranged,w[1].normal,w[1].long],[true,30,120])
 assert.deepEqual([w[2].finesse,w[2].thrown,w[2].throwNormal],[true,true,4])
 const ogre=monsters.find(m=>m.index==='ice-devil')
 assert.equal(G.monsterFactor(ogre,'Fogo'),0,'imunidade do bestiário')
 assert.equal(G.monsterFactor(ogre,'Cortante'),1,'magia ignora "não mágico"')
 console.log('OK · grimório da ficha e armas da mochila')
}
// ── Lendários: bestiário e covil ──
{
 const dragon=L.fromBestiary(monsters.find(m=>m.index==='adult-red-dragon'))
 assert.equal(dragon.perRound,3);assert.equal(dragon.resist,3)
 const wing=dragon.actions.find(a=>a.name==='Wing Attack')
 assert.deepEqual([wing.cost,wing.save,wing.dc,wing.half,wing.formula,wing.type],[2,1,22,false,'2d6+8','Contundente'])
 const tok=(id,init)=>({id,name:id,initiative:init,hp:10})
 const s={gm:'m',round:1,party:[tok('A',22),tok('Dragão',20),tok('B',15),tok('C',3)],log:[],lendas:{legend:{'Dragão':{lair:{active:true,actions:[{name:'Magma'}],last:-1},spent:2}}}}
 const step=(before,now,round=s.round)=>{s.turn=now;s.round=round;L.afterTurn(s,before)}
 step('A','Dragão');assert.equal(s.lendas.legend['Dragão'].spent,0,'turno do dragão renova as ações lendárias')
 assert.equal(s.log.length,0,'empate em 20: o covil age depois do dragão')
 step('Dragão','B');assert.match(s.log.at(-1)[1],/Iniciativa 20/);assert.deepEqual(s.log.at(-1)[5].audience,['m'],'lembrete só para o mestre')
 step('B','C');step('C','A',2);assert.equal(s.log.length,1,'uma vez por rodada')
 const s2={gm:'m',round:1,party:[tok('X',12),tok('Dragão',8)],log:[],lendas:{legend:{'Dragão':{lair:{active:true,actions:[{name:'Magma'}]}}}}}
 s2.turn='Dragão';L.afterTurn(s2,'X');assert.equal(s2.log.length,0)
 s2.turn='X';s2.round=2;L.afterTurn(s2,'Dragão');assert.equal(s2.log.length,1,'todos abaixo de 20: covil no começo da rodada')
 console.log('OK · ações lendárias do bestiário e contagem 20 do covil')
}

const handler=require('./server.cjs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'grimorio-'))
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
const find=(st,name)=>st.party.find(t=>t.name===name)

async function run(){
 const [gm,ana,bia]=await Promise.all(['mestra','ana','bia'].map(client))
 const room='/s/'+(await gm('/rooms',{title:'Grimório',edition:'2024',public:true})).id
 const wizard={auto:'on',edition:'2024',level:'5',baseJob:'Mago',a0:'8',a1:'14',a2:'14',a3:'18',a4:'12',a5:'10',bio4:'32',
 spells0:'Raio de Fogo · Fire Bolt · Truque',spells1:'Bola de Fogo, Mísseis Mágicos\nImobilizar Pessoa\nEscudo'}
 await ana(room,{action:'save',name:'Ana',role:'Mago',hp:32,ac:12,fields:wizard})
 await bia(room,{action:'save',name:'Bia',role:'Clérigo',hp:20,ac:16,fields:{edition:'2024',bio4:'38',level:'5',spells1:'Curar Ferimentos'}})
 for(const [name,hp] of [['Orc',15],['Ogro',59],['Diabo',180]])await gm(room,{action:'save',name,role:'Criatura',hp,ac:10,npc:true,fields:{edition:'2024',bio4:String(hp),a1:'10',a4:'10',sourceId:name==='Diabo'?'ice-devil':''}})
 let st=await gm(room)
 const id=n=>find(st,n).id
 const place=async(n,x,y)=>gm(room,{action:'move',id:id(n),x,y})
 await place('Ana',2,5);await place('Bia',3,5);await place('Orc',10,5);await place('Ogro',11,5);await place('Diabo',10,6)
 st=await gm(room)

 // Bola de Fogo da Ana: área, alcance, salvaguarda por alvo, dano único, espaço gasto
 await assert.rejects(ana(room,{action:'lendasCast',id:id('Ana'),spell:'cone-of-cold',slot:5,targets:[]}),/não está no grimório/)
 await assert.rejects(ana(room,{action:'lendasCast',id:id('Ana'),spell:'fireball',slot:3,pool:'slots3',x:10,y:5,targets:[id('Ana')]}),/fora da área/)
 await assert.rejects(ana(room,{action:'lendasCast',id:id('Ana'),spell:'fireball',slot:3,pool:'slots2',x:10,y:5,targets:[id('Orc')]}),/outro círculo/)
 st=await ana(room,{action:'lendasCast',id:id('Ana'),spell:'fireball',slot:3,pool:'slots3',x:10,y:5,targets:[id('Orc'),id('Ogro'),id('Diabo')]})
 assert.match(st.log.find(r=>/Conjura Bola de Fogo/.test(r[1]))[1],/\(3º círculo\) · Magias · 3º · restam 1 de 2 · raio de 6 m/)
 const saves=st.log.filter(r=>/^Salvaguarda · Bola de Fogo/.test(r[1]))
 assert.equal(saves.length,3)
 assert.ok(saves.every(r=>r[5].dc===15),'CD 8 + 3 de proficiência + 4 de INT')
 st=await gm(room)
 assert.equal(find(st,'Orc').hp,15,'jogadora não aplica dano em criaturas: fica pendente')
 const pending=st.lendas.casts.at(-1)
 assert.equal(pending.results.length,3)
 assert.equal(pending.results.find(r=>r.name==='Diabo').value,0,'Diabo do Gelo do bestiário é imune a fogo')
 st=await gm(room,{action:'lendasCastApply',cast:pending.id})
 assert.equal(find(st,'Ogro').hp,59-pending.results.find(r=>r.name==='Ogro').value)
 assert.equal(st.lendas.casts.length,0)
 assert.ok(!st.log.some(r=>/undefined/.test(r[1])),'diário sem valores vazios')
 console.log('OK · Bola de Fogo: área, salvaguardas, espaço e aprovação do mestre')

 // Raio de Fogo: ataque de magia contra a CA, truque de nível 5 (2d10)
 st=await ana(room,{action:'lendasCast',id:id('Ana'),spell:'fire-bolt',targets:[id('Orc')]})
 const bolt=st.log.findLast(r=>/^Raio de Fogo · Orc/.test(r[1]))
 assert.equal(bolt[5].dc,12,'CA 10 + meia cobertura da Bia no caminho');assert.match(bolt[5].breakdown,/Ataque de magia \+7 \(Mago\) · .*Meia cobertura por Bia/)
 if(bolt[5].damage)assert.match(bolt[5].damage.formula,/^(2|4)d10$/)
 await assert.rejects(ana(room,{action:'lendasCast',id:id('Ana'),spell:'fire-bolt',pool:'slots1',targets:[id('Orc')]}),/Truques não gastam/)
 console.log('OK · Raio de Fogo: ataque de magia e dano do truque')

 // Imobilizar Pessoa pelo mestre na Bia: condição com salvaguarda no fim do turno e concentração
 await gm(room,{action:'save',id:id('Ana'),name:'Ana',role:'Mago',hp:find(await gm(room),'Ana').hp,ac:12,fields:{...wizard,a5:'10'}})
 for(let i=0;i<20;i++){
 st=await gm(room,{action:'lendasCast',id:id('Ana'),spell:'hold-person',slot:2,targets:[id('Bia')]})
 if(find(st,'Bia').conditions?.length)break
 }
 const held=find(st,'Bia').conditions[0]
 assert.deepEqual([held.effect,held.phase,held.save,held.dc],['paralyzed','end',4,15])
 assert.equal(find(st,'Ana').fields.spells3,'Imobilizar Pessoa')
 // Perder a concentração encerra a condição
 st=await gm(room,{action:'lendasCast',id:id('Ana'),spell:'fireball',slot:3,x:10,y:5,targets:[id('Orc')]})
 assert.equal(find(st,'Bia').conditions.length,1,'Bola de Fogo não exige concentração')
 const ana0=find(st,'Ana')
 await gm(room,{action:'save',id:ana0.id,name:'Ana',role:'Mago',hp:ana0.hp,ac:12,fields:{...ana0.fields,spells3:''}})
 st=await gm(room)
 assert.equal(find(st,'Bia').conditions.length,0)
 assert.ok(st.log.some(r=>/termina: Ana perdeu a concentração/.test(r[1])))
 console.log('OK · condições de magia, nova salvaguarda e concentração')

 // Cura em si mesma aplica direto; alcance de toque é conferido
 await gm(room,{action:'health',id:id('Bia'),delta:-10})
 await assert.rejects(bia(room,{action:'lendasCast',id:id('Bia'),spell:'cure-wounds',slot:1,targets:[id('Orc')]}),/fora do alcance/)
 st=await bia(room,{action:'lendasCast',id:id('Bia'),spell:'cure-wounds',slot:1,mod:3,targets:[id('Bia')]})
 assert.ok(find(await gm(room),'Bia').hp>10,'cura na própria ficha')
 console.log('OK · cura, toque e ficha manual')

 // ── Lendários ──
 await assert.rejects(ana(room,{action:'lendasLegend',target:id('Ogro'),perRound:3}),/400/)
 await assert.rejects(gm(room,{action:'lendasLegend',target:id('Ogro'),import:true}),/bestiário/)
 st=await gm(room,{action:'lendasLegend',target:id('Ogro'),perRound:3,resist:1,maxHp:59,
 actions:[{name:'Pisão',cost:1},{name:'Rugido',cost:2,save:4,dc:13,formula:'2d6',type:'Psíquico',half:true}],
 phases:[{below:50,label:'Fúria do ogro',note:'Passa a atacar o mais próximo'}],
 lair:[{name:'Desabamento',save:1,dc:12,formula:'1d10',type:'Contundente',half:true},{name:'Fumaça'}],lairActive:true})
 assert.equal(st.lendas.legend[id('Ogro')].actions.length,2)
 assert.equal((await ana(room)).lendas.legend,undefined,'jogadores não veem a ficha do chefe')
 await assert.rejects(gm(room,{action:'lendasLegendUse',target:id('Ogro'),index:0}),/durante o combate/)
 st=await gm(room,{action:'begin'})
 // Garante que não é o turno do ogro
 while(st.turn===id('Ogro'))st=await gm(room,{action:'next',turnKey:st.turnKey})
 st=await gm(room,{action:'lendasLegendUse',target:id('Ogro'),index:1,targets:[id('Ana'),id('Bia')]})
 assert.ok(st.log.some(r=>/^Ação lendária · Rugido \(custa 2\) · restam 1 de 3/.test(r[1])))
 assert.equal(st.log.filter(r=>/^Salvaguarda · Rugido/.test(r[1])).length,2)
 await assert.rejects(gm(room,{action:'lendasLegendUse',target:id('Ogro'),index:1}),/Restam 1/)
 st=await gm(room,{action:'lendasLegendUse',target:id('Ogro'),index:0})
 assert.equal(st.lendas.legend[id('Ogro')].spent,3)
 // Avança até o turno do ogro: as ações voltam
 let guard=0
 do{st=await gm(room,{action:'next',turnKey:st.turnKey})}while(st.turn!==id('Ogro')&&++guard<10)
 assert.equal(st.lendas.legend[id('Ogro')].spent,0)
 await assert.rejects(gm(room,{action:'lendasLegendUse',target:id('Ogro'),index:0}),/não no próprio/)
 // Covil: uma vez por rodada, sem repetir a mesma ação
 st=await gm(room,{action:'lendasLair',target:id('Ogro'),index:0,targets:[id('Ana')]})
 assert.ok(st.log.some(r=>/Iniciativa 20 · Desabamento/.test(r[1])))
 await assert.rejects(gm(room,{action:'lendasLair',target:id('Ogro'),index:1}),/já agiu/)
 guard=0;const r0=st.round
 do{st=await gm(room,{action:'next',turnKey:st.turnKey})}while(st.round===r0&&++guard<10)
 await assert.rejects(gm(room,{action:'lendasLair',target:id('Ogro'),index:0}),/não pode se repetir/)
 await gm(room,{action:'lendasLair',target:id('Ogro'),index:1})
 // Fase do chefe abaixo de 50%
 st=await gm(room,{action:'health',id:id('Ogro'),delta:-(find(await gm(room),'Ogro').hp-20)})
 assert.ok(st.log.some(r=>r[1]==='Nova fase · Fúria do ogro'))
 assert.ok(!(await ana(room)).log.some(r=>/mais próximo/.test(r[1])),'a anotação da fase fica com o mestre')
 assert.ok(st.log.some(r=>/mais próximo/.test(r[1])))
 // Resistência lendária desfaz a falha numa salvaguarda deste turno
 let used=false
 for(let i=0;i<25&&!used;i++){
 const before=find(await gm(room),'Ogro')
 st=await gm(room,{action:'lendasCast',id:id('Ana'),spell:'hold-person',slot:2,targets:[id('Ogro')]})
 const ogre=find(st,'Ogro')
 if(ogre.conditions?.some(c=>c.effect==='paralyzed')){
 st=await gm(room,{action:'lendasLegendResist',target:id('Ogro')})
 assert.ok(!find(st,'Ogro').conditions.some(c=>c.effect==='paralyzed'),'condição anulada')
 assert.match(st.log.at(-1)[1],/Resistência lendária \(1 de 1\) · passa na salvaguarda de Imobilizar Pessoa/)
 used=true
 }
 }
 assert.ok(used,'o ogro falhou pelo menos uma vez em 25 tentativas')
 await assert.rejects(gm(room,{action:'lendasLegendResist',target:id('Ogro')}),/acabaram/)
 // Desfazer volta a ação lendária
 st=await gm(room,{action:'lendasUndo'})
 assert.match(st.log.at(-1)[1],/Desfez: Resistência lendária/)
 assert.equal(st.lendas.legend[id('Ogro')].resist.used,0,'desfazer devolve a Resistência lendária')
 console.log('OK · ações lendárias, covil, fases do chefe e Resistência lendária')

 // ── Bloco 4: Escudo arcano, Mísseis Mágicos, variantes e tesouro ──
 st=await gm(room,{action:'status',target:id('Ogro'),clear:true})
 let shielded=false
 for(let i=0;i<60&&!shielded;i++){
 st=await gm(room,{action:'attack',id:id('Ogro'),target:id('Ana'),mode:'normal',bonus:0,count:1,sides:6,extra:0,factor:1,apply:true,turnKey:st.turnKey})
 // A reação pendente vem antes de passar o turno: com ela aberta, o servidor recusa o "next".
 const view=await ana(room)
 if(!view.pending&&st.turn===id('Ana'))st=await gm(room,{action:'next',turnKey:st.turnKey})
 if(view.pending){
 assert.ok(view.pending.choices.includes('Escudo arcano'),'Escudo arcano aparece quando +5 basta')
 st=await ana(room,{action:'resolveReaction',id:id('Ana'),event:view.pending.id,choice:'Escudo arcano'})
 const me=find(st,'Ana')
 assert.ok(me.conditions.some(c=>c.effect==='shield'))
 assert.match(st.log.at(-1)[1],/Escudo arcano · Magias · 1º · restam .* · 0 de dano/)
 st=await gm(room,{action:'attack',id:id('Ogro'),target:id('Ana'),mode:'normal',bonus:0,count:1,sides:6,extra:0,factor:1,turnKey:st.turnKey})
 assert.equal(st.log.findLast(r=>/^Ataque · Ana/.test(r[1]))[5].dc,19,'CA 12 + 5 do Escudo arcano + 2 da Bia no caminho')
 shielded=true
 }
 }
 assert.ok(shielded,'algum ataque acertou entre 12 e 16')
 st=await gm(room,{action:'lendasCast',id:id('Ana'),spell:'magic-missile',slot:2,targets:[id('Orc'),id('Orc'),id('Ogro'),id('Ogro')]})
 assert.ok(st.log.some(r=>/^Mísseis Mágicos · 2 dardos em Orc/.test(r[1])))
 await assert.rejects(gm(room,{action:'lendasCast',id:id('Ana'),spell:'magic-missile',slot:1,targets:[id('Orc'),id('Orc'),id('Orc'),id('Orc')]}),/São 3 dardos/)
 const orc=find(await gm(room),'Orc')
 st=await gm(room,{action:'lendasVariant',target:orc.id,label:'Elite',hpPct:150,ac:2})
 assert.deepEqual([find(st,'Orc').fields.bio4,find(st,'Orc').ac],['23',12])
 assert.equal((await ana(room)).log.some(r=>/Variante Elite/.test(r[1])),false,'variante é segredo do mestre')
 st=await gm(room,{action:'lendasVariant',target:orc.id,remove:true})
 assert.deepEqual([find(st,'Orc').fields.bio4,find(st,'Orc').ac],['15',10])
 st=await gm(room,{action:'lendasLoot',amount:101,source:'Covil',targets:[id('Ana'),id('Bia')]})
 assert.equal(st.log.at(-1)[1],'101 PO de Covil · 50 PO para Ana, Bia · 1 PO no tesouro do grupo')
 assert.equal((await ana(room)).ext.funds[id('Ana')],50)
 console.log('OK · Escudo arcano como reação, dardos de Mísseis Mágicos, variantes e tesouro')

 // Importar do bestiário
 await gm(room,{action:'save',name:'Dragão',role:'Dragão',hp:256,ac:19,npc:true,fields:{edition:'5e',sourceId:'adult-red-dragon',bio4:'256'}})
 st=await gm(room,{action:'lendasLegend',target:find(await gm(room),'Dragão').id,import:true})
 const cfg=st.lendas.legend[find(st,'Dragão').id]
 assert.deepEqual([cfg.perRound,cfg.resist.max,cfg.actions.map(a=>a.name).join()],[3,3,'Detect,Tail Attack,Wing Attack'])
 console.log('OK · importação do bestiário SRD')
}
server.listen(0,'127.0.0.1',async()=>{
 try{await run();console.log('Todos os testes do grimório e dos lendários passaram.')}
 catch(e){console.error(e);process.exitCode=1}
 finally{server.close();process.chdir(__dirname);fs.rmSync(dir,{recursive:true,force:true})}
})
