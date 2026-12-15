const fs=require('fs')
function patch(file,pairs){
 let s=fs.readFileSync(file,'utf8').replaceAll('\r','')
 for(const [a,b] of pairs){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(file,s)
}
patch('server.cjs',[['const mappings={',"const mappings={'/progression.js':'progression.js','/pools.js':'pools.js',"]])
patch('index.html',[
['<script src="/sheet-rules.js">','<script src="/progression.js"></script><script src="/pools.js"></script><script src="/sheet-rules.js">'],
['let passive=10',`let passive=10,jack=0
 if(vals.auto?.value==='on')try{
 const f=ui.data()
 jack=Progression.summary(f,Rules.calc(f,sheet.elements.role.value)).checks
 }catch{}`],
["const m=Math.floor((+vals", "const extra=kind==='skill'&&!+el.value?jack:0\n const m=extra+Math.floor((+vals"],
["b.dataset.breakdown=attrs[i]","b.dataset.breakdown=(extra?'Versatilidade +'+extra+' · ':'')+attrs[i]"]
])
patch('rules.js',[
["const [str,dex",`if(!stats.every(v=>Number.isInteger(v)&&v>=1&&v<=30))throw Error('Use atributos inteiros de 1 a 30.')
 const [str,dex`],
["const acBonus=Number", "const acBonus=(third?Number(f.deflection||0):0)+Number"],
["const init=dex+","const init=dex+(!third&&classes.some(t=>t.job==='Bardo'&&t.n>=2)&&!(rev&&feat('Alerta'))&&!rev?Math.floor(prof/2):0)+"],
["if(def[3]!=null)casters.push","if(def[3]!=null&&(rev||lv>=2||!['Paladino','Patrulheiro'].includes(job)))casters.push"],
["const combined=classes.filter", "const combined=classes.filter"]
])
patch('sheet-rules.js',[
["const feats=ui.row(panel)",`const deflect=field(g,'deflection','Deflexão · 3.5','number',0)
 const armorMenu=ui.select(g,'Modelo de proteção',['Personalizado','Sem armadura','Leve · 11','Leve · 12','Média · 13','Média · 14','Média · 15','Pesada · 14','Pesada · 16','Pesada · 17','Pesada · 18'])
 armorMenu.onchange=()=>{
 const name=armorMenu.value
 if(name==='Personalizado')return
 vals.armorBase.value=name.split(' · ')[1]||10
 vals.dexCap.value=name.startsWith('Média')?2:name.startsWith('Pesada')?0:''
 vals.heavyArmor.value=name.startsWith('Pesada')?'1':''
 update()
 }
 vals.heavyArmor=document.createElement('input')
 const feats=ui.row(panel)`],
["const memorized=ui.el(panel,'p')","const memorized=ui.el(panel,'p')\n const pools=characterPools(panel,quick)"],
["save35.hidden=edition",`deflect.parentElement.hidden=edition.value!=='3.5'
 armorMenu.parentElement.hidden=!modern()
 if(!on)pools.render({},null,false)
 save35.hidden=edition`],
["const f=read(),r=Rules.calc", "const f=read(),r=Rules.calc"],
["const clazz=Rules.modern[r.first]",`const clazz=Rules.modern[r.first]
 for(const i of vals.classSaves.value.split(',').filter(Boolean))if(/^[0-5]$/.test(i))vals['res'+i].value='0'
 vals.classSaves.value=clazz.slice(1,3).join(',')`],
["if(caster){",`if(!caster)vals.magic0.value=vals.magic1.value=vals.magic2.value=''
 if(caster){`],
["compute();fiche.summary()",`pools.render(f,r,true)
 compute();fiche.summary()`],
["const values=attrs.map",`const previous=vals.originApplied.value.split(',').map(Number)
 const values=attrs.map`],
["rev?0:preset?.[i]||0","rev?previous[i]||0:preset?.[i]||0"],
["if(!confirm('Aplique somente se os atributos ainda não incluem esses bônus. Continuar?'))return",`const next=Progression.origin(attrs.map((_,i)=>+vals['a'+i].value),previous,add,edition.value)
 if(!confirm((previous.length===6?'Substituir os bônus anteriores?':'Aplique somente se os atributos ainda não incluem esses bônus.')+' Valores finais · '+next.join(' / ')))return
 vals.originApplied.value=add.join(',')`],
["add.forEach((v,i)=>vals['a'+i].value=+vals['a'+i].value+v)","next.forEach((v,i)=>vals['a'+i].value=v)"],
["if(short){",`if(vals.auto.value==='on'){
 if(!recent)return alert('Confira a aba Regras.')
 const msg=pools.rest(short,recent,hp,max)
 if(msg){memorized.textContent=msg;vals.advances.value+='\\n'+msg;fiche.summary();alert(msg+' · Salve a ficha.')}
 return
 }
 if(short){`],
["recent=null;changed=false;shortRest", "armorMenu.selectedIndex=0;recent=null;changed=false;shortRest"],
["vals.ruleFeats.value='';reset()", "vals.ruleFeats.value='';vals.originApplied.value='';vals.poolSpent.value='';reset()"],
["if(!ranks.reportValidity()", "if(!ranks.reportValidity()"]
])
patch('rules.js',[["let ac=armor+Math.min(dex,cap)","let ac=armor+(!third&&f.heavyArmor==='1'&&cap===0&&armor>=14?0:Math.min(dex,cap))"]])
patch('wizard.js',[["f.auto='on';t.hp", "if(ed.value!=='3.5')f.classSaves=[r1,r2].join(',');f.auto='on';t.hp"]])
fs.appendFileSync('upgrade.css',`
.poolGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:.65rem}
.poolGrid .row{padding:.65rem;background:#121a22;border:1px solid #ffffff20;border-radius:10px;gap:.45rem}
.poolGrid span{flex:1;min-width:85px}.poolGrid strong{color:var(--gold);font-variant-numeric:tabular-nums}
.poolGrid button{min-width:36px;padding:.4rem;font-size:18px}
`)
