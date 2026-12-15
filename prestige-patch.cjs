const fs=require('fs')
function edit(f,changes){
 let s=fs.readFileSync(f,'utf8').replaceAll('\r','')
 for(const [a,b] of changes){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(f,s)
}
edit('server.cjs',[['const mappings={',"const mappings={'/prestige.js':'prestige.js',"]])
edit('index.html',[['<script src="/rules.js">','<script src="/prestige.js"></script><script src="/rules.js">']])
edit('rules.js',[
['const options=',"const prestigeLib=typeof module!=='undefined'?require('./prestige'):Prestige\n const options="],
['const base=n-list.reduce', 'prestigeLib.append(f,list)\n const base=n-list.reduce'],
['const [str,dex,con,int,wis,cha]', 'const prestige=prestigeLib.resolve(f,classes,stats)\n const [str,dex,con,int,wis,cha]'],
['const def=lib[job],hd', 'const def=lib[job]||prestigeLib.db[job],hd'],
["const row=tables[job].split(' ')[lv-1]","const row=(tables[job]||prestigeLib.tables[job]).split(' ')[lv-1+(prestige.spells[job]||0)]"],
['const grace=classes', 'prestige.saves.forEach((v,i)=>saves[i]+=v)\n const grace=classes'],
['ac+=benefits.ac;', "benefits.resources.push(...prestige.resources);benefits.lines.push(...prestige.lines)\n ac+=benefits.ac+prestige.ac;"],
['const init=benefits.init','const init=prestige.init+benefits.init'],
['return {benefits,n,first', 'return {prestige,benefits,n,first']
])
edit('progression.js',[
['const touch=10+dex','const touch=r.prestige.touch+10+dex'],
['const flat=r.ac-(barb>=2||rogue>=4?0:Math.max(0,dex))',"const flat=r.ac-(barb>=2||rogue>=4||level('Assassino')>=2||level('Anão Defensor')>=2||level('Dançarino das Sombras')>=2?0:Math.max(0,dex)+r.prestige.touch)"],
['sneak:Math.ceil(rogue/2)','sneak:r.prestige.sneak+Math.ceil(rogue/2)']
])
edit('sheet-rules.js',[
["Rules.mod(+vals['a'+v[0]].value)","Rules.mod(recent&&vals.auto.value==='on'?recent.stats[v[0]]:+vals['a'+v[0]].value)"],
["vals.prestige.value='';vals.originApplied","vals.prestige.value='';vals.prestigeLevel.value=0;vals.originApplied"]
])
edit('catalog-ui.js',[
["const active=()=>Options.split",`const pr=detailsBox(panel,'Prestígio · D&D 3.5',true)
 const controls=ui.cols(pr)
 vals.prestige=ui.select(controls,'Classe de prestígio',[['','Nenhuma'],...Options.prestige])
 vals.prestige.defaultValue=''
 const amount=field(controls,'prestigeLevel','Níveis de prestígio','number',0)
 amount.min=0
 vals.arcJob=ui.select(controls,'Progressão de magia',[['','Primeira compatível'],'Mago','Feiticeiro','Bardo','Clérigo','Druida','Paladino','Patrulheiro'])
 vals.divJob=ui.select(controls,'Progressão divina',[['','Primeira compatível'],'Clérigo','Druida','Paladino','Patrulheiro'])
 vals.duelReady=ui.select(controls,'Duelista · condições de defesa e graça',[['','Inativas'],['sim','Ativas']])
 for(const key of ['arcJob','divJob','duelReady'])vals[key].defaultValue=''
 const help=ui.desc(pr,'')
 vals.prestige.addEventListener('input',()=>{amount.value=0;vals.arcJob.value=vals.divJob.value=vals.duelReady.value=''})
 function prView(){
 pr.hidden=edition.value!=='3.5'
 const job=vals.prestige.value,def=Prestige.db[job],type=def?.[6]
 amount.max=def?.[5]||0
 amount.parentElement.hidden=!def
 vals.arcJob.parentElement.hidden=!type
 vals.divJob.parentElement.hidden=type!=='both'
 vals.duelReady.parentElement.hidden=job!=='Duelista'
 help.textContent='Os níveis de prestígio fazem parte do total. Mantenha pelo menos um nível na classe base. Confira os requisitos de entrada com o mestre.'+(def?' Limite da classe · '+def[5]:'')
 }
 const active=()=>Options.split`],
['current=r;featuresFor(r);metamagic()', 'current=r;prView();featuresFor(r);metamagic()'],
[`if(ed==='3.5'){
 const prestige=ui.select(paths,'Prestígio · registro manual',[['','Nenhuma'],...Options.prestige],vals.prestige.value)
 prestige.onchange=()=>{vals.prestige.value=prestige.value;update()}
 }`, '']
])
