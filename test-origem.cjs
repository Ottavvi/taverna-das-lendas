'use strict'
// As parcelas mostradas na aba Regras precisam somar exatamente o valor calculado.
const assert=require('node:assert/strict'),R=require('./rules.js')
let seed=7;const rnd=n=>(seed=(seed*1103515245+12345)%2147483648,seed%n)
const pick=a=>a[rnd(a.length)]
const sum=list=>list.reduce((n,[,v])=>n+v,0)
const feats={'2024':['Alerta','Robusto','',''],'5e':['Alerta','Robusto','',''],'3.5':['Iniciativa aprimorada','Fortitude maior','Reflexos rápidos','Vontade de ferro','']}
let checked=0
for(let i=0;i<4000;i++){
 const edition=pick(['2024','5e','3.5']),lib=edition==='3.5'?R.old:R.modern,jobs=Object.keys(lib)
 const level=1+rnd(20),first=pick(jobs)
 const f={edition,level:String(level),baseJob:first,bio0:pick(['Humano','Anão','Anão da colina','Halfling','Gnomo','Elfo']),
 armorBase:String(pick([10,10,11,12,13,14,16,18])),dexCap:pick(['','','2','0']),shieldBonus:String(pick([0,0,2])),acBonus:String(rnd(3)),
 atkBonus:String(rnd(3)),initBonus:String(rnd(3)-1),lifeBonus:String(rnd(5)-2),deflection:String(rnd(2)),heavyArmor:pick(['','1']),ruleFeats:pick(feats[edition])}
 for(let k=0;k<6;k++)f['a'+k]=String(3+rnd(18))
 if(level>2&&rnd(3)===0){const other=pick(jobs.filter(j=>j!==first));f.otherJob=other+' '+(1+rnd(level-1))}
 let r
 try{r=R.calc(f,first)}catch{continue}
 const mod=v=>Math.floor((v-10)/2),str=mod(+f.a0),dex=mod(+f.a1)
 assert.equal(sum(r.origin.hp),r.hp,'PV '+JSON.stringify(f))
 assert.equal(sum(r.origin.ac),r.ac,'CA '+JSON.stringify(f))
 assert.equal(sum(r.origin.init),r.init,'Iniciativa '+JSON.stringify(f))
 assert.equal(R.sign(sum(r.origin.melee)),r.melee.split('/')[0],'Corpo a corpo '+JSON.stringify(f))
 assert.equal(R.sign(sum(r.origin.range)),r.range.split('/')[0],'Distância '+JSON.stringify(f))
 if(edition==='3.5')r.saves.forEach((v,k)=>assert.equal(sum(r.origin.saves[k]),v,'Salvaguarda '+k+' '+JSON.stringify(f)))
 for(const list of [r.origin.hp,r.origin.ac,r.origin.init])for(const [label,v] of list)assert.ok(typeof label==='string'&&label&&Number.isFinite(v))
 checked++
}
assert.ok(checked>2500,'fichas válidas suficientes: '+checked)
console.log('OK · origem dos valores confere em '+checked+' fichas das três edições')
