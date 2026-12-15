const fs=require('fs')
function patch(f,pairs){
 let s=fs.readFileSync(f,'utf8').replaceAll('\r','')
 for(const [a,b] of pairs){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(f,s)
}
patch('rounds.cjs',[
["function tick(s,phase,actor){",`function endSave(s,t,x,draw){
 const ed=s.edition,old=ed==='3.5',i=Number(x.save),f=t.fields||{}
 if(x.save==null||x.save===''||!Number.isInteger(i)||i<0||i>(old?2:5))return false
 const data=stats(t,ed)
 const labels=old?['Fortitude','Reflexos','Vontade']:['FOR','DES','CON','INT','SAB','CAR']
 const prof=data?.prof||2+Math.floor((Number(f.level||1)-1)/4)
 const proficient=Number(f['res'+i])>0||data&&[...rules.modern[data.first].slice(1,3),data.benefits.save,data.benefits.stoneSave].includes(i)
 let bonus=old?(data?.saves[i]??(parseInt(f['legacy'+(2+i)])||0)):rules.mod(data?.stats[i]??Number(f['a'+i]||10))+(proficient?prof:0)
 const has=k=>t.conditions.some(y=>y.effect===k)
 if(old)bonus-=(has('shaken')?2:0)+(has('sickened')?2:0)
 const automatic=!old&&i<2&&['paralyzed','unconscious','stunned'].some(has)
 const mode=!old&&i===1&&has('restrained')?'dis':'normal'
 const roll=require('./rolling'),result=roll.roll(roll.d20(mode,bonus),draw||require('./roll-server.cjs').draw)
 const face=result.terms[0].faces.find(v=>v.used).n
 const ok=!automatic&&(old&&face===20||(!old||face!==1)&&result.total>=x.dc)
 if(s.log)require('./roll-server.cjs').enqueue(s,t.name,labels[i]+' · '+x.label,result,{dc:x.dc,outcome:automatic?'Falha automática':ok?'Condição encerrada':'Falha',breakdown:'Salvaguarda '+labels[i]+' '+rules.sign(bonus),audience:[s.gm,t.owner].filter(Boolean)})
 return ok
}
function tick(s,phase,actor,draw){`],
["if(--x.rounds>0)return true", "if(--x.rounds>0)return !endSave(s,t,x,draw)"],
["const proficient=Number","const proficient=!old&&(Number"],[".includes(i)\n let bonus", ".includes(i))\n let bonus"],
["module.exports={track", "module.exports={endSave,track"]
])
patch('studio.js',[
["button(panel,'Adicionar',()=>send({action:'status',turnKey,",`const save=ui.select(panel,'Salvaguarda para encerrar',[['','Sem teste'],...(state.edition==='3.5'?['Fortitude','Reflexos','Vontade']:['FOR','DES','CON','INT','SAB','CAR']).map((v,i)=>[String(i),v])])
 const saveDC=ui.input(panel,'CD da condição',12,'number');saveDC.min=1;saveDC.max=99
 ui.desc(panel,'A cada contagem, o servidor testa a salvaguarda se ainda houver duração. O último passo encerra o efeito automaticamente. O resultado aparece para o dono da ficha e o mestre.')
 button(panel,'Adicionar',()=>send({action:'status',turnKey,save:save.value,dc:saveDC.value,`]
])
patch('adventure.cjs',[
["target.conditions=a.clear?",`if(!a.clear&&['stunned','paralyzed','unconscious','incapacitated'].includes(a.effect)&&['5e','2024'].includes(s.edition)&&target.fields)target.fields.spells3=''
 if(!a.clear)must((target.conditions||[]).length<10,'Remova uma condição antes de adicionar outra.')
 target.conditions=a.clear?`],
["{label:trim(a.label,36),rounds:", "{...(a.save!=null&&a.save!==''?{save:int(a.save,0,s.edition==='3.5'?2:5),dc:int(a.dc,1,99)}:{}),label:trim(a.label,36),rounds:"],
["const pos={x:num", "const pos={x:num"].slice(0,2)
].slice(0,2))
patch('server.cjs',[
["const pos={x:num(a.x", "check(gm||!(c.conditions||[]).some(x=>['restrained','paralyzed','stunned','unconscious','incapacitated'].includes(x.effect)),'Movimento impedido pela condição. O mestre pode reposicionar a peça.')\n const pos={x:num(a.x"]
])
patch('tray.js',[
["(r.done?'aplicado':'sugerido')","(r.waiting?'aguardando reação':r.done?'aplicado':'sugerido')"]
])
fs.appendFileSync('test-rounds.cjs',`
s.edition='2024'
rogue.conditions=[{label:'Teste',phase:'end',rounds:3,save:1,dc:15}]
turns.tick(s,'end',rogue.id,()=>8)
assert.equal(rogue.conditions.length,1)
turns.tick(s,'end',rogue.id,()=>9)
assert.equal(rogue.conditions.length,0)
s.edition='3.5'
old.conditions=[{label:'Teste',phase:'start',rounds:3,save:0,dc:50}]
turns.tick(s,'start',old.id,()=>20)
assert.equal(old.conditions.length,0)
console.log('Salvaguardas periódicas e expiração OK')
`)
