const assert=require('node:assert/strict'),rules=require('./rules'),p=require('./progression'),pr=require('./prestige'),o=require('./options')
let n=0
for(const prestige of o.prestige){
 const cap=pr.db[prestige][5]
 for(let prestigeLevel=1;prestigeLevel<=cap;prestigeLevel++){
 const f={edition:'3.5',prestige,prestigeLevel,level:20,a1:14,a2:14,a3:18,a4:18,a5:16}
 const r=rules.calc(f,'Mago')
 assert.equal(r.classes[0].n+prestigeLevel,20)
 assert.equal(r.bab,Math.floor((20-prestigeLevel)/2)+Math.floor(pr.db[prestige][1]*prestigeLevel))
 assert.ok(r.saves.every(Number.isFinite)&&Number.isFinite(r.hp)&&Number.isFinite(r.ac))
 const data=p.summary(f,r)
 for(const item of data.resources)assert.ok(Number.isFinite(item.max))
 n++
 }
 assert.throws(()=>rules.calc({edition:'3.5',prestige,prestigeLevel:cap+1,level:20},'Mago'))
}
const data={edition:'3.5',level:10,prestige:'Teurgista Místico',prestigeLevel:4,otherJob:'Clérigo 3',a3:18,a4:18}
const mage=rules.calc(data,'Mago')
assert.deepEqual(mage.classes.map(x=>x.n),[3,3,4])
assert.deepEqual(mage.casters.map(x=>x.daily.length),[5,5])
const fighter=rules.calc({...data,prestige:'Cavaleiro Arcano'},'Mago')
assert.deepEqual(fighter.prestige.spells,{Mago:3})
const assassin={edition:'3.5',level:12,prestige:'Assassino',prestigeLevel:5,a3:16}
const rogue=rules.calc(assassin,'Ladino')
assert.equal(p.summary(assassin,rogue).sneak,7)
assert.deepEqual(rogue.casters[0].daily,[0,4,3,1])
const warrior={edition:'2024',ruleFeats:'Mesa',modifiers:JSON.stringify({'2024:Mesa':{min:3,step:4,hp:5,uses:1}})}
for(const level of [2,3,6,7,11,20,3,1]){
 const x=rules.calc({...warrior,level},'Guerreiro')
 assert.equal(x.hp-rules.calc({edition:'2024',level},'Guerreiro').hp,5*(level<3?0:1+Math.floor((level-3)/4)))
}
for(const ed of ['5e','2024'])for(const job of Object.keys(rules.modern))for(const subclass of o.list(ed,job)){
 const f={edition:ed,subclass,level:o.min(ed,job)}
 assert.ok(rules.calc(f,job).benefits.lines.some(t=>t.includes('Marcos')))
}
console.log(n+' níveis de prestígio e 88 curvas de subclasse OK')

const situ=require('./situational')
const rr=rules.calc({...assassin,ruleFeats:'Ataque Poderoso',a0:16},'Ladino')
const eff=situ.resolve({...assassin,ruleFeats:'Ataque Poderoso'},rr,{effects:['Ataque Poderoso','Ataque furtivo'],penalty:2,twoHanded:true})
assert.equal(eff.hit,-2)
assert.equal(situ.formula(1,8,3,eff,2,true),'2d8+7d6+14')
assert.equal(situ.formula(1,8,3,eff,2,false),'2d8+14d6+7')
assert.throws(()=>situ.resolve(assassin,rr,{effects:['Frenesi']}))
console.log('Efeitos condicionais e multiplicadores OK')

const timed={edition:'2024',level:3,ruleFeats:'Robusto|Durável',featLevels:JSON.stringify({Robusto:5}),featScores:JSON.stringify({'Durável':[0,0,1,0,0,0]})}
const down=o.suspend(timed)
assert.equal(down.changes[2],-1)
assert.equal(o.suspend({...timed,sleeping:down.next}).changes[2],0)
assert.equal(o.suspend({...timed,sleeping:down.next,level:5}).changes[2],1)
assert.equal(rules.calc(timed,'Guerreiro').hp,22)
assert.equal(rules.calc({...timed,level:5},'Guerreiro').hp,44)
console.log('Suspensão e reativação de talentos OK')

const pool=[{key:'superiority',max:1}],cost=[{cost:'superiority',name:'Manobra'}],sheet={}
assert.equal(situ.spend(sheet,pool,cost,false).length,0)
assert.equal(situ.spend(sheet,pool,cost,true).length,1)
assert.throws(()=>situ.spend(sheet,pool,cost,true))
console.log('Consumo condicional e limite de usos OK')
