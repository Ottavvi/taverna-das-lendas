const fs=require('fs')
function patch(file,pairs){
 let s=fs.readFileSync(file,'utf8')
 for(const [from,to] of pairs){if(!s.includes(from))throw Error(from);s=s.replace(from,()=>to)}
 fs.writeFileSync(file,s)
}
patch('situational.js',[
["add('Destruir o bem',Math.max(0,Math.floor((r.stats[5]-10)/2)),lv('Algoz'))","add('Destruir o bem',Math.max(0,Math.floor((r.stats[5]-10)/2)),lv('Algoz'),'',{cost:'prestsmite',attempt:true})"],
["add('Manobra com dano',0,0,'1d'+(l>=18?12:l>=10?10:8))","add('Manobra com dano',0,0,'1d'+(l>=18?12:l>=10?10:8),{cost:'superiority'})"],
['const dice=[],lines=[]','const dice=[],lines=[],costs=[]'],
["if(e.doubleThreat)doubleThreat=true","if(e.cost)costs.push(e)\n if(e.doubleThreat)doubleThreat=true"],
["return {hit,damage,doubleThreat,dice,lines}", "return {hit,damage,doubleThreat,dice,lines,costs}"],
["return {effects,resolve,formula}",`function spend(f,resources,costs,hit){
 const used=db.json(f.poolSpent)
 const notes=[]
 for(const e of costs){
 const item=resources.find(x=>x.key===e.cost)
 const spent=Number(used[e.cost]||0)
 if(!item||!Number.isInteger(spent)||spent<0||spent>=item.max)throw Error('Sem usos disponíveis · '+e.name)
 if(hit||e.attempt){
 used[e.cost]=spent+1
 notes.push(e.name+' · restam '+(item.max-spent-1)+' de '+item.max)
 }
 }
 f.poolSpent=JSON.stringify(used)
 return notes
 }
 return {effects,resolve,formula,spend}`]
])
patch('adventure.cjs',[
["const info={dc:target.ac,defense:true,breakdown:extraEffects.lines.join(' · ')}",`if(extraEffects.costs?.length){
 const resources=require('./progression').summary(c.fields,require('./rules').calc(c.fields,c.role)).resources
 extraEffects.lines.push(...situ.spend(c.fields,resources,extraEffects.costs,hit))
 }
 const info={dc:target.ac,defense:true,breakdown:extraEffects.lines.join(' · ')}`]
])
patch('studio.js',[["Desconte usos limitados na aba Regras.","A manobra gasta um dado ao acertar. Destruir o bem gasta um uso na tentativa."]])
patch('test.cjs',[
['const map=await gm(q',`const hero5=(await gm(q,{action:'save',name:'Tess',role:'Guerreiro',fields:{auto:'on',edition:'5e',level:5,subclass:'Mestre de Batalha'}})).party.at(-1)
const swing={action:'attack',id:hero5.id,target:caster.id,effects:['Manobra com dano'],count:1,sides:8,bonus:8,extra:3,factor:1}
await gm(q,{...swing,effects:['Frenesi']},400)
const strike=await gm(q,swing)
assert.match(strike.log.at(-1)[5].breakdown,/Manobra com dano/)
const spent=JSON.parse(strike.party.at(-1).fields.poolSpent)
assert.equal(spent.superiority||0,strike.log.at(-1)[5].damage?1:0)
const map=await gm(q`]
])
fs.appendFileSync('test-levels.cjs',`
const pool=[{key:'superiority',max:1}],cost=[{cost:'superiority',name:'Manobra'}],sheet={}
assert.equal(situ.spend(sheet,pool,cost,false).length,0)
assert.equal(situ.spend(sheet,pool,cost,true).length,1)
assert.throws(()=>situ.spend(sheet,pool,cost,true))
console.log('Consumo condicional e limite de usos OK')
`)
