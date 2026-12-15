const fs=require('fs')
function edit(f,pairs){
 let s=fs.readFileSync(f,'utf8').replaceAll('\r','')
 for(const [a,b] of pairs){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(f,s)
}
edit('options.js',[
["function abilities(ed,key){",`function base(key){return key.replace(/ · #\\d+$/,'')}
 function repeatable(ed,key){
 const name=base(key)
 if(ed==='2024')return ['Aprimoramento de Atributo','Adepto Elemental','Iniciado em Magia','Habilidoso'].includes(name)
 if(ed==='5e')return name==='Adepto Elemental'
 return ed==='3.5'&&['Vitalidade','Expulsão Adicional','Foco em Perícia','Foco em Magia','Foco em Magia Maior','Foco em Arma','Foco em Arma Maior','Especialização em Arma','Especialização em Arma Maior','Crítico Aprimorado','Recarga Rápida','Usar Arma Exótica','Usar Arma Comum','Domínio de Magia'].includes(name)
 }
 function nextCopy(items,key){
 const name=base(key)
 if(!items.includes(name))return name
 let n=2
 while(items.includes(name+' · #'+n))n++
 return name+' · #'+n
 }
 function abilities(ed,key){
 key=base(key)`],
['const custom=Number(json(f.featLevels)[key])','const custom=Number(json(f.featLevels)[key]);key=base(key)'],
['return {active,acquired','return {base,repeatable,nextCopy,active,acquired']
])
edit('benefits.js',[
['function check(f,key,r){return reqs.check(f,key,r,basic)}',`function check(f,key,r){
 if(db.base(key)!==key&&!db.repeatable(f.edition,key))return 'Opção não repetível'
 return reqs.check(f,db.base(key),r,basic)
 }`],
["if(key==='Iniciado em Magia')add('initiate','Magia de iniciado',1)", "if(db.base(key)==='Iniciado em Magia')add('initiate'+key.slice(17),key,1)"],
["if(key==='Foco em Perícia'&&f.focusSkill)", "if(key==='Foco em Perícia'&&f.focusSkill)"]
])
edit('rules.js',[["feat('Vitalidade')?3:0","third?3*activeFeats.filter(k=>options.base(k)==='Vitalidade').length:0"]])
edit('catalog-ui.js',[
["b=key==='Aprimoramento de Atributo'?", "b=Options.base(key)==='Aprimoramento de Atributo'?"],
["const levels=Options.json(vals.featLevels.value)\n delete levels[key]",`const levels=Options.json(vals.featLevels.value)
 const decisions=Options.json(vals.decisions.value)
 for(const id of Object.keys(decisions))if(id.startsWith(edition.value+':'+key+':'))delete decisions[id]
 vals.decisions.value=JSON.stringify(decisions)
 const modifiers=Options.json(vals.modifiers.value);delete modifiers[edition.value+':'+key];vals.modifiers.value=JSON.stringify(modifiers)
 delete levels[key]`],
["const query=Rules.norm(search.value)",`for(const name of new Set(items.map(Options.base))){
 if(!Options.repeatable(ed,name))continue
 const add=button(selected,'+ Repetir '+name,()=>{
 const key=Options.nextCopy(items,name)
 if(vals.ruleFeats.value.length+key.length>3900)return alert('Limite da ficha atingido.')
 change(key)
 })
 const max=name==='Adepto Elemental'?5:name==='Iniciado em Magia'?3:20
 add.disabled=items.filter(k=>Options.base(k)===name).length>=max||!!Benefits.check(f,name,current)
 }
 const query=Rules.norm(search.value)`]
])
edit('specialties.js',[
['if(active.includes(\'Foco em Magia\')){',`const schools=[]
 for(const key of active.filter(x=>opts.base(x)==='Foco em Magia')){`],
["const school=choice('Foco em Magia','school','Escola',opts.list('3.5','Mago'))[0]", "const school=choice(key,'school','Escola',opts.list('3.5','Mago').filter(x=>!schools.includes(x)))[0]"],
["if(school)b.lines.push(school+' · CD +'+(active.includes('Foco em Magia Maior')?2:1))\n }",`if(school)schools.push(school)
 }
 const greater=[]
 for(const key of active.filter(x=>opts.base(x)==='Foco em Magia Maior')){
 const name=choice(key,'school','Escola aprimorada',schools.filter(x=>!greater.includes(x)))[0]
 if(name)greater.push(name)
 }
 for(const school of schools)b.lines.push(school+' · CD +'+(greater.includes(school)?2:1))
 const skills35=Object.keys(opts.json(f.ranks35))
 const chosen=[f.focusSkill]
 for(const key of active.filter(x=>opts.base(x)==='Foco em Perícia'&&x!=='Foco em Perícia')){
 const name=choice(key,'skill','Perícia cadastrada',skills35.filter(x=>!chosen.includes(x)))[0]
 if(name){chosen.push(name);b.skills[name]=(b.skills[name]||0)+3}
 }`],
["name:'Expulsão adicional',max:4,", "name:'Expulsão adicional',max:4*active.filter(k=>opts.base(k)==='Expulsão Adicional').length,"],
["if(active.includes('Expulsão Adicional'))", "if(active.some(k=>opts.base(k)==='Expulsão Adicional'))"],
["if(active.includes('Habilidoso'))skill('Habilidoso','trained','Perícias',3)",`const trained=[]
 for(const key of active.filter(x=>opts.base(x)==='Habilidoso')){
 const available=skillNames.filter(name=>!trained.includes(name)&&!b.skillRanks[name])
 skill(key,'trained','Perícias',3,'grant',available)
 trained.push(...b.groups.at(-1).selected)
 }
 const sources=[]
 for(const key of active.filter(x=>opts.base(x)==='Iniciado em Magia')){
 const name=choice(key,'list','Lista de magia',(rev?['Clérigo','Druida','Mago']:['Bardo','Bruxo','Clérigo','Druida','Feiticeiro','Mago']).filter(x=>!sources.includes(x)))[0]
 if(name)sources.push(name)
 }`],
["if(active.includes('Adepto Elemental')){",`b.elements=[]
 for(const key of active.filter(x=>opts.base(x)==='Adepto Elemental')){`],
["const chosen=choice('Adepto Elemental','energy','Tipo de dano',['Ácido','Elétrico','Fogo','Frio','Trovejante'])[0]", "const chosen=choice(key,'energy','Tipo de dano',['Ácido','Elétrico','Fogo','Frio','Trovejante'].filter(x=>!b.elements.includes(x)))[0]"],
["if(chosen)b.elemental=chosen", "if(chosen)b.elements.push(chosen)"]
])

