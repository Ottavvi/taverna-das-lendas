const fs=require('fs')
function edit(f,changes){
 let s=fs.readFileSync(f,'utf8').replaceAll('\r','')
 for(const [a,b] of changes){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(f,s)
}
edit('options.js',[
['return {abilities,apply,categories',`function acquired(f,key){
 const custom=Number(json(f.featLevels)[key])
 const min=f.edition==='2024'?split(categories['2024']['Épico']).includes(key)?19:split(categories['2024'].Geral).includes(key)?4:1:1
 return Number.isInteger(custom)&&custom>=min&&custom<=20?custom:min
 }
 function active(f){return split(f.ruleFeats).filter(k=>Number(f.level||1)>=acquired(f,k))}
 function suspend(f){
 const previous=split(f.sleeping),next=[],changes=[0,0,0,0,0,0],scores=json(f.featScores)
 for(const key of split(f.ruleFeats)){
 const off=Number(f.level||1)<acquired(f,key)
 if(off)next.push(key)
 if(off===previous.includes(key)||!Array.isArray(scores[key]))continue
 scores[key].slice(0,6).forEach((v,i)=>{if(v===1||v===2)changes[i]+=(off?-v:v)})
 }
 return {next:next.join('|'),changes}
 }
 return {active,acquired,suspend,abilities,apply,categories`]
])
edit('catalog-ui.js',[
["'paths','modifiers','prestige'","'paths','modifiers','prestige','featLevels','sleeping'"],
["const enabled=active().filter","const enabled=Options.active(ui.data()).filter"],
["const next=Options.apply(attrs.map((_,i)=>Number(vals['a'+i].value)),data[key],points,cap)", "const off=Options.split(vals.sleeping.value).includes(key)\n const next=Options.apply(attrs.map((_,i)=>Number(vals['a'+i].value)),off?null:data[key],off?null:points,cap)"],
["const items=active()\n vals.ruleFeats",`const items=active()
 if(items.includes(key)){
 const levels=Options.json(vals.featLevels.value)
 delete levels[key];vals.featLevels.value=JSON.stringify(levels)
 vals.sleeping.value=Options.split(vals.sleeping.value).filter(t=>t!==key).join('|')
 }
 vals.ruleFeats`],
["const source=ui.select(body",`const learned=ui.input(body,'Nível de aquisição do talento',Options.acquired(ui.data(),key),'number')
 learned.min=Options.acquired({edition:edition.value},key);learned.max=20
 learned.parentElement.hidden=key.startsWith('sub:')
 const source=ui.select(body`],
["vals.modifiers.value=raw;d.close();update()",`if(!learned.parentElement.hidden){
 if(!learned.reportValidity())return
 const levels=Options.json(vals.featLevels.value)
 levels[key]=Number(learned.value)
 const txt=JSON.stringify(levels)
 if(txt.length>3950)throw Error('Limite de níveis por ficha atingido.')
 vals.featLevels.value=txt
 }
 vals.modifiers.value=raw;d.close();update()`],
["button(selected,'✓ '+key+' ×'", "button(selected,(Options.active(f).includes(key)?'✓ ':'Nível '+Options.acquired(f,key)+' · suspenso · ')+key+' ×'"]
])
edit('sheet-rules.js',[
["const f=read(),r=Rules.calc",`const delta=Options.suspend(ui.data())
 if(delta.changes.some(Boolean)){
 const scores=delta.changes.map((v,i)=>+vals['a'+i].value+v)
 if(scores.some(x=>x<1||x>30))throw Error('Confira os atributos antes de alterar o nível.')
 scores.forEach((v,i)=>vals['a'+i].value=v)
 drawGear()
 }
 vals.sleeping.value=delta.next
 const f=read(),r=Rules.calc`],
["if(!Array.isArray(points)||!Options.abilities", "if(!Options.active(f).includes(key)||!Array.isArray(points)||!Options.abilities"],
["for(const v of Object.values(Options.json(vals.featScores.value)))if(Array.isArray(v))","for(const [k,v] of Object.entries(Options.json(vals.featScores.value)))if(!Options.split(vals.sleeping.value).includes(k)&&Array.isArray(v))"],
["vals.featScores.value='';vals.ruleFeats", "vals.sleeping.value='';vals.featLevels.value='';vals.featScores.value='';vals.ruleFeats"]
])
edit('rules.js',[
["const feat=key=>String(f.ruleFeats||'').split('|').includes(key)", "const activeFeats=options.active(f)\n const feat=key=>activeFeats.includes(key)"],
["return {prestige,benefits,n,first", "return {activeFeats,prestige,benefits,n,first"]
])
edit('benefits.js',[
["has=k=>db.split(f.ruleFeats).includes(k)", "has=k=>db.active(f).includes(k)"],
["!db.split(f.ruleFeats).includes('Alerta')","!db.active(f).includes('Alerta')"],
["for(const key of db.split(f.ruleFeats))", "for(const key of db.active(f))"]
])
edit('situational.js',[['const feats=db.split(f.ruleFeats)','const feats=db.active(f)']])
for(const file of ['adventure.cjs','studio.js'])edit(file,[["String(f.ruleFeats).split('|').includes('Conjurador de Guerra')","r.activeFeats.includes('Conjurador de Guerra')"]])
fs.appendFileSync('test-levels.cjs',`
const timed={edition:'2024',level:3,ruleFeats:'Robusto|Durável',featLevels:JSON.stringify({Robusto:5}),featScores:JSON.stringify({'Durável':[0,0,1,0,0,0]})}
const down=o.suspend(timed)
assert.equal(down.changes[2],-1)
assert.equal(o.suspend({...timed,sleeping:down.next}).changes[2],0)
assert.equal(o.suspend({...timed,sleeping:down.next,level:5}).changes[2],1)
assert.equal(rules.calc(timed,'Guerreiro').hp,22)
assert.equal(rules.calc({...timed,level:5},'Guerreiro').hp,44)
console.log('Suspensão e reativação de talentos OK')
`)
