const assert=require('node:assert/strict'),o=require('./options'),r=require('./rules'),p=require('./progression')
let count=0
for(const edition of ['5e','2024','3.5']){
 for(const job of Object.keys(edition==='3.5'?r.old:r.modern)){
 for(const subclass of o.list(edition,job)){
 for(let level=1;level<=20;level++){
 const f={edition,level,subclass,a5:18,a3:18}
 const data=r.calc(f,job)
 assert.ok(Number.isFinite(data.hp)&&Number.isFinite(data.ac))
 assert.equal(o.path(f,job,level,job),level>=o.min(edition,job)?subclass:'')
 const pools=p.summary(f,data).resources
 assert.equal(new Set(pools.map(v=>v.key)).size,pools.length)
 count++
 }
 }
 }
 for(const key of Object.values(o.categories[edition]).flatMap(o.split)){
 const data=r.calc({level:20,edition,ruleFeats:key},'Guerreiro')
 assert.ok(Number.isFinite(data.hp))
 }
}
const fighter=(n,subclass,more={})=>r.calc({edition:'2024',level:n,subclass,...more},'Guerreiro')
assert.equal(fighter(2,'Campeão').benefits.crit,20)
assert.equal(fighter(3,'Campeão').benefits.crit,19)
assert.equal(fighter(15,'Campeão').benefits.crit,18)
assert.equal(fighter(9,'Campeão',{otherJob:'Mago 7'}).benefits.crit,20)
assert.deepEqual(fighter(4,'Cavaleiro Arcano').cast,[3])
assert.deepEqual(fighter(6,'Cavaleiro Arcano',{otherJob:'Mago 3'}).cast,[4,3])
assert.equal(fighter(10,'Mestre de Batalha').benefits.resources[0].max,5)
const draconic=r.calc({edition:'2024',level:3,subclass:'Dracônica',a1:14,a5:18},'Feiticeiro')
assert.equal(draconic.ac,16);assert.equal(draconic.hp,17)
const old={edition:'3.5',level:5,subclass:'Abjuração',a3:18,ruleFeats:'Prontidão|Foco em Perícia',focusSkill:'Ouvir'}
const mage=r.calc(old,'Mago')
assert.equal(mage.benefits.skills.Ouvir,5)
assert.equal(p.summary(old,mage).resources.filter(x=>x.key.startsWith('school')).length,4)
const modifiers=JSON.stringify({'2024:Teste':{hp:3,ac:1,uses:3,short:true}})
assert.equal(fighter(5,'',{modifiers,ruleFeats:'Teste'}).hp-fighter(5,'',{modifiers}).hp,3)
console.log(count+' combinações de opções e níveis. Testes de efeitos OK.')

const base=[12,14,14,10,10,12],a=[0,0,1,0,0,0],b=[0,1,0,0,0,0]
const plus=o.apply(base,null,a,20)
assert.deepEqual(o.apply(plus,a,a,20),plus)
assert.deepEqual(o.apply(plus,a,null,20),base)
assert.deepEqual(o.apply(plus,a,b,20),[12,15,14,10,10,12])
assert.throws(()=>o.apply([20],null,[1],20))
