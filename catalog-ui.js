'use strict'
function optionEditor(panel,choices,update){
 const meta=detailsBox(panel,'Metamagia · 3.5')
 const form=ui.cols(meta)
 const circle=ui.input(form,'Círculo inicial',1,'number')
 circle.min=0;circle.max=9
 const metabox=ui.row(meta),cost=ui.desc(meta,'')
 const adjustment={'Potencializar Magia':2,'Ampliar Magia':1,'Estender Magia':1,'Maximizar Magia':3,'Acelerar Magia':4,'Magia Silenciosa':1,'Magia sem Gestos':1,'Alargar Magia':3}
 let metaKey=''
 function metamagic(){
 meta.hidden=edition.value!=='3.5'
 const enabled=Options.active(ui.data()).filter(x=>Object.hasOwn(adjustment,x))
 if(meta.hidden||metaKey===enabled.join('|')&&metabox.children.length)return
 metaKey=enabled.join('|')
 metabox.replaceChildren()
 const boxes=enabled.map(k=>[ui.input(metabox,k+' +'+adjustment[k],'','checkbox'),adjustment[k]])
 function refresh(){
 const total=Number(circle.value)+boxes.reduce((sum,[x,n])=>sum+(x.checked?n:0),0)
 cost.textContent=!boxes.length?'Escolha um talento de metamagia com custo fixo.':total>9?'Excede o 9º círculo.':'Espaço necessário · '+total+'º círculo. Escolha o conjurador e desconte o espaço em Recursos.'
 }
 meta.oninput=e=>{e.stopPropagation();refresh()};refresh()
 }
 const title=ui.el(panel,'h3','Caminhos de classe')
 const paths=ui.cols(panel)
 const decisions=ui.el(panel,'div')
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
 const info=ui.desc(panel,'')
 const selected=ui.row(panel)
 const actionRow=ui.row(panel)
 const search=ui.input(actionRow,'Pesquisar talento')
 const group=ui.select(actionRow,'Categoria',['Todas'])
 const list=ui.el(panel,'div',null,'optionList')
 const more=ui.row(panel)
 const note=ui.desc(panel,'')
 for(const k of ['paths','modifiers','prestige','featLevels','sleeping'])vals[k]=document.createElement('input')
 vals.resilient=ui.select(choices,'Resiliente · salvaguarda',[['','Escolha'],...attrs.map((v,i)=>[String(i),v])])
 vals.resilient.defaultValue=''
 vals.focusSkill=ui.input(choices,'Foco em Perícia · nome exato')
 const ref=detailsBox(panel,'Características liberadas · SRD 2014')
 const entries=ui.el(ref,'div')
 let features=[]
 const sources={Berserker:'berserker',Conhecimento:'lore',Vida:'life',Terra:'land','Campeão':'champion','Mão Aberta':'open-hand','Devoção':'devotion','Caçador':'hunter','Ladrão':'thief','Linhagem Dracônica':'draconic',Corruptor:'fiend','Evocação':'evocation'}
 function featuresFor(r){
 entries.replaceChildren()
 ref.hidden=!r||edition.value!=='5e'
 if(ref.hidden)return
 for(const {job,n} of r.classes){
 const path=Options.path(ui.data(),job,n,r.first)
 const id=path==='Conhecimento'&&job!=='Bardo'?null:sources[path]
 if(!id)continue
 for(const item of features.filter(x=>x.subclass?.index===id&&x.level<=n)){
 const card=detailsBox(entries,job+' '+item.level+' · '+item.name)
 ui.desc(card,item.desc.join('\n'))
 }
 }
 if(!entries.children.length)ui.desc(entries,'Sem registros do SRD local para esta escolha e nível.')
 }
 fetch('/acervo/Features.json').then(r=>r.json()).then(v=>{features=v;featuresFor(current)}).catch(()=>{ui.desc(entries,'Acervo local indisponível.')})
 const pr=detailsBox(panel,'Prestígio · D&D 3.5',true)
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
 const review=ui.desc(pr,'')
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
 const active=()=>Options.split(vals.ruleFeats.value)
 let last='',current=null
 vals.featScores=document.createElement('input');vals.variants=document.createElement('input')
 function assign(key,indices){
 const data=Options.json(vals.featScores.value)
 const points=attrs.map((_,i)=>indices.filter(n=>n===i).length)
 const cap=Options.split(Options.categories['2024']['Épico']).includes(key)?30:20
 const off=Options.split(vals.sleeping.value).includes(key)
 const next=Options.apply(attrs.map((_,i)=>Number(vals['a'+i].value)),off?null:data[key],off?null:points,cap)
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
 const a=ui.select(body,'+1',opts),b=Options.base(key)==='Aprimoramento de Atributo'?ui.select(body,'Segundo +1',opts):null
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
 if(active().includes(key)&&Options.json(vals.featScores.value)[key])try{assign(key,[])}catch(e){return alert(e.message)}
 const items=active()
 if(items.includes(key)){
 const levels=Options.json(vals.featLevels.value)
 const decisions=Options.json(vals.decisions.value)
 for(const id of Object.keys(decisions))if(id.startsWith(edition.value+':'+key+':'))delete decisions[id]
 vals.decisions.value=JSON.stringify(decisions)
 const modifiers=Options.json(vals.modifiers.value);delete modifiers[edition.value+':'+key];vals.modifiers.value=JSON.stringify(modifiers)
 const variants=Options.json(vals.variants.value);delete variants[key];vals.variants.value=JSON.stringify(variants)
 delete levels[key];vals.featLevels.value=JSON.stringify(levels)
 vals.sleeping.value=Options.split(vals.sleeping.value).filter(t=>t!==key).join('|')
 }
 vals.ruleFeats.value=(items.includes(key)?items.filter(k=>k!==key):[...items,key]).join('|')
 update()
 }
 function adjust(key){
 const {body,d}=ui.dialog('Ajustes da mesa · '+key)
 ui.desc(body,'Bônus adicionais, somados aos cálculos existentes enquanto a opção estiver ativa. Use zero para retirar um ajuste.')
 const data=Options.json(vals.modifiers.value),id=edition.value+':'+key,entry=data[id]||{}
 const grid=ui.cols(body),controls={}
 for(const [k,label] of Object.entries({hp:'PV máximos',ac:'CA',init:'Iniciativa',attack:'Todos os ataques',range:'Somente distância',uses:'Usos por descanso'})){
 const input=controls[k]=ui.input(grid,label,entry[k]||0,'number')
 input.min=k==='uses'?0:-99;input.max=99
 }
 const learned=ui.input(body,'Nível de aquisição do talento',Options.acquired(ui.data(),key),'number')
 learned.min=Options.acquired({edition:edition.value},key);learned.max=20
 learned.parentElement.hidden=key.startsWith('sub:')
 const source=ui.select(body,'Nível usado no ajuste',[['','Personagem'],...current.classes.map(x=>x.job)],entry.job||'')
 if(key.startsWith('sub:')){source.value=key.split(':')[1];source.disabled=true}
 const min=ui.input(body,'Começa no nível',entry.min||1,'number')
 const step=ui.input(body,'Repetir o bônus a cada quantos níveis? 0 mantém o valor fixo.',entry.step||0,'number')
 min.min=1;step.min=0;min.max=step.max=20
 const short=ui.input(body,'Recuperar também em descanso curto','','checkbox');short.checked=!!entry.short
 ui.action(body,'Aplicar à ficha',()=>{
 const v={}
 for(const [k,input] of Object.entries(controls)){if(!input.reportValidity())return;if(+input.value)v[k]=+input.value}
 if(v.uses&&short.checked)v.short=true
 if(!min.reportValidity()||!step.reportValidity())return
 if(Object.keys(v).length){if(+min.value>1)v.min=+min.value;if(+step.value)v.step=+step.value;if(source.value)v.job=source.value}
 if(Object.keys(v).length)data[id]=v
 else delete data[id]
 const raw=JSON.stringify(data)
 if(raw.length>3900)throw Error('Limite de ajustes desta ficha atingido.')
 if(!learned.parentElement.hidden){
 if(!learned.reportValidity())return
 const levels=Options.json(vals.featLevels.value)
 levels[key]=Number(learned.value)
 const txt=JSON.stringify(levels)
 if(txt.length>3950)throw Error('Limite de níveis por ficha atingido.')
 vals.featLevels.value=txt
 }
 vals.modifiers.value=raw;d.close();update()
 })
 }
 function render(){
 if(!current)return
 const ed=edition.value,db=Options.categories[ed],items=active(),f=ui.data()
 list.replaceChildren();selected.replaceChildren()
 vals.resilient.disabled=!!Options.json(vals.featScores.value).Resiliente
 vals.resilient.parentElement.hidden=!items.includes('Resiliente')
 vals.focusSkill.parentElement.hidden=!items.includes('Foco em Perícia')
 for(const key of items){
 button(selected,(current.activeFeats.includes(key)?'✓ ':Benefits.check(f,key,current)?'Exige '+Benefits.check(f,key,current)+' · ':'Nível '+Options.acquired(f,key)+' · suspenso · ')+key+' ×',()=>change(key)).title='Remover'
 if(Options.abilities(ed,key))button(selected,'Atributo · '+key,()=>pick(key))
 if(ed==='3.5'&&Options.variant(key)){
 const map=Options.json(vals.variants.value)
 button(selected,map[key]||'Definir especialidade',()=>{
 const {body,d}=ui.dialog('Especialidade · '+key)
 const text=ui.input(body,'Nome na ficha',map[key]||'');text.maxLength=48
 ui.desc(body,'Use o mesmo nome nos talentos relacionados. Uma segunda escolha do mesmo talento deve ter nome diferente.')
 ui.action(body,'Registrar',()=>{
 const v=text.value.trim()
 if(!v||items.some(k=>k!==key&&Options.base(k)===Options.base(key)&&Rules.norm(map[k])===Rules.norm(v)))throw Error('Informe uma especialidade distinta.')
 map[key]=v
 if(JSON.stringify(map).length>3900)throw Error('Limite de escolhas atingido.')
 vals.variants.value=JSON.stringify(map);d.close();update()
 })
 })
 }
 button(selected,'Ajustar '+key,()=>adjust(key))
 }
 for(const name of new Set(items.map(Options.base))){
 if(!Options.repeatable(ed,name))continue
 const add=button(selected,'+ Repetir '+name,()=>{
 const key=Options.nextCopy(items,name)
 if(vals.ruleFeats.value.length+key.length>3900)return alert('Limite da ficha atingido.')
 change(key)
 })
 const max=name==='Adepto Elemental'?5:name==='Iniciado em Magia'?3:20
 add.disabled=items.filter(k=>Options.base(k)===name).length>=max||!!Benefits.check(f,name,current)
 }
 const query=Rules.norm(search.value)
 let size=0
 for(const [cat,text] of Object.entries(db)){
 if(group.value!=='Todas'&&group.value!==cat)continue
 for(const key of text.split('|')){
 if(!Rules.norm(key).includes(query)||items.includes(key))continue
 const reason=Benefits.check(f,key,current)
 const b=button(list,'+ '+key+(reason?' · exige '+reason:''),()=>change(key))
 b.disabled=!!reason;b.title=cat
 size++
 }
 }
 note.textContent=size+' opções na busca · '+items.length+' selecionadas. O catálogo inclui opções de registro manual. Apenas os pré-requisitos implementados são verificados. Confirme efeitos situacionais com o mestre.'
 }
 search.oninput=group.onchange=render
 for(const input of [search,group])input.addEventListener('input',e=>e.stopPropagation())
 button(more,'+ Talento personalizado',()=>{
 const key=prompt('Nome do talento')?.trim()
 if(key&&key.length<=65&&!key.includes('|')&&!active().includes(key)&&vals.ruleFeats.value.length<3800)change(key)
 })
 function show(r){
 current=r;drawChoices(r);prView();review.textContent=''
 if(r&&edition.value==='3.5'&&vals.prestige.value){
 const f=ui.data()
 const before=Rules.calc({...f,level:r.n-Number(f.prestigeLevel||0),prestigeLevel:0},r.first)
 review.textContent=EntryReview.review(f,before).join(' · ')
 }
 featuresFor(r);metamagic()
 const ed=edition.value
 if(!r||!Options.categories[ed]){last='';paths.replaceChildren();list.replaceChildren();info.textContent='Escolha uma classe válida.';selected.replaceChildren();return}
 const token=JSON.stringify([ed,r.classes,vals.subclass.value,vals.paths.value,vals.prestige.value])
 if(token!==last){
 last=token;paths.replaceChildren()
 const category=group.value
 group.replaceChildren()
 for(const k of ['Todas',...Object.keys(Options.categories[ed])])group.add(new Option(k,k))
 if(Object.hasOwn(Options.categories[ed],category))group.value=category
 const extra=Options.json(vals.paths.value)
 for(const {job,n} of r.classes){
 const all=Options.list(ed,job)
 if(!all.length)continue
 const stored=job===r.first?vals.subclass.value:extra[job]
 const lv=Options.min(ed,job)
 const col=ui.el(paths,'div')
 const select=ui.select(col,job+' '+n+(ed==='3.5'?' · Escola':' · nível '+lv),[['','Sem escolha'],...all,...(stored&&!all.includes(stored)?[stored]:[])],stored||'')
 select.addEventListener('input',e=>e.stopPropagation())
 select.onchange=()=>{
 if(job===r.first)vals.subclass.value=select.value
 else{extra[job]=select.value;vals.paths.value=JSON.stringify(extra)}
 update()
 }
 if(n<lv)ui.desc(col,'Escolha antecipada. Efeitos a partir do nível '+lv+'.')
 if(stored&&all.includes(stored))button(col,'Ajustar '+stored,()=>adjust('sub:'+job+':'+stored))
 }
 
 }
 info.style.whiteSpace='pre-line';info.textContent=r.benefits.lines.join('\n')
 render()
 }
 return show
}
