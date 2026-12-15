const fs=require('fs')
function edit(f,changes){
 let s=fs.readFileSync(f,'utf8').replaceAll('\r','')
 for(const [a,b] of changes){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(f,s)
}
edit('server.cjs',[['const mappings={',"const mappings={'/situational.js':'situational.js',"]])
edit('index.html',[['<script src="/rules.js">','<script src="/situational.js"></script><script src="/rules.js">']])
edit('studio.js',[
["const derivedActions=ui.row(body)", "const derivedActions=ui.row(body)\n let effectsUI=()=>{}"],
["const classCrit=third?",`const conditional=detailsBox(attack,'Efeitos da ficha',true)
 let toggles=[],penalty,twoHanded
 effectsUI=(f,r)=>{
 conditional.replaceChildren();toggles=[];penalty=twoHanded=null
 const available=r?Situational.effects(f,r):[]
 conditional.hidden=!available.length
 if(available.length)ui.desc(conditional,'Marque os efeitos aplicáveis a este ataque. Desconte usos limitados na aba Regras.')
 for(const e of available){
 const input=ui.input(conditional,[e.name,e.hit?'ataque '+signed(e.hit):'',e.damage?'dano '+signed(e.damage):'',e.dice].filter(Boolean).join(' · '),'','checkbox')
 toggles.push([input,e.name])
 if(e.power){penalty=ui.input(conditional,'Penalidade de 1 a '+e.power,1,'number');twoHanded=ui.input(conditional,'Bônus dobrado elegível','','checkbox')}
 }
 }
 const classCrit=third?`],
["dispatch('attack',{classCrit:", "dispatch('attack',{effects:toggles.filter(([x])=>x.checked).map(([,k])=>k),penalty:penalty?.value,twoHanded:twoHanded?.checked,classCrit:"],
["derivedActions.replaceChildren()", "derivedActions.replaceChildren();effectsUI()"],
["const f=c.fields,r=Rules.calc(f,c.role)", "const f=c.fields,r=Rules.calc(f,c.role);effectsUI(f,r)"]
])
edit('adventure.cjs',[
["const legacy=s.edition==='3.5',bonus=int(a.bonus,-99,99)",`const legacy=s.edition==='3.5',situ=require('./situational.js')
 const extraEffects={hit:0,damage:0,dice:[],lines:[]}
 if(a.effects?.length){
 must(Array.isArray(a.effects)&&a.effects.length<=30&&c.fields?.edition===s.edition&&c.fields.auto==='on','Reabra o combate e confira os efeitos.')
 Object.assign(extraEffects,situ.resolve(c.fields,require('./rules').calc(c.fields,c.role),a))
 }
 const bonus=int(a.bonus,-99,99)+extraEffects.hit`],
["const info={dc:target.ac,defense:true}", "const info={dc:target.ac,defense:true,breakdown:extraEffects.lines.join(' · ')}"],
["if(legacy&&hit&&face>=int(a.threat??20,2,20)){", "const threshold=legacy?int(a.threat??20,2,20):20\n if(legacy&&hit&&face>=(extraEffects.doubleThreat?Math.max(2,21-2*(21-threshold)):threshold)){"],
["const count=int(a.count,1,10)*times,sides=int(a.sides,2,100),extra=int(a.extra,-99,99)*(legacy?times:1)", "const count=int(a.count,1,10),sides=int(a.sides,2,100),extra=int(a.extra,-99,99)"],
["const damage=roll(count+'d'+sides+(extra>0?'+'+extra:extra||''),die)", "const damage=roll(situ.formula(count,sides,extra,extraEffects,times,legacy),die)"],
["info.breakdown='Teste de concentração CD '", "info.breakdown+=(info.breakdown?' · ':'')+'Teste de concentração CD '"]
])
fs.appendFileSync('test-levels.cjs',`
const situ=require('./situational')
const rr=rules.calc({...assassin,ruleFeats:'Ataque Poderoso',a0:16},'Ladino')
const eff=situ.resolve({...assassin,ruleFeats:'Ataque Poderoso'},rr,{effects:['Ataque Poderoso','Ataque furtivo'],penalty:2,twoHanded:true})
assert.equal(eff.hit,-2)
assert.equal(situ.formula(1,8,3,eff,2,true),'2d8+7d6+14')
assert.equal(situ.formula(1,8,3,eff,2,false),'2d8+14d6+7')
assert.throws(()=>situ.resolve(assassin,rr,{effects:['Frenesi']}))
console.log('Efeitos condicionais e multiplicadores OK')
`)
