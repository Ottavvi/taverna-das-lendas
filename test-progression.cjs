const assert=require('node:assert/strict'),rules=require('./rules'),p=require('./progression')
let count=0
for(const edition of ['2024','5e','3.5']){
 const jobs=Object.keys(edition==='3.5'?rules.old:rules.modern)
 for(const job of jobs)for(let level=1;level<=20;level++){
 const f={edition,level,a0:16,a1:14,a2:14,a3:18,a4:18,a5:18}
 const r=rules.calc(f,job),d=p.summary(f,r)
 assert.ok(Number.isInteger(r.hp)&&r.hp>0&&Number.isFinite(d.flat))
 assert.ok(level===20?r.next===null:r.next>r.xp)
 assert.equal(new Set(d.resources.map(i=>i.key)).size,d.resources.length)
 for(const item of d.resources)assert.ok(item.max>0&&Number.isInteger(item.max))
 count++
 }
}
const calc=(edition,level,job,f={})=>rules.calc({edition,level,...f},job)
assert.deepEqual(calc('5e',1,'Paladino').cast,[])
assert.deepEqual(calc('2024',1,'Paladino').cast,[2])
assert.deepEqual(calc('5e',5,'Mago',{otherJob:'Paladino 3'}).cast,[4,2])
assert.deepEqual(calc('2024',5,'Mago',{otherJob:'Paladino 3'}).cast,[4,3])
assert.equal(calc('2024',5,'Guerreiro',{a1:8,armorBase:18,heavyArmor:'1',dexCap:0}).ac,18)
const f={edition:'3.5',level:11,armorBase:15,shieldBonus:2,deflection:1,dexCap:2,a1:18}
const r=rules.calc(f,'Guerreiro'),s=p.summary(f,r)
assert.equal(r.ac,20);assert.equal(s.touch,13);assert.equal(s.flat,18)
assert.equal(r.melee,'+11/+6/+1');assert.equal(s.extra,3)
assert.deepEqual(r.saves,[7,7,3])
assert.equal(p.skillCost({A:[1,4,0,true],B:[1,1.5,0,false]}),7)
assert.deepEqual(calc('3.5',1,'Mago',{a3:18}).casters[0].daily,[3,2])
const hf={edition:'5e',level:5,otherJob:'Mago 2'}
const pool=p.summary(hf,rules.calc(hf,'Guerreiro')).resources
const used={hdGuerreiro:3,hdMago:2,slots1:1,surge:1}
const short=p.restore(pool,used,'5e',5,true)
assert.equal(short.slots1,1);assert.equal(short.surge,0)
assert.equal(p.restore(pool,used,'5e',5,false).hdGuerreiro,1)
assert.equal(p.restore(pool,used,'2024',5,false).hdMago,0)
const bonus=[2,1,0,0,0,0],scores=[16,14,12,12,10,8]
assert.deepEqual(p.origin(scores,bonus,bonus,'2024'),scores)
assert.throws(()=>p.origin(scores,[],[3,0,0,0,0,0],'2024'))
console.log(count+' combinações de classe, nível e edição. Casos de referência OK.')

for(const edition of ['2024','5e','3.5']){
 const third=edition==='3.5'
 for(const [i,level] of [1,5,10,20].entries()){
 const fields={edition,level,a0:16,a1:14,a2:14,a3:18,a4:16,a5:12,otherJob:level===1?'':'Clérigo 2'}
 const sheet=rules.calc(fields,'Mago')
 assert.equal(sheet.hp,(third?[6,30,55,105]:[8,34,64,124])[i])
 assert.equal(sheet.ac,12)
 assert.equal(sheet.init,2)
 assert.equal(third?sheet.bab:sheet.prof,(third?[0,2,5,10]:[2,3,4,6])[i])
 assert.deepEqual(sheet.classes.map(x=>x.n),level===1?[1]:[level-2,2])
 assert.deepEqual(rules.calc(JSON.parse(JSON.stringify(fields)),'Mago'),sheet)
 }
}
console.log('12 fichas de referência de Mago e Mago/Clérigo com recálculo estável')
