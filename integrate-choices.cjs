const fs=require('fs')
function edit(f,pairs){
 let s=fs.readFileSync(f,'utf8').replaceAll('\r','')
 for(const [a,b] of pairs){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(f,s)
}
edit('server.cjs',[['const mappings={',"const mappings={'/requirements.js':'requirements.js','/specialties.js':'specialties.js',"]])
edit('index.html',[['<script src="/benefits.js">','<script src="/requirements.js"></script><script src="/specialties.js"></script><script src="/benefits.js">']])
edit('benefits.js',[
["function check(f,key,r){\n const ed=f.edition,has=k=>db.active(f).includes(k)",`const reqs=typeof module!=='undefined'?require('./requirements'):Requirements
 const choicesEngine=typeof module!=='undefined'?require('./specialties'):Specialties
 function check(f,key,r){return reqs.check(f,key,r,basic)}
 function basic(f,key,r,has){
 const ed=f.edition`],
["return result\n }", "choicesEngine.apply(f,r,result)\n return result\n }"]
])
edit('rules.js',[
["const activeFeats=options.active(f)", "let activeFeats=options.active(f)"],
["const benefits=effects.build(f,{classes,first,n,prof,bab,stats,casters,unarmored:ac-acBonus})",`const context={classes,first,n,prof,bab,stats,casters,prestige,unarmored:ac-acBonus}
 activeFeats=activeFeats.filter(k=>!effects.check(f,k,context))
 const benefits=effects.build(f,context)`]
])
edit('sheet-rules.js',[["if(r.benefits.save>=0)saves.push(r.benefits.save)","if(r.benefits.save>=0)saves.push(r.benefits.save)\n if(r.benefits.stoneSave===2)saves.push(2)"]])
edit('situational.js',[
["const feats=db.active(f)","const feats=r.activeFeats"],
["if(path('Patrulheiro')==='Caçador')", "if(path('Patrulheiro')==='Caçador'&&r.benefits.groups.some(g=>g.key==='prey'&&g.selected.includes('Matador de Colossos')))"],
["if(path('Guerreiro')==='Mestre de Batalha'){", "if(path('Guerreiro')==='Mestre de Batalha'&&r.benefits.groups.some(g=>g.key==='moves'&&g.selected.some(x=>x.startsWith('Ataque ')&&x!=='Ataque de precisão'||x==='Contra-ataque'||x==='Finta'))){"],
["if(has('Mestre de Armas Grandes')", "if(r.benefits.affinity)add('Afinidade · '+r.benefits.affinity,0,Math.floor((r.stats[5]-10)/2))\n if(has('Mestre de Armas Grandes')"]
])
edit('catalog-ui.js',[
["const info=ui.desc(panel,'')",`const decisions=ui.el(panel,'div')
 const trainings=detailsBox(panel,'Treinamentos adicionais comprovados na ficha')
 ui.desc(trainings,'Marque apenas os requisitos recebidos por uma fonte que a ficha não detectou.')
 const boxes=Requirements.flags.map(k=>[k,ui.input(trainings,k,'','checkbox')])
 vals.training=document.createElement('input')
 vals.decisions=document.createElement('input')
 let decisionKey=''
 for(const [,box] of boxes)box.oninput=e=>{
 e.stopPropagation();vals.training.value=boxes.filter(([,b])=>b.checked).map(([k])=>k).join('|');update()
 }
 function drawChoices(r){
 for(const [k,b] of boxes)b.checked=Options.split(vals.training.value).includes(k)
 const groups=r?.benefits.groups||[],key=JSON.stringify(groups)
 if(key===decisionKey)return
 decisionKey=key;decisions.replaceChildren()
 for(const g of groups){
 const section=detailsBox(decisions,g.job+' · '+g.label+' · '+g.selected.length+'/'+g.max,g.selected.length<g.max)
 const line=ui.row(section)
 for(const item of g.allowed){
 const active=g.selected.includes(item)
 const b=button(line,(active?'✓ ':'')+item,()=>{
 const data=Options.json(vals.decisions.value)
 data[g.id]=active?g.selected.filter(x=>x!==item):g.max===1?[item]:[...g.selected,item]
 const raw=JSON.stringify(data)
 if(raw.length>3900)return alert('Limite de escolhas da ficha atingido.')
 vals.decisions.value=raw;update()
 })
 b.disabled=!active&&g.max>1&&g.selected.length>=g.max
 }
 }
 }
 const info=ui.desc(panel,'')`],
["current=r;prView()", "current=r;drawChoices(r);prView()"],
["(Options.active(f).includes(key)?'✓ ':", "(current.activeFeats.includes(key)?'✓ ':Benefits.check(f,key,current)?'Exige '+Benefits.check(f,key,current)+' · ':"]
])
edit('test.cjs',[[ "level:5,subclass:'Mestre de Batalha'", "level:5,subclass:'Mestre de Batalha',decisions:JSON.stringify({'5e:Guerreiro:Mestre de Batalha:moves':['Ataque ameaçador']})"]])
edit('requirements.js',[[ "['Atirador Aguçado','Especialista em Bestas','Perfurador'].slice(0,2)", "['Atirador Aguçado','Especialista em Bestas']" ]])

