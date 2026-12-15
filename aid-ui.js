'use strict';
(()=>{
 const open=launch('Apoio',()=>{
 const {body,send}=box('Apoio entre personagens')
 const own=state.party.filter(t=>t.edit),name=id=>state.party.find(t=>t.id===id)?.name||'Participante'
 const pending=ui.el(body,'div')
 function inbox(){
 pending.replaceChildren()
 for(const x of state.offers||[]){
 const row=ui.row(pending)
 ui.el(row,'span',name(x.from)+' → '+name(x.to)+' · '+x.label+' × '+x.amount)
 if(own.some(t=>t.id===x.to)){
 for(const accept of [true,false])ui.action(row,accept?'Aceitar':'Recusar',()=>send({id:x.to,action:'resolveAid',offer:x.id,accept}))
 }else ui.desc(row,'Aguardando resposta')
 }
 }
 inbox()
 ui.action(pending.parentElement,'Atualizar ofertas',async()=>{await sync();inbox()})
 if(!own.length)return ui.desc(body,'Escolha uma ficha na mesa.')
 const who=ui.select(body,'Origem',own.map(t=>[t.id,t.name]),own.some(t=>t.id===selected)?selected:own[0].id)
 const panel=ui.el(body,'div')
 function render(){
 panel.replaceChildren()
 const c=own.find(t=>t.id===who.value)
 if(c.aid?.courage?.until>Date.now())ui.desc(panel,'Coragem +'+c.aid.courage.value+' no ataque e no dano. Encerre ao terminar a duração na mesa. Limite técnico de 24 horas.')
 if(c.aid?.die?.until>Date.now()){
 ui.desc(panel,'Inspiração d'+c.aid.die.value+' · use após um teste elegível, antes de concluir a ação. Na edição 2024, confirme a falha.')
 const rolls=state.log.filter(t=>t[5]?.actor===c.id&&t[5].at>=c.aid.die.since&&!t[5].audience&&!t[5].inspired&&t[5].terms?.[0]?.sides===20).reverse()
 if(rolls.length){
 const test=ui.select(panel,'Teste público',rolls.map(t=>[t[4],t[1]+' · '+t[2]]))
 ui.action(panel,'Usar inspiração',()=>{
 if(state.edition==='2024'&&!confirm('O teste falhou?'))return
 return send({action:'spendInspiration',id:c.id,roll:test.value,failed:true})
 })
 }
 }
 if(c.aid?.die||c.aid?.courage)button(panel,'Encerrar bônus recebidos',()=>send({action:'endAid',id:c.id}))
 let choices=[]
 try{choices=Aid.get(c,state.edition)}catch(e){return ui.desc(panel,e.message)}
 if(!choices.length)return ui.desc(panel,'Sem recursos de apoio disponíveis nesta ficha. Na 3.5, Inspirar coragem requer 3 graduações em Atuação.')
 const recipients=state.party.filter(t=>t!==c)
 if(!recipients.length)return ui.desc(panel,'Adicione outro participante à mesa.')
 const target=ui.select(panel,'Destinatário',recipients.map(t=>[t.id,t.name]))
 const type=ui.select(panel,'Recurso',choices.map(x=>[x.key,x.label+' · '+x.remaining+' restantes']))
 const amount=ui.input(panel,'Quantidade',1,'number');amount.min=1
 type.onchange=()=>{amount.value=1;amount.max=choices.find(x=>x.key===type.value).limit;amount.parentElement.hidden=+amount.max===1};type.onchange()
 ui.desc(panel,'O destinatário ou o mestre aceita em Apoio. A oferta expira em cinco minutos. Confira alcance e condições antes de aceitar.')
 ui.action(panel,'Oferecer apoio',()=>{if(amount.reportValidity())return send({id:c.id,action:'offerAid',key:type.value,target:target.value,amount:amount.value})})
 }
 who.onchange=render;render()
 })
 window.refreshAid=()=>{
 const n=state?.offers?.filter(x=>state.party.some(t=>t.id===x.to&&t.edit)).length||0
 open.textContent=n?'Apoio · '+n:'Apoio'
 open.classList.toggle('gold',!!n)
 }
})()
