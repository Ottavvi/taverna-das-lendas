const assert=require('node:assert/strict'),rules=require('./rules'),options=require('./options'),situ=require('./situational'),special=require('./specialties'),entry=require('./entry'),req=require('./benefits')
const legacy={edition:'3.5',level:10,a0:16,a1:16,ruleFeats:'Ataque Poderoso|Trespassar|Trespassar Maior'}
assert.equal(rules.calc(legacy,'Guerreiro').activeFeats.length,3)
assert.deepEqual(rules.calc({...legacy,a0:10},'Guerreiro').activeFeats,[])
assert.deepEqual(rules.calc({...legacy,featLevels:'{"Ataque Poderoso":11}'},'Guerreiro').activeFeats,[])
assert.equal(req.check(legacy,'Criar Varinha',rules.calc(legacy,'Guerreiro')),'Nível de conjurador 5')
assert.equal(req.check(legacy,'Criar Varinha',rules.calc(legacy,'Mago')),'')
const tg={edition:'3.5',level:6,otherJob:'Clérigo 3',prestige:'Teurgista Místico',a3:16,a4:16}
const pre=rules.calc(tg,'Mago')
assert.match(entry.review(tg,pre)[0],/arcano/)
assert.match(entry.review({...tg,ranks35:JSON.stringify({'Conhecimento (arcano)':[3,6],'Conhecimento (religião)':[3,6]})},pre)[0],/atendidos/)
for(const prestige of options.prestige)assert.ok(entry.review({...tg,prestige},pre).length)
const hunter={edition:'2024',level:6,subclass:'Caçador',decisions:'{"2024:Patrulheiro:Caçador:prey":["Destruidor de Hordas","Matador de Colossos"]}'}
assert.ok(!situ.effects(hunter,rules.calc(hunter,'Patrulheiro')).some(x=>x.name==='Matador de Colossos'))
hunter.decisions='{"2024:Patrulheiro:Caçador:prey":["Matador de Colossos"]}'
assert.ok(situ.effects(hunter,rules.calc(hunter,'Patrulheiro')).some(x=>x.name==='Matador de Colossos'))
const fire={edition:'2024',level:6,subclass:'Dracônica',decisions:'{"2024:Feiticeiro:Dracônica:element":["Fogo"]}'}
for(const [input,result] of [[1,.5],[.5,.5],[2,1],[0,0]])assert.equal(special.defense(fire,rules.calc(fire,'Feiticeiro'),'Fogo',input),result)
assert.equal(special.defense(fire,rules.calc({...fire,level:5},'Feiticeiro'),'Fogo',1),1)
let count=0
for(const [edition,categories] of Object.entries(options.categories))for(const key of Object.values(categories).flatMap(options.split)){
 for(const level of [1,4,10,19,20]){
 const f={edition,level,ruleFeats:key}
 const r=rules.calc(f,'Guerreiro')
 assert.equal(r.activeFeats.includes(key),options.active(f).includes(key)&&!req.check(f,key,r))
 count++
 }
}
console.log(count+' verificações de consistência de talentos. Cadeias, escolhas, resistências e requisitos de ingresso OK.')
const expert={edition:'2024',level:4,ruleFeats:'Habilidoso',featLevels:'{"Habilidoso":4}',decisions:JSON.stringify({'2024:Habilidoso:trained':['Percepção','História','Furtividade','Atuação'],'2024:Ladino:expert':['Percepção']})}
const before=rules.calc(expert,'Ladino').benefits.skillRanks
assert.equal(before['Percepção'],2)
assert.equal(before['História'],1)
assert.equal(before['Atuação'],0)
assert.equal(rules.calc({...expert,level:3},'Ladino').benefits.skillRanks['Percepção'],0)
assert.equal(rules.calc({...expert,level:3,p43:1},'Ladino').benefits.skillRanks['Percepção'],2)
console.log('Perícias adicionais, limites, especialização e suspensão OK')
