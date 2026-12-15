const fs=require('fs')
function patch(file,pairs){
 let s=fs.readFileSync(file,'utf8').replaceAll('\r','')
 for(const [a,b] of pairs){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(file,s)
}
patch('options.js',[['Dedos Lé­pidos','Dedos Lépidos'],['Atuação Artística|Manter a Concentração|Magias em Combate','Dispensar Componentes|Ataque com Escudo Aprimorado|Expulsão Aprimorada|Aptidão Mágica|Domínio de Magia'],['Especialista em Perícias (Habilidoso)','Habilidoso']])
patch('server.cjs',[['const mappings={',"const mappings={'/options.js':'options.js','/benefits.js':'benefits.js','/catalog-ui.js':'catalog-ui.js',"]])
patch('index.html',[
['<script src="/rules.js">','<script src="/options.js"></script><script src="/benefits.js"></script><script src="/catalog-ui.js"></script><script src="/rules.js">'],
['let passive=10,jack=0','let passive=10,jack=0'],
['jack=Progression.summary(f,Rules.calc(f,sheet.elements.role.value)).checks', 'const calculated=Rules.calc(f,sheet.elements.role.value);jack=Progression.summary(f,calculated).checks;passive+=calculated.benefits.passive']
])
patch('rules.js',[
['const modern={',`const options=typeof module!=='undefined'?require('./options'):Options
 const effects=typeof module!=='undefined'?require('./benefits'):Benefits
 const modern={`],
["let hp=0,bab=0","let arcane=0,hp=0,bab=0"],
["if(job==='Bruxo'){pact=",`if(['Cavaleiro Arcano','Trapaceiro Arcano'].includes(options.path(f,job,lv,first))){
 arcane+=lv;casters.push({job,attr:3})
 }
 if(job==='Bruxo'){pact=`],
["const combined=classes.filter(t=>lib[t.job][3]!=null&&t.job!=='Bruxo'&&(rev||!['Paladino','Patrulheiro'].includes(t.job)||t.n>1)).length>1",`const combined=casters.filter(t=>t.job!=='Bruxo').length>1
 casterLevel+=(combined?Math.floor:Math.ceil)(arcane/3)`],
["const init=dex+",`const benefits=effects.build(f,{classes,first,n,prof,bab,stats,casters,unarmored:ac-acBonus})
 ac+=benefits.ac;hp+=benefits.hp
 const init=benefits.init+dex+`],
["extraAtk=Number(f.atkBonus","extraAtk=benefits.attack+Number(f.atkBonus"],
["return {n,first,classes","return {benefits,n,first,classes"],
["atk.map(x=>sign(x+dex))","atk.map(x=>sign(x+dex+benefits.range))"]
])
patch('progression.js',[
['const resources=[]','const resources=[...r.benefits.resources]'],
["if(c.job==='Clérigo'&&max&&i)",`if(c.job==='Mago'&&max&&r.benefits.lines.some(v=>v.includes('espaços de especialista')))add('school'+i,'Especialista · '+i+'º',1)
 if(c.job==='Clérigo'&&max&&i)`],
["return {resources,touch,flat,extra,", "return {resources,touch,flat,extra:r.benefits.extra?Math.max(2,extra):extra,"]
])
const original=fs.readFileSync('sheet-rules.js','utf8').replaceAll('\r','')
patch('sheet-rules.js',[
["const results=ui.el",`const showOptions=optionEditor(feats,choices,update)
 feats.className='optionCatalog'
 const results=ui.el`],
[original.slice(original.indexOf(' const active=vals.ruleFeats'),original.indexOf(' function applyOrigin')), ` jobs.replaceChildren()
 for(const j of Object.keys(modern()?Rules.modern:Rules.old))jobs.append(new Option(j,j))
 }
`],
["if(!enabled){xpInfo","if(!enabled){showOptions(null);xpInfo"],
["recent=r","recent=r;showOptions(r)"],
["recent=null;results.textContent=e.message","recent=null;showOptions(null);results.textContent=e.message"],
["vals.classSaves.value=clazz.slice(1,3).join(',')",`const saves=clazz.slice(1,3)
 if(r.benefits.save>=0)saves.push(r.benefits.save)
 vals.classSaves.value=saves.join(',')`],
["if(clazz[1]===i||clazz[2]===i)","if(saves.includes(i))"],
["'Acrobacia','Arte da Fuga'","'Abrir Fechaduras','Adestrar Animais','Falsificação','Acrobacia','Arte da Fuga'"],
["Math.floor(v[1])+(+v[2]||0)","Math.floor(v[1])+(+v[2]||0)+(recent?.benefits.skills[label]||0)"],
["vals.ruleFeats.value='';vals.originApplied","vals.ruleFeats.value='';vals.paths.value='';vals.subclass.value='';vals.prestige.value='';vals.originApplied"]
])
patch('wizard.js',[
["const updateClass=()=>{",`const sublist=ui.el(grid,'datalist');sublist.id='wizardPaths';sub.setAttribute('list',sublist.id)
 const suggest=()=>{sublist.replaceChildren(...Options.list(ed.value,job.value).map(k=>new Option(k,k)))}
 job.addEventListener('change',()=>{sub.value='';suggest()})
 ed.addEventListener('change',()=>{sub.value='';suggest()})
 const updateClass=()=>{suggest();`]
])
patch('adventure.cjs',[
["const hit=face===20||face!==1&&r.total>=target.ac",`const critMin=!legacy&&a.classCrit&&c.fields?.auto==='on'?require('./rules').calc(c.fields,c.role).benefits.crit:20
 const hit=face>=critMin||face!==1&&r.total>=target.ac`],
["let crit=face===20","let crit=face>=critMin"]
])
patch('studio.js',[
["const apply=ui.input(attack",`const classCrit=third?null:ui.input(attack,'Ataque elegível para crítico do Campeão','','checkbox')
 const apply=ui.input(attack`],
["dispatch('attack',{target:", "dispatch('attack',{classCrit:classCrit?.checked,target:"]
])
fs.appendFileSync('upgrade.css',`
.optionCatalog{grid-column:1/-1;display:grid;gap:10px;min-width:0}
.optionList{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(185px,100%),1fr));max-height:245px;overflow:auto;gap:6px;scrollbar-color:#967b4a #111820}
.optionList button{text-align:left;white-space:normal;padding:10px;line-height:1.35}
.optionCatalog h3{margin:0;color:var(--gold)}
`)
