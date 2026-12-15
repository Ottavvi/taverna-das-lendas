'use strict';
(()=>{
 const open=launch('Encontros',()=>show(false))
 open.hidden=true
 window.refreshEncounter=()=>{
 open.hidden=!state.gm
 const plan=state.encounter
 const active=plan&&!plan.paid?plan.enemies.filter(e=>{
 const t=state.party.find(x=>x.id===e.id)
 return e.threshold&&t?.hp>0&&t.hp<=e.threshold
 }):[]
 open.textContent=active.length?'Encontros · '+active.length+' em fase especial':'Encontros'
 }
 function show(fresh){
 const previous=state.encounter,plan=fresh?null:previous
 const {body,d}=box('Encontros · '+state.edition)
 const group=state.party.filter(t=>!t.npc),monsters=state.party.filter(t=>t.npc)
 if(!group.length||!monsters.length){ui.desc(body,'Adicione à mesa pelo menos um personagem e uma criatura. Use o Compêndio ou marque Criatura ao criar a ficha.');return}
 const form=ui.el(body,'fieldset')
 form.style.minWidth='0'
 form.disabled=!!plan?.paid
 const name=ui.input(form,'Nome do encontro',plan?.title||'Novo encontro')
 const goal=ui.input(form,'Meta de XP total para o grupo (opcional)','','number')
 goal.min=1
 ui.desc(form,'A comparação usa sua meta de XP bruto, sem multiplicadores de edição. Os tipos Elite e Chefe são marcadores e não alteram atributos.')
 heading(form,'Participantes')
 const participants=group.map(t=>{
 const check=ui.input(form,t.name+' · nível '+(t.fields?.level||1),'','checkbox')
 check.checked=!plan||plan.heroes.includes(t.id)
 return {t,check}
 })
 heading(form,'Criaturas')
 const enemies=monsters.map(t=>{
 const saved=plan?.enemies.find(e=>e.id===t.id)
 const panel=detailsBox(form,t.name+' · '+t.hp+' PV',!!saved||monsters.length<4)
 const grid=ui.cols(panel)
 const check=ui.input(grid,'Incluir '+t.name,'','checkbox')
 check.checked=!plan||!!saved
 const variant=ui.select(grid,'Tipo',['Comum','Elite','Chefe'],saved?.variant||'Comum')
 const xp=ui.input(grid,'XP da criatura',saved?.xp??t.fields?.rewardXP??0,'number')
 const threshold=ui.input(grid,'Fase especial em PV iguais ou abaixo de',saved?.threshold||0,'number')
 xp.min=threshold.min=0;xp.max=1000000;threshold.max=999
 const phase=ui.input(panel,'Efeito da fase para o mestre',saved?.phase||'')
 phase.maxLength=200
 return {t,check,variant,xp,threshold,phase}
 })
 const summary=ui.el(body,'div',null,'compareLine')
 const active=ui.el(body,'div')
 function draft(){
 return {title:name.value,version:previous?.version||'',newPlan:fresh,heroes:participants.filter(x=>x.check.checked).map(x=>x.t.id),
 enemies:enemies.filter(x=>x.check.checked).map(x=>({id:x.t.id,xp:+x.xp.value,threshold:+x.threshold.value,variant:x.variant.value,phase:x.phase.value}))}
 }
 const actions=ui.row(body)
 const save=ui.action(actions,'Salvar encontro',async()=>{
 if(!form.querySelector(':invalid')&&await sync({id:'',action:'planEncounter',...draft()})){d.close();show(false)}
 else form.querySelector(':invalid')?.reportValidity()
 })
 save.hidden=!!plan?.paid
 const pay=ui.action(actions,'Distribuir XP',async()=>{
 if(confirm('Concluir e conceder a recompensa a todos os participantes selecionados? '+summary.textContent)&&await sync({id:'',action:'awardEncounter',version:plan.version})){d.close();show(false)}
 })
 pay.hidden=!plan||!!plan.paid
 if(plan?.paid)ui.desc(body,'Distribuição registrada · '+plan.paid.share+' XP por personagem · sobra de '+plan.paid.remainder+' XP.')
 if(plan)button(actions,'Novo encontro',()=>{if(plan.paid||confirm('Ao salvar um novo encontro, o plano atual será substituído. Continuar?')){d.close();show(true)}})
 function preview(){
 const x=draft(),n=x.heroes.length,total=x.enemies.reduce((a,e)=>a+e.xp,0)
 const ratio=+goal.value>0?' · '+Math.round(100*total/+goal.value)+'% da meta':''
 summary.textContent=total+' XP brutos · '+n+' participantes'+(n?' · '+Math.floor(total/n)+' XP por personagem · sobra de '+total%n:'')+ratio
 active.replaceChildren()
 for(const e of x.enemies){
 const t=monsters.find(m=>m.id===e.id)
 if(t.hp>0&&e.threshold>=t.hp)ui.desc(active,t.name+' · Fase especial · '+(e.phase||'Confira a ficha.'))
 }
 pay.disabled=!plan||!n||total<n||plan.title!==x.title||JSON.stringify(plan.heroes)!==JSON.stringify(x.heroes)||JSON.stringify(plan.enemies)!==JSON.stringify(x.enemies)
 if(plan&&!plan.paid&&pay.disabled)ui.desc(active,'Confira o XP e salve as alterações antes da distribuição.')
 }
 form.oninput=preview;preview()
 const suggestion=ui.input(body,'Sugestão tática privada · revise antes de usar','','area')
 ui.action(body,'Consultar IA local',async()=>{
 const x=draft()
 const stats=state.party.filter(t=>x.heroes.includes(t.id)||x.enemies.some(e=>e.id===t.id)).map(t=>(t.npc?'Criatura':'Personagem')+' · '+t.name+' · PV '+t.hp+' · CA '+t.ac)
 const result=await request(url,{action:'narrator',input:'Sugira três opções de condução para este encontro de RPG, incluindo uma solução sem combate. Não altere a mesa. '+stats.join(' / ')})
 suggestion.value=result.answer
 })
 button(body,'Levar rascunho ao chat',()=>{if(suggestion.value&&confirm('O rascunho pode conter segredos. Copiar para o campo do chat sem enviar?')){msg.value=suggestion.value.slice(0,800);d.close();msg.focus()}})
 }
})()
