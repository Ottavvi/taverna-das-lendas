const fs=require('fs')
function edit(f,pairs){
 let s=fs.readFileSync(f,'utf8').replaceAll('\r','')
 for(const [a,b] of pairs){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(f,s)
}
edit('server.cjs',[["const mappings={","const mappings={'/entry.js':'entry.js',"]])
edit('index.html',[['<script src="/rules.js">','<script src="/entry.js"></script><script src="/rules.js">']])
edit('sheet-rules.js',[["'Atuação','Abrir Fechaduras'", "'Conhecimento (arcano)','Conhecimento (religião)','Atuação','Abrir Fechaduras'"]])
edit('catalog-ui.js',[
["const help=ui.desc(pr,'')", "const help=ui.desc(pr,'')\n const review=ui.desc(pr,'')"],
["current=r;drawChoices(r);prView();",`current=r;drawChoices(r);prView();review.textContent=''
 if(r&&edition.value==='3.5'&&vals.prestige.value){
 const f=ui.data()
 const before=Rules.calc({...f,level:r.n-Number(f.prestigeLevel||0),prestigeLevel:0},r.first)
 review.textContent=EntryReview.review(f,before).join(' · ')
 }
 `]
])
edit('specialties.js',[
["return {apply,match}",`function defense(f,r,type,manual){
 if(!type||f.edition==='3.5')return manual
 const resist=r.benefits.resistances.includes(type)
 if(!resist||manual===0)return manual
 return manual===2?1:.5
 }
 return {apply,match,defense}`]
])
edit('studio.js',[
["const conditional=detailsBox(attack",`const damageType=third?null:ui.select(g,'Tipo de dano',[['','Manual'],'Fogo','Frio','Ácido','Elétrico','Veneno','Trovejante','Radiante','Psíquico','Átrofico','Contundente','Perfurante','Cortante','Força'])
 if(!third)ui.desc(attack,'Ao informar o tipo, a resistência registrada do alvo entra no cálculo do mestre. Use Manual para danos mistos.')
 const conditional=detailsBox(attack`],
["dispatch('attack',{effects:", "dispatch('attack',{damageType:damageType?.value,effects:"]
])
edit('adventure.cjs',[
["const factor=Number(a.factor);must([0,.5,1,2].includes(factor),'Ajuste inválido')",`let factor=Number(a.factor);must([0,.5,1,2].includes(factor),'Ajuste inválido')
 if(!legacy&&gm&&typeof a.damageType==='string'&&a.damageType&&target.fields?.auto==='on'&&target.fields.edition===s.edition){
 const defender=require('./rules').calc(target.fields,target.role)
 factor=require('./specialties').defense(target.fields,defender,a.damageType,factor)
 if(defender.benefits.resistances.includes(a.damageType))info.breakdown+=(info.breakdown?' · ':'')+'Resistência · '+a.damageType
 }`]
])
edit('aid.js',[
["const n=lv('Bardo'),list=[]",`let ranks={}
 try{ranks=JSON.parse(f.ranks35||'{}')||{}}catch{}
 const n=lv('Bardo'),list=[]`],
["JSON.parse(f.ranks35||'{}')?.['Atuação']", "ranks?.['Atuação']"]
])
edit('pools.js',[["vals.poolSpent.value=JSON.stringify(used)", "vals.poolSpent.value=JSON.stringify({...state(),...used})"]])

