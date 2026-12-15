const fs=require('fs')
function edit(f,pairs){
 let s=fs.readFileSync(f,'utf8').replaceAll('\r','')
 for(const [a,b] of pairs){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(f,s)
}
edit('benefits.js',[['choicesEngine.apply(f,r,result)','choicesEngine.apply(f,r,result,choices)']])
edit('specialties.js',[
["function apply(f,r,b){",`const rows=['Atletismo','Acrobacia|Furtividade|Prestidigitação','','Arcanismo|História|Investigação|Natureza|Religião','Adestrar animais|Intuição|Medicina|Percepção|Sobrevivência','Atuação|Enganação|Intimidação|Persuasão']
 const skillNames=rows.flatMap(opts.split)
 function apply(f,r,b,active){
 b.skillRanks={}
 const data=opts.json(f.decisions),rev=f.edition==='2024'
 function choice(job,key,label,allowed,max=1){
 const id=[f.edition,job,key].join(':')
 const selected=[...new Set(Array.isArray(data[id])?data[id]:[])].filter(x=>allowed.includes(x)).slice(0,max)
 b.groups.push({job,key,label,id,allowed,max,selected})
 return selected
 }
 function skill(job,key,label,n,kind='grant',allowed=skillNames){
 const eligible=kind==='expert'?allowed.filter(x=>b.skillRanks[x]===1):allowed
 for(const s of choice(job,key,label,eligible,n)){
 const base=b.skillRanks[s]||0
 b.skillRanks[s]=kind==='grant'?Math.max(base,1):kind==='expert'?2:Math.min(2,base+1)
 }
 }
 `],
["const txt=g.selected.join(', ')", "const txt=g.selected.join(', ')"],
["return {apply,match,defense}", "return {apply,match,defense,rows}"],
["function defense(f,r,type,manual){", "function defense(f,r,type,manual){"],
[`if(g.key==='beast'){
 const n=r.classes.find(t=>t.job===g.job).n
 b.lines.push('Companheiro · '+txt+' · '+(txt==='Céu'?4:5)*(n+1)+' PV · CA '+(13+r.prof))
 }
 }
 }`,`if(g.key==='beast'){
 const n=r.classes.find(t=>t.job===g.job).n
 b.lines.push('Companheiro · '+txt+' · '+(txt==='Céu'?4:5)*(n+1)+' PV · CA '+(13+r.prof))
 }
 }
 if(f.edition==='3.5'){
 if(active.includes('Foco em Magia')){
 const school=choice('Foco em Magia','school','Escola',opts.list('3.5','Mago'))[0]
 if(school)b.lines.push(school+' · CD +'+(active.includes('Foco em Magia Maior')?2:1))
 }
 if(active.includes('Penetração de Magia'))b.lines.push('Contra resistência à magia · +'+(active.includes('Penetração de Magia Maior')?4:2))
 if(active.includes('Liderança'))b.lines.push('Liderança base · '+(r.n+Math.floor((r.stats[5]-10)/2)))
 if(active.includes('Expulsão Adicional'))b.resources.push({key:'turnBonus',name:'Expulsão adicional',max:4,short:0})
 if(active.includes('Aumentar Invocação'))b.lines.push('Criaturas invocadas · FOR +4 e CON +4')
 if(active.includes('Domínio de Magia'))b.lines.push('Magias dominadas · '+Math.max(0,Math.floor((r.stats[3]-10)/2)))
 return
 }
 rows.forEach((s,i)=>opts.split(s).forEach((name,j)=>b.skillRanks[name]=Number(f['p'+i+j]||0)))
 const lv=job=>r.classes.find(x=>x.job===job)?.n||0
 if(active.includes('Habilidoso'))skill('Habilidoso','trained','Perícias',3)
 if(active.includes('Especialista em Perícias'))skill('Especialista em Perícias','trained','Proficiência',1)
 if(opts.path(f,'Bardo',lv('Bardo'),r.first)==='Conhecimento')skill('Bardo','lore','Conhecimento',3)
 if(active.includes('Mente Afiada')&&rev)skill('Mente Afiada','keen','Estudo',1,'upgrade',opts.split(rows[3]))
 if(active.includes('Observador')&&rev)skill('Observador','watch','Sentidos',1,'upgrade',['Percepção','Intuição','Investigação'])
 if(active.includes('Perícia')&&rev)for(const x of skillNames)b.skillRanks[x]=Math.max(1,b.skillRanks[x])
 if(active.includes('Especialista em Perícias'))skill('Especialista em Perícias','expert','Especialização',1,'expert')
 if(lv('Ladino'))skill('Ladino','expert','Especialização',lv('Ladino')>=6?4:2,'expert')
 if(lv('Bardo')>=(rev?2:3))skill('Bardo','expert','Especialização',lv('Bardo')>=(rev?9:10)?4:2,'expert')
 if(rev&&lv('Patrulheiro')>=2)skill('Patrulheiro','expert','Especialização',lv('Patrulheiro')>=9?3:1,'expert')
 if(rev&&lv('Mago')>=2)skill('Mago','expert','Erudito',1,'expert',opts.split(rows[3]).concat('Medicina'))
 if(rev&&active.includes('Perícia'))skill('Perícia','expert','Especialização',1,'expert')
 if(active.includes('Adepto Elemental')){
 const chosen=choice('Adepto Elemental','energy','Tipo de dano',['Ácido','Elétrico','Fogo','Frio','Trovejante'])[0]
 if(chosen)b.elemental=chosen
 }
 if(active.includes('Resistência à Energia'))b.resistances.push(...choice('Resistência à Energia','energy','Resistências',['Ácido','Elétrico','Fogo','Frio','Veneno','Trovejante','Átrofico','Radiante','Psíquico','Força'],2))
 if(active.includes('Combate às Cegas'))b.lines.push('Percepção às cegas · 3 m')
 if(active.includes('Velocidade'))b.lines.push('Deslocamento adicional · 9 m')
 if(active.includes('Mobilidade')||active.includes('Veloz'))b.lines.push('Deslocamento adicional · 3 m')
 if(active.includes('Mestre de Armaduras Médias')&&Number(f.dexCap)===2&&r.stats[1]>=16)b.ac++
 if(active.includes('Visão Verdadeira'))b.lines.push('Visão verdadeira · 18 m')
 }`]
])
edit('index.html',[
["tests.push({i,kind,el,b})","tests.push({i,kind,el,b,text})"],
["let passive=10,jack=0","let passive=10,jack=0,ranks={}"],
["passive+=calculated.benefits.passive","passive+=calculated.benefits.passive;ranks=calculated.benefits.skillRanks"],
["for(const {i,kind,el,b} of tests){\n const extra=kind==='skill'&&!+el.value?jack:0",`for(const {i,kind,el,b,text} of tests){
 const effective=kind==='skill'?ranks[text]??+el.value:+el.value
 const extra=kind==='skill'&&!effective?jack:0`],
["kind==='attr'?0:prof*+el.value","kind==='attr'?0:prof*effective"],
["kind!=='attr'&&+el.value?' · Proficiência '+prof+' × '+el.value","kind!=='attr'&&effective?' · Proficiência '+prof+' × '+effective"],
["if(el===vals.p43)passive+=m",`if(kind==='skill'&&effective>+el.value)b.textContent+=effective===2?' · Especialista':' · Proficiente'
 if(el===vals.p43)passive+=m`]
])

