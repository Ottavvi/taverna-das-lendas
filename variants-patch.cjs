const fs=require('fs')
function edit(f,pairs){
 let s=fs.readFileSync(f,'utf8').replaceAll('\r','')
 for(const [a,b] of pairs){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(f,s)
}
edit('requirements.js',[["opts.active(f).includes(k)&&!check(f,k,r,basic,trail)", "opts.active(f).some(x=>opts.base(x)===k)&&!check(f,k,r,basic,trail)"]])
edit('options.js',[["function nextCopy(items,key){",`function variant(k){return ['Foco em Arma','Foco em Arma Maior','Especialização em Arma','Especialização em Arma Maior','Crítico Aprimorado','Recarga Rápida','Usar Arma Exótica','Usar Arma Comum','Domínio de Magia'].includes(base(k))}
 function nextCopy(items,key){`],['return {base,repeatable','return {variant,base,repeatable']])
edit('catalog-ui.js',[
["vals.featScores=document.createElement('input')", "vals.featScores=document.createElement('input');vals.variants=document.createElement('input')"],
["delete levels[key];", "const variants=Options.json(vals.variants.value);delete variants[key];vals.variants.value=JSON.stringify(variants)\n delete levels[key];"],
["button(selected,'Ajustar '+key",`if(ed==='3.5'&&Options.variant(key)){
 const map=Options.json(vals.variants.value)
 button(selected,map[key]||'Definir especialidade',()=>{
 const {body,d}=ui.dialog('Especialidade · '+key)
 const text=ui.input(body,'Nome na ficha',map[key]||'');text.maxLength=48
 ui.desc(body,'Use o mesmo nome nos talentos relacionados. Uma segunda escolha do mesmo talento deve ter nome diferente.')
 ui.action(body,'Registrar',()=>{
 const v=text.value.trim()
 if(!v||items.some(k=>k!==key&&Options.base(k)===Options.base(key)&&Rules.norm(map[k])===Rules.norm(v)))throw Error('Informe uma especialidade distinta.')
 map[key]=v
 if(JSON.stringify(map).length>3900)throw Error('Limite de escolhas atingido.')
 vals.variants.value=JSON.stringify(map);d.close();update()
 })
 })
 }
 button(selected,'Ajustar '+key`]
])
edit('sheet-rules.js',[[ "vals.ruleFeats.value='';vals.paths", "vals.ruleFeats.value='';vals.variants.value='';vals.paths"]])
const src=fs.readFileSync('situational.js','utf8').replaceAll('\r','')
edit('situational.js',[
[src.slice(src.indexOf(" if(has('Foco em Arma'))"),src.indexOf(" if(has('Ataque Poderoso')")),` const variants=db.json(f.variants)
 const norm=s=>String(s||'').trim().toLocaleLowerCase('pt-BR')
 const requires={'Foco em Arma Maior':['Foco em Arma'],'Especialização em Arma':['Foco em Arma'],'Especialização em Arma Maior':['Especialização em Arma','Foco em Arma Maior']}
 for(const k of feats){
 const key=db.base(k),tag=norm(variants[k])
 const values={'Foco em Arma':[1,0],'Foco em Arma Maior':[1,0],'Especialização em Arma':[0,2],'Especialização em Arma Maior':[0,2],'Crítico Aprimorado':[0,0]}
 if(!Object.hasOwn(values,key))continue
 if(!tag&&(k!==key||feats.some(x=>x!==k&&db.base(x)===key)))continue
 if(!(requires[key]||[]).every(pre=>feats.some(x=>db.base(x)===pre&&norm(variants[x])===tag)))continue
 add(key+(tag?' · '+variants[k]:''),...values[key], '',{variant:tag,group:key,doubleThreat:key==='Crítico Aprimorado'})
 }
`],
["const dice=[],lines=[],costs=[]","const dice=[],lines=[],costs=[],groups=new Set(),variants=new Set()"],
["let atk=e.hit,dmg=e.damage",`if(e.variant)variants.add(e.variant)
 if(e.group&&groups.has(e.group)||variants.size>1)throw Error('Escolha efeitos de uma única especialidade.')
 if(e.group)groups.add(e.group)
 let atk=e.hit,dmg=e.damage`]
])
edit('rounds.cjs',[["const order=[...s.party]", "const order=[...s.party]"]])
edit('adventure.cjs',[
["if(!legacy&&applied&&!info.waiting&&target.fields?.spells3)info.breakdown+=(info.breakdown?' · ':'')+'Teste de concentração CD '+Math.max(10,Math.floor(applied/2))", "if(!legacy&&applied&&!info.waiting&&target.fields?.spells3)info.breakdown+=(info.breakdown?' · ':'')+'Teste de concentração CD '+Math.min(s.edition==='2024'?30:Infinity,Math.max(10,Math.floor(applied/2)))"],
["if(a.opportunity)turns.opportunity(s,c)","if(a.opportunity){must(c!==target,'Escolha outro alvo.');turns.opportunity(s,c)}"]
])
fs.appendFileSync('test-rounds.cjs',`
const situ=require('./situational'),spec={edition:'3.5',level:10,ruleFeats:'Foco em Arma|Foco em Arma · #2|Especialização em Arma',variants:JSON.stringify({'Foco em Arma':'Sol','Foco em Arma · #2':'Lua','Especialização em Arma':'Sol'})}
const dr=r.calc(spec,'Guerreiro')
assert.throws(()=>situ.resolve(spec,dr,{effects:['Foco em Arma · Sol','Foco em Arma · Lua']}))
const combo=situ.resolve(spec,dr,{effects:['Foco em Arma · Sol','Especialização em Arma · Sol']})
assert.equal(combo.hit,1);assert.equal(combo.damage,2)
console.log('Especialidades compatíveis e exclusão de duplicatas OK')
`)
