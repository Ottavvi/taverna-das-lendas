'use strict'
const sheetRules=(()=>{
 const panel=fiche.rules,el=sheet.elements
 const toolbar=ui.row(panel)
 vals.auto=ui.select(toolbar,'Atualização',[['manual','Manual · mostrar sugestões'],['on','Automática']])
 const supported=()=>['5e','2024','3.5'].includes(edition.value)
 const base=vals.baseJob,other=vals.otherJob
 const jobs=ui.el(panel,'datalist');jobs.id='baseClasses';base.setAttribute('list',jobs.id)
 const group=ui.cols(panel)
 group.append(base.parentElement,other.parentElement)
 other.placeholder='Mago 2; Ladino 1'
 ui.desc(panel,'Nível é o total do personagem. As classes adicionais usam parte desse total. O restante pertence à classe base. Para armadura, informe a CA antes da Destreza e não some o mesmo bônus na mochila.')
 const g=ui.cols(panel)
 for(const [k,v,initial] of [['armorBase','Base da CA',10],['dexCap','Limite de DES na CA',''],['shieldBonus','Escudo',0],['acBonus','Outro bônus de CA',0],['atkBonus','Bônus de ataque',0],['initBonus','Bônus de iniciativa',0],['lifeBonus','Ajuste dos PV máximos',0]])field(g,k,v,'number',initial)
 const customField=vals.customEffects=document.createElement('textarea')
 customField.hidden=true
 const extraTools=ui.row(panel)
 const openCustom=()=> {
 const {body,d}=ui.dialog('Regras próprias')
 let rows=Rules.customList(customField.value)
 const ed=edition.value
 ui.desc(body,'Cada efeito soma um ajuste na edição indicada. Os efeitos ativos se acumulam. Salve a ficha depois de aplicar.')
 const form=ui.cols(body)
 const name=ui.input(form,'Nome do efeito');name.maxLength=45
 const job=ui.select(form,'Contar níveis de',[['','Personagem'],...Object.keys(ed==='3.5'?Rules.old:Rules.modern)])
 const key=ui.select(form,'Modificar',Object.entries(Rules.customTargets))
 const value=ui.input(form,'Ajuste de −50 a 50',1,'number')
 const from=ui.input(form,'Do nível',1,'number'),until=ui.input(form,'Até o nível',20,'number')
 const step=ui.input(form,'Repetir a cada N níveis (0 para valor fixo)',0,'number')
 const controls=ui.row(body),list=ui.el(body,'div'),preview=ui.desc(body,'')
 const pack=ui.input(body,'Pacote de efeitos em JSON','','area')
 const packTools=ui.row(body)
 const validated=next=>Rules.customList(JSON.stringify(next))
 function render(){
 list.replaceChildren()
 rows.forEach((e,i)=>{
 const line=ui.row(list)
 ui.el(line,'span',e.name+' · '+({'2024':'5.5e','5e':'5e','3.5':'3.5'})[e.edition]+' · '+(e.job||'Personagem')+' '+e.from+'–'+e.until+' · '+Rules.customTargets[e.key]+' '+Rules.sign(e.value)+(e.step?' a cada '+e.step+' níveis':''))
 button(line,e.enabled?'Desativar':'Ativar',()=>{e.enabled=!e.enabled;render()})
 button(line,'Remover',()=>{rows.splice(i,1);render()})
 })
 try{
 const r=Rules.calc({...read(),customEffects:JSON.stringify(rows)},el.role.value)
 preview.textContent='Prévia · '+r.hp+' PV · CA '+r.ac+' · Iniciativa '+Rules.sign(r.init)+' · Corpo a corpo '+r.melee+' · Distância '+r.range
 }catch(err){preview.textContent=err.message}
 }
 ui.action(controls,'Adicionar efeito',()=>{
 rows=validated([...rows,{name:name.value,job:job.value,edition:ed,key:key.value,value:+value.value,from:+from.value,until:+until.value,step:+step.value,enabled:true}])
 name.value='';render()
 })
 button(packTools,'Gerar pacote',()=>{pack.value=JSON.stringify(rows);pack.select()})
 ui.action(packTools,'Importar desativados',()=>{
 const incoming=Rules.customList(pack.value)
 rows=validated([...rows,...incoming.map(e=>({...e,enabled:false}))]);pack.value='';render()
 })
 ui.action(body,'Aplicar à ficha',()=>{
 const data=JSON.stringify(validated(rows))
 const r=Rules.calc({...read(),customEffects:data},el.role.value)
 if(Math.abs(r.ac)>99||Math.abs(r.init)>99||r.hp>999)throw Error('Reduza os ajustes para respeitar os limites da ficha.')
 customField.value=data;update();d.close()
 })
 render()
 }
 ui.action(extraTools,'Regras próprias',openCustom)
 ui.action(extraTools,'Simular evolução',()=>{
 const f=read(),role=el.role.value
 const current=Rules.calc(f,role)
 const {body}=ui.dialog('Evolução até o nível 20')
 ui.desc(body,'Projeção sem alterar a ficha. Os níveis adicionais vão para '+current.first+'. Atributos, escolhas e equipamentos atuais permanecem fixos.')
 const wrap=ui.el(body,'div');wrap.style.overflowX='auto'
 const table=ui.el(wrap,'table');table.style.cssText='width:100%;text-align:left;border-spacing:12px 8px'
 const head=ui.el(table,'tr')
 for(const title of ['Nível','XP mínimo','PV','CA','Iniciativa','Corpo a corpo','Distância',f.edition==='3.5'?'BBA':'Proficiência'])ui.el(head,'th',title)
 for(let n=current.n;n<=20;n++){
 const row=ui.el(table,'tr')
 try{
 const r=Rules.calc({...f,level:String(n)},role)
 for(const v of [n,r.xp.toLocaleString('pt-BR'),r.hp,r.ac,Rules.sign(r.init),r.melee,r.range,Rules.sign(f.edition==='3.5'?r.bab:r.prof)])ui.el(row,'td',v)
 }catch(err){ui.el(row,'td',n+' · '+err.message).colSpan=8}
 }
 })
 const xpInfo=ui.desc(panel,'')
 const deflect=field(g,'deflection','Deflexão · 3.5','number',0)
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
 vals.armorModel=armorMenu
 armorMenu.defaultValue='Personalizado'
 for(const input of [vals.armorBase,vals.dexCap])input.addEventListener('input',()=>{armorMenu.selectedIndex=0;vals.heavyArmor.value=''})
 const feats=ui.row(panel),choices=ui.el(panel,'div')
 vals.ruleFeats=document.createElement('input')
 const showOptions=optionEditor(feats,choices,update)
 feats.className='optionCatalog'
 const results=ui.el(panel,'div',null,'calculated')
 // Origem de cada valor e comparação com o que está escrito na ficha.
 const originBox=document.createElement('details');originBox.className='originBox'
 const originTitle=document.createElement('summary');originTitle.textContent='De onde vem cada valor'
 const originList=document.createElement('div');originBox.append(originTitle,originList);panel.append(originBox)
 function drawOrigin(r,on){
 originList.replaceChildren()
 if(!r?.origin){originBox.hidden=true;return}
 originBox.hidden=false
 const third=edition.value==='3.5'
 const rows=[['PV máximos',r.hp,r.origin.hp,vals.bio4],['CA',r.ac,r.origin.ac,el.ac],['Iniciativa',r.init,r.origin.init,el.init,true],
 ['Ataque corpo a corpo',r.melee.split('/')[0],r.origin.melee,null,true],['Ataque à distância',r.range.split('/')[0],r.origin.range,null,true]]
 if(third)['Fortitude','Reflexos','Vontade'].forEach((k,i)=>rows.push([k,r.saves[i],r.origin.saves[i],vals['legacy'+(i+2)],true]))
 // CD e ataque de magia de cada classe conjuradora.
 const ATTR=['FOR','DES','CON','INT','SAB','CAR']
 for(const [i,caster] of (r.casters||[]).entries()){
 const m=Rules.mod(r.stats[caster.attr]),who=r.casters.length>1?' · '+caster.job:''
 if(third){rows.push(['CD de magia'+who+' (sem o círculo)',10+m,[['Base',10],[ATTR[caster.attr],m]],null]);continue}
 rows.push(['CD de magia'+who,8+r.prof+m,[['Base',8],['Proficiência',r.prof],[ATTR[caster.attr],m]],i?null:vals.magic1])
 rows.push(['Ataque mágico'+who,r.prof+m,[['Proficiência',r.prof],[ATTR[caster.attr],m]],i?null:vals.magic2,true])
 }
 let differ=0
 for(const [label,value,parts,input,signedValue] of rows){
 const row=ui.el(originList,'div',null,'originRow')
 const head=ui.el(row,'div',null,'originHead')
 const shown=signedValue&&typeof value==='number'?signed(value):String(value)
 ui.el(head,'strong',label+' · '+shown)
 const current=input?String(input.value).trim():''
 const same=!input||current===''||Number(current.replace('+',''))===Number(String(value).replace('+',''))
 if(input&&!same){
 differ++
 ui.el(head,'span','Na ficha: '+current,'originDiff')
 if(!on)button(head,'Usar '+shown,()=>{input.value=typeof value==='number'&&signedValue&&input!==el.init?signed(value):value;compute();fiche.summary();update()})
 }
 const sum=ui.el(row,'ul',null,'originParts')
 for(const [k,v] of parts){const li=ui.el(sum,'li');ui.el(li,'b',signed(v));ui.el(li,'span',k)}
 }
 // Perícias e salvaguardas treinadas, com a mesma conta dos botões de rolagem.
 if(!third){
 compute()
 const trained=tests.filter(t=>t.b.dataset.breakdown?.includes('Proficiência')||t.b.dataset.breakdown?.includes('Versatilidade'))
 if(trained.length){
 const row=ui.el(originList,'div',null,'originRow')
 ui.el(ui.el(row,'div',null,'originHead'),'strong','Testes com proficiência')
 const ul=ui.el(row,'ul',null,'originParts')
 for(const t of trained){const li=ui.el(ul,'li');ui.el(li,'b',signed(+t.b.dataset.mod));ui.el(li,'span',t.text+' · '+t.b.dataset.breakdown)}
 }
 }
 originTitle.textContent='De onde vem cada valor'+(differ?' · '+differ+(differ>1?' diferenças':' diferença')+' com a ficha':'')
 if(differ&&!on)ui.desc(originList,'Diferenças podem ser itens mágicos, bênçãos ou regras da mesa. Use o botão só se o valor da regra estiver certo. Ajustes manuais não têm origem que dê para deduzir.')
 }
 const quick=ui.row(fiche.middle)
 fiche.middle.prepend(quick)
 const save35=ui.el(fiche.right,'div',null,'statPanel')
 fiche.right.prepend(save35)
 const modernMethod=()=>modern()&&vals.auto.value==='on'
 const keys=['pactSlots','slotZero','hdUsed','forms','pets','ranks35','talentNames']
 for(const k of keys)vals[k]=document.createElement('input')
 const attrRecord=ui.el(panel,'p')
 const companions=ui.cols(panel)
 for(const [k,label] of [['pets','Familiares e montarias'],['forms','Formas alternativas'],['talentNames','Outros talentos e requisitos']])field(companions,k,label,'area')
 field(magic,'pactSlots','Pacto · usados / total')
 field(magic,'slotZero','Círculo 0 · usados / total')
 const report=ui.el(magic,'p')
 field(panel,'hdUsed','Dados de vida usados','number',0).min=0
 const memorized=ui.el(panel,'p')
 const pools=characterPools(panel,quick)
 let recent=null,changed=false
 const abilities=['FOR','DES','CON','INT','SAB','CAR']
 function read(){
 const f=ui.data()
 f.acBonus=(+f.acBonus||0)+equipment().filter(i=>i.on).reduce((a,i)=>a+i.ac,0)
 return f
 }
 function setSlots(k,total){
 const before=vals[k].value
 const used=parseInt(before)||0
 vals[k].value=total?Math.min(total,used)+' / '+total:''
 }
 function update(){
 const enabled=supported(),on=enabled&&vals.auto.value==='on'
 extraTools.hidden=!enabled
 deflect.parentElement.hidden=edition.value!=='3.5'
 armorMenu.parentElement.hidden=!modern()
 if(!on)pools.render({},null,false)
 save35.hidden=edition.value!=='3.5'
 quick.hidden=!enabled
 for(const k of ['ac','init'])el[k].readOnly=on
 for(const k of ['bio4','bio7'])vals[k].readOnly=on
 vals.pactSlots.parentElement.hidden=!modern()
 vals.slotZero.parentElement.hidden=edition.value!=='3.5'
 if(!enabled){showOptions(null);drawOrigin(null);xpInfo.textContent='';results.textContent='Preenchimento manual nesta edição.';return}
 try{
 if(on){
 const delta=Options.suspend(ui.data())
 if(delta.changes.some(Boolean)){
 const scores=delta.changes.map((v,i)=>+vals['a'+i].value+v)
 if(scores.some(x=>x<1||x>30))throw Error('Confira os atributos antes de alterar o nível.')
 scores.forEach((v,i)=>vals['a'+i].value=v)
 drawGear()
 }
 vals.sleeping.value=delta.next
 }
 const f=read(),r=Rules.calc(f,el.role.value)
 for(const [key,points] of Object.entries(Options.json(f.featScores))){
 if(!Options.active(f).includes(key)||!Array.isArray(points)||!Options.abilities(f.edition,key))continue
 const reason=Benefits.check(f,key,r)
 if(reason){showOptions(r);recent=null;results.textContent=key+' exige '+reason+'. Remova o talento antes de reduzir o nível ou mudar a classe.';return}
 }
 recent=r;showOptions(r);drawOrigin(r,on)
 const earned=Number(String(f.bio3||'0').replace(/\D/g,''))||0
 xpInfo.textContent=r.next===null?'Nível máximo':earned.toLocaleString('pt-BR')+' XP · '+(earned>=r.next?'Pronto para o nível '+(r.n+1):'Faltam '+(r.next-earned).toLocaleString('pt-BR')+' XP para o nível '+(r.n+1))
 results.textContent=[r.classes.map(t=>t.job+' '+t.n).join(' + '),r.hp+' PV · CA '+r.ac+' · Iniciativa '+signed(r.init)+' · Dados de vida '+r.dice,
 'Corpo a corpo '+r.melee+' · Distância '+r.range+' · XP mínimo '+r.xp,
 modern()?'Proficiência '+signed(r.prof):'BBA '+signed(r.bab)+' · Perícias '+r.skill+' pontos · Fortitude, Reflexos e Vontade '+r.saves.map(signed).join(', '),
 ...r.spellNotes,r.pact,...r.benefits.lines.filter(v=>String(v).startsWith("Regra própria")),...r.warnings].filter(Boolean).join('\n')
 report.textContent=[...r.spellNotes,r.pact].filter(Boolean).join('\n')
 if(on){
 const previous=+vals.bio4.value
 if(previous&&r.hp!==previous&&+el.hp.value>0)el.hp.value=Math.max(0,Math.min(r.hp,+el.hp.value+r.hp-previous))
 vals.bio4.value=r.hp;vals.bio7.value=r.dice;el.ac.value=r.ac;el.init.value=r.init
 if(!modern()){
 vals.legacy1.value=signed(r.bab)
 r.saves.forEach((v,i)=>vals['legacy'+(i+2)].value=signed(v))
 setSlots('slotZero',r.casters[0]?.daily[0])
 }else{

 for(const i of vals.classSaves.value.split(',').filter(Boolean))if(/^[0-5]$/.test(i))vals['res'+i].value='0'
 const saves=Rules.trainedSaves(r)
 vals.classSaves.value=saves.join(',')
 for(let i=0;i<6;i++)if(saves.includes(i))vals['res'+i].value='1'
 }
 for(let i=1;i<=9;i++)setSlots('slots'+i,r.cast[i-1])
 setSlots('pactSlots',parseInt(r.pact))
 const caster=r.casters[0]
 if(!caster)vals.magic0.value=vals.magic1.value=vals.magic2.value=''
 if(caster){
 const m=Rules.mod(r.stats[caster.attr])
 vals.magic0.value=attrs[caster.attr]
 vals.magic1.value=modern()?8+r.prof+m:10+m+' + círculo'
 vals.magic2.value=modern()?signed(m+r.prof):'Conforme magia'
 }
 pools.render(f,r,true)
 compute();fiche.summary()
 }
 if(!modern())refresh35()
 }catch(e){recent=null;showOptions(null);drawOrigin(null);results.textContent=e.message}
 }
 function featButtons(){
 jobs.replaceChildren()
 for(const j of Object.keys(modern()?Rules.modern:Rules.old))jobs.append(new Option(j,j))
 }
 function applyOrigin(){
 const third=edition.value==='3.5',rev=edition.value==='2024'
 const preset=(third?Rules.races35:Rules.races14)[Rules.norm(vals.bio0.value)]
 const {d,body}=ui.dialog('Bônus de origem')
 ui.desc(body,rev?'Distribua +2 e +1 ou três bônus de +1 conforme o antecedente.':'Verifique as sugestões e inclua bônus de subespécie quando aplicável.')
 const g=ui.cols(body)
 const previous=vals.originApplied.value.split(',').map(Number)
 const values=attrs.map((k,i)=>ui.input(g,k,rev?previous[i]||0:preset?.[i]||0,'number'))
 ui.action(body,'Somar aos atributos',()=>{
 const add=values.map(e=>Number(e.value))
 if(rev&&(!add.every(x=>[0,1,2].includes(x))||add.reduce((x,y)=>x+y,0)!==3))throw Error('Distribua três pontos, até dois por atributo.')
 const next=Progression.origin(attrs.map((_,i)=>+vals['a'+i].value),previous,add,edition.value)
 if(!confirm((previous.length===6?'Substituir os bônus anteriores?':'Aplique somente se os atributos ainda não incluem esses bônus.')+' Valores finais · '+next.join(' / ')))return
 vals.originApplied.value=add.join(',')
 next.forEach((v,i)=>vals['a'+i].value=v)
 vals.advances.value+='\nOrigem · '+add.map(signed).join(' / ')
 attrRecord.textContent='Bônus aplicados. Consulte o histórico em História e aparência.'
 d.close();compute();update()
 })
 }
 button(toolbar,'Bônus de origem',applyOrigin)
 button(toolbar,'Ativar e recalcular',()=>{vals.auto.value='on';update()})
 button(toolbar,'+ Nível',()=>{
 if(!recent||+lvl.value>=20)return alert('Verifique a classe e o nível.')
 if(!confirm('Adicionar um nível à classe base e recalcular os valores derivados?'))return
 lvl.value=+lvl.value+1;vals.auto.value='on';vals.advances.value+='\nNível '+lvl.value+' · '+recent.first;update()
 })
 function rest(short){
 const n=+lvl.value,hp=+el.hp.value,max=Number(vals.bio4.value)||hp
 if(vals.auto.value==='on'){
 if(!recent)return alert('Confira a aba Regras.')
 const msg=pools.rest(short,recent,hp,max)
 if(msg){memorized.textContent=msg;vals.advances.value+='\n'+msg;fiche.summary();alert(msg+' · Salve a ficha.')}
 return
 }
 if(short){
 if(!modern())return
 const die=Number(vals.bio7.value.split('d')[1])
 if(![6,8,10,12].includes(die)||vals.bio7.value.includes('+'))return alert('Para multiclasse, escolha e registre os dados manualmente.')
 const count=Number(prompt('Dados de vida a gastar (0 para apenas recuperar pacto)',0))
 if(!Number.isInteger(count)||count<0||count+Number(vals.hdUsed.value)>n)return alert('Dados insuficientes.')
 const rolls=Array.from({length:count},()=>rand(die))
 const gain=rolls.reduce((a,b)=>a+Math.max(0,b+Rules.mod(+vals.a2.value)),0)
 vals.hdUsed.value=+vals.hdUsed.value+count;el.hp.value=Math.min(max,hp+gain)
 memorized.textContent='Descanso curto · '+rolls.join(', ')+' · recuperação de '+(el.hp.value-hp)+' PV.'
 }else{
 if(!confirm('Registrar descanso e recuperar espaços? Confira os requisitos da edição.'))return
 el.hp.value=modern()?max:Math.min(max,hp+n)
 vals.hdUsed.value=edition.value==='5e'?Math.max(0,+vals.hdUsed.value-Math.max(1,Math.floor(n/2))):0
 for(const k of ['slotZero',...Array.from({length:9},(_,i)=>'slots'+(i+1))])setSlotsReset(k)
 vals.bio5.value=0;vals.spells3.value=''
 if(+el.hp.value>0)vals.bio9.value=vals.bio10.value=0
 memorized.textContent='Descanso registrado. Vida '+el.hp.value+' / '+max+'.'
 }
 setSlotsReset('pactSlots')
 vals.advances.value+='\n'+memorized.textContent
 fiche.summary();alert(memorized.textContent+' Salve a ficha.')
 }
 function setSlotsReset(k){if(vals[k].value.includes('/'))vals[k].value='0 / '+vals[k].value.split('/')[1].trim()}
 const shortRest=button(quick,'Descanso curto',()=>rest(true))
 const longRest=button(quick,'Descanso longo',()=>rest(false))
 button(quick,'Regras',()=>fiche.show(4))
 const thirdTests=[]
 ui.el(save35,'h3','Testes de D&D 3.5')
 const summary35=ui.el(save35,'p')
 const thirdSkill=ui.select(save35,'Perícia ou atributo',[
 'Conhecimento (arcano)','Conhecimento (religião)','Atuação','Abrir Fechaduras','Adestrar Animais','Falsificação','Acrobacia','Arte da Fuga','Avaliação','Blefar','Cavalgar','Concentração','Conhecimento','Cura','Decifrar Escrita','Diplomacia','Disfarces','Equilíbrio','Escalar','Esconder-se','Falar Idioma','Furtividade','Identificar Magia','Intimidação','Natação','Observar','Obter Informação','Ofícios','Operar Mecanismo','Ouvir','Prestidigitação','Procurar','Profissão','Saltar','Sentir Motivação','Sobrevivência','Usar Instrumento Mágico','Usar Cordas','Outro'])
 const line=ui.cols(save35)
 const stat=ui.select(line,'Atributo',attrs.map((x,i)=>[i,x]),1),ranks=ui.input(line,'Graduações',0,'number'),misc=ui.input(line,'Outros bônus',0,'number')
 ranks.step=.5;ranks.min=0
 const enrolled=ui.input(save35,'Perícia de classe ','','checkbox')
 function skills35(){try{return JSON.parse(vals.ranks35.value||'{}')||{}}catch{return {}}}
 const skillList=ui.el(save35,'div')
 button(save35,'Guardar perícia',()=>{
 const data=skills35(),limit=(+lvl.value+3)/(enrolled.checked?1:2)
 if(!ranks.reportValidity()||+ranks.value>limit)return alert('Máximo de '+limit+' graduações nesta configuração.')
 if(enrolled.checked&&!Number.isInteger(+ranks.value))return alert('Perícias de classe usam graduações inteiras.')
 data[thirdSkill.value]=[+stat.value,+ranks.value,+misc.value,enrolled.checked]
 if(recent&&vals.auto.value==='on'&&Progression.skillCost(data)>recent.skill)return alert('O total excede os pontos de perícia calculados. Confira a classe e a Inteligência ou use o modo manual.')
 vals.ranks35.value=JSON.stringify(data);refresh35()
 })
 function refresh35(){
 const data=skills35()
 summary35.textContent='Fortitude '+vals.legacy2.value+' · Reflexos '+vals.legacy3.value+' · Vontade '+vals.legacy4.value
 skillList.replaceChildren()
 if(recent)ui.desc(skillList,'Pontos usados · '+Progression.skillCost(data)+' / '+recent.skill+' · estimativa com INT atual')
 thirdSkill.onchange=()=>{
 const item=skills35()[thirdSkill.value]
 stat.value=item?.[0]??1;ranks.value=item?.[1]??0;misc.value=item?.[2]??0;enrolled.checked=!!item?.[3]
 }
 function test(label,bonus){
 const b=button(skillList,label+' '+signed(bonus),async()=>{if(await saveSheet())sync({action:'roll',d:20,mod:bonus,label,breakdown:label+' '+signed(bonus)})})
 b.disabled=privateSheet
 }
 ;['Fortitude','Reflexos','Vontade'].forEach((k,i)=>test(k,parseInt(vals['legacy'+(2+i)].value)||0))
 for(const [label,v] of Object.entries(data)){
 if(!Array.isArray(v)||!vals['a'+v[0]])continue
 test(label,Rules.mod(recent&&vals.auto.value==='on'?recent.stats[v[0]]:+vals['a'+v[0]].value)+Math.floor(v[1])+(+v[2]||0)+(recent?.benefits.skills[label]||0))
 }
 }
 function reset(){
 recent=null;changed=false;shortRest.hidden=!modern();longRest.textContent=modern()?'Descanso longo':'Descanso de 8 horas'
 memorized.textContent='';attrRecord.textContent='';featButtons();update()
 if(!modern()){refresh35();thirdSkill.onchange()}
 }
 sheet.addEventListener('input',e=>{if(e.target===edition){vals.auto.value='manual';for(const [k,v] of Object.entries(Options.json(vals.featScores.value)))if(!Options.split(vals.sleeping.value).includes(k)&&Array.isArray(v))v.forEach((n,i)=>{if(vals['a'+i]&&[1,2].includes(n))vals['a'+i].value=Math.max(1,+vals['a'+i].value-n)})
 vals.sleeping.value='';vals.featLevels.value='';vals.featScores.value='';vals.ruleFeats.value='';vals.variants.value='';vals.paths.value='';vals.subclass.value='';vals.prestige.value='';vals.prestigeLevel.value=0;vals.originApplied.value='';vals.poolSpent.value='';reset()}else update()})
 return {reset,update,check:()=>!supported()||vals.auto.value!=='on'||!!recent}
})()
