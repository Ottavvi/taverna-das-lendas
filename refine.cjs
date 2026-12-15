const fs=require('fs')
function patch(file,pairs){
 let s=fs.readFileSync(file,'utf8')
 for(const [a,b] of pairs){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(file,s)
}
patch('wizard.js',[[ "ui.el(p,'h3',t.name+' · '+t.role+' '+t.fields.level)",`const preview=t.fields.auto==='on'?Rules.calc(t.fields,t.role):null
 ui.el(p,'h3',t.name+' · '+(preview?preview.classes.map(x=>x.job+' '+x.n).join(' + '):t.role+' '+t.fields.level))
 for(const warning of preview?.warnings||[])ui.desc(p,warning)`]])
patch('rules.js',[
["function calc(f,role){",`function threshold(edition,n){
 return edition==='3.5'?500*n*(n-1):[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000][n-1]
 }
 function calc(f,role){`],
["xp:third?500*n*(n-1):[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000][n-1]", "xp:threshold(f.edition,n),next:n<20?threshold(f.edition,n+1):null"],
["return {modern,old", "return {threshold,modern,old"],
["(!third&&classes.some(t=>t.job==='Bardo'&&t.n>=2)&&!(rev&&feat('Alerta'))&&!rev?", "(!third&&!rev&&classes.some(t=>t.job==='Bardo'&&t.n>=2)?"],
["const fort=feat('Robusto')?n*2:feat('Vitalidade')?3:0",`const fort=(feat('Robusto')?n*2:feat('Vitalidade')?3:0)+(!third&&((rev&&race==='anao')||(!rev&&race==='anao da colina'))?n:0)`],
["if(third)warnings.push",`if(!third&&feat('Conjurador de Guerra')&&(!casters.length||rev&&n<4))warnings.push('Conjurador de Guerra exige conjuração e, em 2024, nível 4.')
 if(third&&feat('Ataque Poderoso')&&stats[0]<13)warnings.push('Ataque Poderoso exige Força 13.')
 if(third)warnings.push`]
])
patch('progression.js',[
["checks:bard>=(rev?1:2)?", "checks:bard>=2?"],
["function summary(f,r){",`function skillCost(data){
 return Object.values(data).reduce((sum,v)=>sum+(Array.isArray(v)?Number(v[1])*(v[3]?1:2):0),0)
 }
 function summary(f,r){`],
["return {origin,summary,restore}", "return {origin,summary,restore,skillCost}"]])
patch('sheet-rules.js',[
["const deflect=field",`const xpInfo=ui.desc(panel,'')
 const deflect=field`],
["vals.heavyArmor=document.createElement('input')",`vals.heavyArmor=document.createElement('input')
 vals.armorModel=armorMenu
 armorMenu.defaultValue='Personalizado'
 for(const input of [vals.armorBase,vals.dexCap])input.addEventListener('input',()=>{armorMenu.selectedIndex=0;vals.heavyArmor.value=''})`],
["armorMenu.selectedIndex=0;recent=null", "recent=null"],
["recent=r",`recent=r
 const earned=Number(String(f.bio3||'0').replace(/\\D/g,''))||0
 xpInfo.textContent=r.next===null?'Nível máximo':earned.toLocaleString('pt-BR')+' XP · '+(earned>=r.next?'Pronto para o nível '+(r.n+1):'Faltam '+(r.next-earned).toLocaleString('pt-BR')+' XP para o nível '+(r.n+1))`],
["if(!enabled){results", "if(!enabled){xpInfo.textContent='';results"],
["if(!caster)vals", "if(!caster)vals"],
["const data=skills35(),limit=", "const data=skills35(),limit="],
["data[thirdSkill.value]=[",`if(enrolled.checked&&!Number.isInteger(+ranks.value))return alert('Perícias de classe usam graduações inteiras.')
 data[thirdSkill.value]=[`],
["vals.ranks35.value=JSON.stringify(data)",`if(recent&&vals.auto.value==='on'&&Progression.skillCost(data)>recent.skill)return alert('O total excede os pontos de perícia calculados. Confira a classe e a Inteligência ou use o modo manual.')
 vals.ranks35.value=JSON.stringify(data)`],
["skillList.replaceChildren()",`skillList.replaceChildren()
 if(recent)ui.desc(skillList,'Pontos usados · '+Progression.skillCost(data)+' / '+recent.skill+' · estimativa com INT atual')
 thirdSkill.onchange=()=>{
 const item=skills35()[thirdSkill.value]
 stat.value=item?.[0]??1;ranks.value=item?.[1]??0;misc.value=item?.[2]??0;enrolled.checked=!!item?.[3]
 }`],
["if(!modern())refresh35()\n }\n sheet.addEventListener", "if(!modern()){refresh35();thirdSkill.onchange()}\n }\n sheet.addEventListener"]
])
