const fs=require('fs')
function patch(file,pairs){
 let s=fs.readFileSync(file,'utf8').replaceAll('\r','')
 for(const [a,b] of pairs){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(file,s)
}
patch('adventure.cjs',[
[`const r=roll(d20(a.mode,a.kind==='death'?0:int(a.bonus,-99,99)),die),face=r.terms[0].faces.find(t=>t.used).n
 const f=c.fields??={},info={}`,`const f=c.fields??={},info={}
 let mode=a.mode,bonus=a.kind==='death'?0:int(a.bonus,-99,99)
 if(a.kind==='focus'&&f.auto==='on'&&['5e','2024'].includes(f.edition)){
 const rules=require('./rules.js'),r=rules.calc(f,c.role)
 const con=rules.mod(r.stats[2]),prof=Number(f.res2||0)*r.prof
 bonus=con+prof
 const advantage=String(f.ruleFeats).split('|').includes('Conjurador de Guerra')
 if(advantage)mode=mode==='dis'?'normal':'adv'
 info.breakdown='CON '+rules.sign(con)+' · Proficiência '+rules.sign(prof)+(advantage?' · Conjurador de Guerra':'')
 }
 const r=roll(d20(mode,bonus),die),face=r.terms[0].faces.find(t=>t.used).n`]
])
patch('test.cjs',[[ "const map=await gm(q",`const caster=(await gm(q,{action:'save',name:'Orion',role:'Feiticeiro',fields:{auto:'on',edition:'5e',level:5,a2:16,res2:1,ruleFeats:'Conjurador de Guerra'}})).party.at(-1)
const focus=(await gm(q,{action:'check',kind:'focus',bonus:0,dc:10,id:caster.id})).log.at(-1)[5]
assert.equal(focus.terms[0].faces.length,2)
assert.equal(focus.total,Math.max(...focus.terms[0].faces.map(x=>x.n))+6)
const map=await gm(q`]])


