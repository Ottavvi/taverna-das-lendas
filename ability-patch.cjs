const fs=require('fs')
function edit(f,a,b){let s=fs.readFileSync(f,'utf8');if(!s.includes(a))throw Error(a);fs.writeFileSync(f,s.replace(a,()=>b))}
edit('options.js','return {categories,prestige',`function abilities(ed,key){
 if(ed==='3.5')return ''
 const shared={Ator:'5',Atleta:'01','Mente Afiada':'3','Durável':'2','Resiliente':'012345','Mestre de Armaduras Pesadas':'0','Observador':'34'}
 if(ed==='5e')return shared[key]||({'Linguista':'3','Brigão de Taverna':'02','Perito em Armaduras Leves':'01','Perito em Armaduras Médias':'01','Perito em Armaduras Pesadas':'0','Mestre de Armas':'01'})[key]||''
 if(split(categories[ed]['Épico']).includes(key))return '012345'
 if(!split(categories[ed].Geral).includes(key))return ''
 return ({'Conjurador de Guerra':'345','Furtivo':'1','Mestre de Armaduras Pesadas':'02','Atirador Aguçado':'1','Mestre de Armas Grandes':'0','Mestre de Escudos':'0','Duelista Defensivo':'1','Veloz':'12','Perfurador':'01','Chef':'24','Especialista em Bestas':'1','Esmagador':'02','Mestre de Armaduras Médias':'01','Especialista em Perícias':'012345','Tocado pelas Fadas':'345','Tocado pelas Sombras':'345','Adepto Elemental':'345','Líder Inspirador':'45','Atirador Mágico':'345','Conjurador Ritual':'345','Telecinético':'345','Telepático':'345','Aprimoramento de Atributo':'012345','Envenenador':'13','Combatente Montado':'014','Perito em Armaduras Pesadas':'02'})[key]||shared[key]||'01'
 }
 function apply(scores,old,values,cap){
 const next=scores.map((v,i)=>v-(old?.[i]||0)+(values?.[i]||0))
 if(next.some((v,i)=>!Number.isInteger(v)||v<1||v>30||values?.[i]&&v>cap))throw Error('Ajuste os atributos. Limite deste talento · '+cap+'.')
 return next
 }
 return {abilities,apply,categories,prestige`)
edit('catalog-ui.js','function change(key){',`vals.featScores=document.createElement('input')
 function assign(key,indices){
 const data=Options.json(vals.featScores.value)
 const points=attrs.map((_,i)=>indices.filter(n=>n===i).length)
 const cap=Options.split(Options.categories['2024']['Épico']).includes(key)?30:20
 const next=Options.apply(attrs.map((_,i)=>Number(vals['a'+i].value)),data[key],points,cap)
 if(indices.length)data[key]=points
 else delete data[key]
 vals.featScores.value=JSON.stringify(data)
 next.forEach((v,i)=>vals['a'+i].value=v)
 if(key==='Resiliente')vals.resilient.value=indices.length?String(indices[0]):''
 drawGear()
 }
 function pick(key){
 const ids=Options.abilities(edition.value,key)
 const {body,d}=ui.dialog('Aumento de atributo · '+key)
 ui.desc(body,'Escolha o atributo que recebe o bônus. Se ele já estiver incluído em uma ficha importada, mantenha os valores atuais.')
 const opts=[...ids].map(k=>[k,attrs[+k]])
 const a=ui.select(body,'+1',opts),b=key==='Aprimoramento de Atributo'?ui.select(body,'Segundo +1',opts):null
 const commit=indices=>{
 assign(key,indices)
 if(!active().includes(key))vals.ruleFeats.value=[...active(),key].join('|')
 d.close();update()
 }
 ui.action(body,'Aplicar aumento',()=>commit(b?[+a.value,+b.value]:[+a.value]))
 ui.action(body,'Sem bônus adicional',()=>commit([]))
 }
 function change(key){
 if(!active().includes(key)&&Options.abilities(edition.value,key))return pick(key)
 if(active().includes(key)&&Options.json(vals.featScores.value)[key])try{assign(key,[])}catch(e){return alert(e.message)}`)
edit('catalog-ui.js',"button(selected,'Ajustar '+key",`if(Options.abilities(ed,key))button(selected,'Atributo · '+key,()=>pick(key))
 button(selected,'Ajustar '+key`)
edit('catalog-ui.js',"vals.resilient.parentElement.hidden=",`vals.resilient.disabled=!!Options.json(vals.featScores.value).Resiliente
 vals.resilient.parentElement.hidden=`)
edit('sheet-rules.js',"vals.ruleFeats.value='';vals.paths",`for(const v of Object.values(Options.json(vals.featScores.value)))if(Array.isArray(v))v.forEach((n,i)=>{if(vals['a'+i]&&[1,2].includes(n))vals['a'+i].value=Math.max(1,+vals['a'+i].value-n)})
 vals.featScores.value='';vals.ruleFeats.value='';vals.paths`)
edit('sheet-rules.js',"if(!enabled){showOptions",`if(!enabled){showOptions`)
edit('sheet-rules.js','recent=r;showOptions(r)',`for(const [key,points] of Object.entries(Options.json(f.featScores))){
 if(!Array.isArray(points)||!Options.abilities(f.edition,key))continue
 const reason=Benefits.check(f,key,r)
 if(reason)throw Error(key+' exige '+reason+'. Remova o talento antes de reduzir o nível ou mudar a classe.')
 }
 recent=r;showOptions(r)`)
edit('sheet-rules.js',"if(reason)throw Error(key+", "if(reason){showOptions(r);recent=null;results.textContent=key+")
edit('sheet-rules.js',"ou mudar a classe.')","ou mudar a classe.';return}")
fs.appendFileSync('test-options.cjs',`
const base=[12,14,14,10,10,12],a=[0,0,1,0,0,0],b=[0,1,0,0,0,0]
const plus=o.apply(base,null,a,20)
assert.deepEqual(o.apply(plus,a,a,20),plus)
assert.deepEqual(o.apply(plus,a,null,20),base)
assert.deepEqual(o.apply(plus,a,b,20),[12,15,14,10,10,12])
assert.throws(()=>o.apply([20],null,[1],20))
`)
