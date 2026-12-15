const assert=require('node:assert/strict'),turns=require('./rounds.cjs'),r=require('./rules'),o=require('./options')
const hero=(id,role,level,extra={})=>({id,role,hp:40,ac:16,initiative:id,fields:{auto:'on',edition:'2024',level,a1:16,...extra}})
const rogue=hero(1,'Ladino',5),enemy=hero(2,'Guerreiro',4)
const s={round:1,turn:2,edition:'2024',party:[enemy,rogue],log:[]}
const p={damage:13,raw:13,factor:1,attack:17,melee:true,critical:false,ac:16}
const adjust=(t,n)=>t.hp+=n
assert.ok(turns.defer(s,rogue,p))
const a={event:s.pending.id,choice:'Esquiva sobrenatural'}
assert.throws(()=>turns.next(s))
assert.throws(()=>turns.resolve(s,enemy,a,adjust))
turns.resolve(s,rogue,a,adjust)
assert.equal(rogue.hp,34)
assert.throws(()=>turns.resolve(s,rogue,a,adjust))
assert.equal(turns.defer(s,rogue,p),false)
rogue.conditions=[{phase:'start',rounds:1},{phase:'end',rounds:1},{phase:'round',rounds:2}]
turns.next(s)
assert.equal(rogue.conditions.length,2)
assert.ok(turns.ready(rogue))
turns.next(s)
assert.equal(rogue.conditions.length,1)
assert.equal(rogue.conditions[0].rounds,1)
turns.next(s);turns.next(s)
assert.deepEqual(rogue.conditions,[])
const fighter=hero(3,'Guerreiro',5,{subclass:'Mestre de Batalha',decisions:'{"2024:Guerreiro:Mestre de Batalha:moves":["Aparar"]}'})
s.party.push(fighter)
assert.ok(turns.defer(s,fighter,p))
turns.resolve(s,fighter,{event:s.pending.id,choice:'Aparar'},adjust,()=>5)
assert.equal(fighter.hp,35)
assert.equal(JSON.parse(fighter.fields.poolSpent).superiority,1)
const duelist=hero(4,'Guerreiro',5,{ruleFeats:'Duelista Defensivo'})
assert.ok(turns.defer(s,duelist,p))
turns.resolve(s,duelist,{event:s.pending.id,choice:'Duelista Defensivo'},adjust)
assert.equal(duelist.hp,40);assert.equal(duelist.guard,3)
const old=hero(5,'Guerreiro',10,{edition:'3.5',ruleFeats:'Reflexos de Combate'})
s.edition='3.5';s.party.push(old)
for(let i=0;i<4;i++)turns.opportunity(s,old)
assert.throws(()=>turns.opportunity(s,old));turns.tick(s,'round');turns.opportunity(s,old)
assert.equal(turns.modifiers({conditions:[{effect:'poisoned'}]},{conditions:[{effect:'blinded'}]},'normal','5e',false).mode,'normal')
assert.equal(turns.modifiers({}, {conditions:[{effect:'prone'}]},'normal','5e',true).mode,'adv')
for(const level of [1,4,8,10,4]){
 const f={edition:'3.5',level,ruleFeats:'Vitalidade|Vitalidade · #2|Vitalidade · #3',featLevels:'{"Vitalidade · #2":4,"Vitalidade · #3":8}'}
 assert.equal(r.calc(f,'Guerreiro').hp-r.calc({...f,ruleFeats:''},'Guerreiro').hp,3*(1+(level>=4)+(level>=8)))
}
const fs={edition:'2024',level:8,ruleFeats:'Habilidoso|Habilidoso · #2|Iniciado em Magia|Iniciado em Magia · #2',decisions:JSON.stringify({'2024:Habilidoso:trained':['Percepção'],'2024:Habilidoso · #2:trained':['Percepção','História']})}
const data=r.calc(fs,'Guerreiro')
assert.deepEqual(data.benefits.groups.find(x=>x.id.includes('Habilidoso ·')).selected,['História'])
assert.equal(new Set(data.benefits.resources.filter(x=>x.key.startsWith('initiate')).map(x=>x.key)).size,2)
assert.equal(o.acquired({edition:'2024'},'Aprimoramento de Atributo · #2'),4)
console.log('OK · reações, interrupções, duração, oportunidades e repetições')

s.edition='2024'
const attack={effects:['Ataque furtivo']}
turns.track(s,rogue,enemy,attack,false)
turns.track(s,rogue,enemy,attack,true)
assert.throws(()=>turns.track(s,rogue,enemy,attack,true))
turns.next(s)
turns.track(s,rogue,enemy,attack,true)
assert.throws(()=>turns.track(s,rogue,enemy,{effects:['Assassinar · primeira rodada']},true))
console.log('Limites por turno e primeira rodada OK')

const situ=require('./situational'),spec={edition:'3.5',level:10,ruleFeats:'Foco em Arma|Foco em Arma · #2|Especialização em Arma',variants:JSON.stringify({'Foco em Arma':'Sol','Foco em Arma · #2':'Lua','Especialização em Arma':'Sol'})}
const dr=r.calc(spec,'Guerreiro')
assert.throws(()=>situ.resolve(spec,dr,{effects:['Foco em Arma · Sol','Foco em Arma · Lua']}))
const combo=situ.resolve(spec,dr,{effects:['Foco em Arma · Sol','Especialização em Arma · Sol']})
assert.equal(combo.hit,1);assert.equal(combo.damage,2)
console.log('Especialidades compatíveis e exclusão de duplicatas OK')

s.edition='2024'
rogue.conditions=[{label:'Teste',phase:'end',rounds:3,save:1,dc:15}]
turns.tick(s,'end',rogue.id,()=>8)
assert.equal(rogue.conditions.length,1)
turns.tick(s,'end',rogue.id,()=>9)
assert.equal(rogue.conditions.length,0)
s.edition='3.5'
old.conditions=[{label:'Teste',phase:'start',rounds:3,save:0,dc:50}]
turns.tick(s,'start',old.id,()=>20)
assert.equal(old.conditions.length,0)
console.log('Salvaguardas periódicas e expiração OK')
