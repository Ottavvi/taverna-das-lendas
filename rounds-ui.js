'use strict';
(()=>{
 const b=launch('Reações',()=>{
 const {body,send}=box('Reações e duração')
 if(!state.round){ui.desc(body,'Role a iniciativa em Combate para começar.');return}
 const p=state.pending
 if(p){
 const target=state.party.find(t=>t.id===p.target)
 heading(body,(target?.name||'Alvo')+' · '+p.damage+' de dano pendente')
 ui.desc(body,'Confira se o alvo vê o atacante e se o equipamento permite a reação. Passar aplica o dano sem gastar a reação.')
 const row=ui.row(body)
 for(const choice of [...p.choices,'Passar'])ui.action(row,choice,()=>send({action:'resolveReaction',event:p.id,id:p.target,choice}))
 }
 for(const t of state.party.filter(x=>x.edit)){
 const old=state.edition==='3.5'
 const head=detailsBox(body,t.name+' · '+(old?'Oportunidades usadas · '+(t.opportunities||0):t.reacted?'Reação usada':'Reação livre'),true)
 for(const x of t.conditions||[])ui.desc(head,x.label+' · '+x.rounds+' × '+({start:'início do turno',end:'fim do turno',round:'virada da rodada'}[x.phase||'round']))
 if(t.guard)ui.desc(head,'Defesa corpo a corpo +'+t.guard+' até seu próximo turno.')
 for(const [key,v] of Object.entries(t.aid||{}))if(v.until>Date.now())ui.desc(head,(key==='die'?'Inspiração':'Coragem')+' · '+(v.rounds?v.rounds+' rodadas':'ativa'))
 if(!old&&!t.reacted&&!p)button(head,'Registrar outra reação',()=>send({action:'spendReaction',id:t.id,turnKey:state.turnKey}))
 if(old&&t.aid?.courage&&!t.aid.courage.rounds)button(head,'Encerrar canto · manter por 5 rodadas',()=>send({action:'endSong',id:t.id}))
 }
 ui.desc(body,'Ataque de oportunidade fica em Combate. Verifique o gatilho e alcance antes da rolagem.')
 })
 window.roundBadge=()=>{b.textContent=state?.pending?'Reações · dano pendente':'Reações';b.classList.toggle('gold',!!state?.pending)}
})()
