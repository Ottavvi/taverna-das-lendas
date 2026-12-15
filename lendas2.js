'use strict'
// Taverna das Lendas · Grupo (votações, cargos, resultados, conquistas), Laços e pendências, Restauração
;(()=>{
const L=()=>state?.lendas||{}
const send=data=>sync({id:'',...data})
const day=t=>new Date(t).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})
const when=t=>new Date(t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
const names=()=>[...new Set((state?.party||[]).map(t=>t.name))]

// ───────────── Restauração (mestre) ─────────────
async function undo(){
 const last=L().undo?.[0]
 if(!last)return alert('Nada para desfazer. As cópias automáticas são feitas durante o combate.')
 if(confirm('Desfazer "'+last.label+'" das '+when(last.at)+'?'))await send({action:'lendasUndo'})
}
function restorePanel(){
 const {body}=box('Restauração do combate')
 ui.desc(body,'Antes de cada ataque, dano, movimento ou troca de turno durante o combate, a mesa guarda uma cópia de PV, posições, condições e iniciativa. As 15 mais recentes ficam aqui.')
 const pts=detailsBox(body,'Pontos de restauração',true)
 const r=ui.row(pts)
 const label=ui.input(r,'Nome do ponto','Antes do chefe')
 ui.action(r,'Criar ponto agora',()=>send({action:'lendasPoint',label:label.value}))
 if(!(L().points||[]).length)ui.desc(pts,'Nenhum ponto criado.')
 for(const p of [...(L().points||[])].reverse()){
 const row=ui.row(pts)
 ui.el(row,'span',p.label+' · '+when(p.at)+(p.round?' · rodada '+p.round:'')).style.flex=1
 button(row,'Voltar a este ponto',()=>{if(confirm('Voltar a "'+p.label+'"? PV, posições, condições e turno voltam a como estavam. Dá para desfazer depois.'))send({action:'lendasRestore',point:p.id})})
 button(row,'Apagar',()=>send({action:'lendasPointDelete',point:p.id}))
 }
 const hist=detailsBox(body,'Últimas cópias automáticas',true)
 const list=L().undo||[]
 if(!list.length)ui.desc(hist,'Nenhuma cópia ainda. Comece um combate para ativar.')
 list.forEach((u,i)=>ui.el(hist,'p',(i?'':'➤ ')+u.label+' · '+when(u.at)+(u.round?' · rodada '+u.round:'')))
 if(list.length)ui.action(hist,'↶ Desfazer o mais recente',undo)
}

// ───────────── Grupo: votações, cargos, resultados e conquistas ─────────────
function achievements(){
 const l=L(),out=[]
 const add=(title,who,desc)=>out.push({title,who,desc})
 for(const [who,dice] of Object.entries(l.stats||{})){
 const d=dice.d20||{rolls:0,max:0,min:0}
 if(d.max>=1)add('Primeiro 20 natural',who,'Tirou um 20 natural.')
 if(d.max>=5)add('Abençoado pelos dados',who,'Cinco 20 naturais.')
 if(d.min>=5)add('Amaldiçoado pelos dados',who,'Cinco 1 naturais. Coragem!')
 const total=Object.values(dice).reduce((n,v)=>n+v.rolls,0)
 if(total>=100)add('Cem rolagens',who,'Rolou 100 dados ou mais.')
 }
 const res=l.results||[],wins=res.filter(r=>r.outcome==='Vitória').length
 if(wins>=1)add('Primeira vitória','Grupo','Venceram o primeiro encontro registrado.')
 if(wins>=10)add('Veteranos','Grupo','Dez vitórias registradas.')
 if(res.some(r=>r.outcome==='Acordo'))add('Diplomatas','Grupo','Resolveram um encontro com acordo.')
 if(res.some(r=>r.outcome==='Fuga'))add('Quem foge vive','Grupo','Escaparam com vida de um encontro.')
 if(res.some(r=>r.outcome==='Derrota'))add('Cicatrizes','Grupo','Sobreviveram a uma derrota.')
 if((l.memorial||[]).length)add('Em memória','Grupo','O memorial ganhou o primeiro nome.')
 if((l.moments||[]).filter(m=>m.approved).length>=5)add('Contadores de histórias','Grupo','Cinco momentos memoráveis guardados.')
 return out
}
function groupPanel(){
 const {body}=box('Grupo')
 const l=L()

 const polls=detailsBox(body,'Votações e conselhos',true)
 const open=(l.polls||[]).filter(p=>p.open),closed=(l.polls||[]).filter(p=>!p.open).slice(-5).reverse()
 if(!open.length)ui.desc(polls,'Nenhuma votação aberta.')
 for(const p of [...open,...closed]){
 const card=ui.el(polls,'div',null,'lendasPoll'+(p.open?'':' closed'))
 ui.el(card,'strong',p.question+(p.secret?' · voto secreto':'')+(p.open?'':' · encerrada'))
 const total=p.counts.reduce((a,b)=>a+b,0)||1
 p.options.forEach((o,i)=>{
 const row=ui.el(card,'div',null,'lendasPollRow')
 const bar=ui.el(row,'i');bar.style.setProperty('--fill',(p.counts[i]/total*100)+'%')
 ui.el(row,'span',o+' · '+p.counts[i]+(p.voters?.length?' ('+p.voters.filter(v=>v[1]===i).map(v=>v[0]).join(', ')+')':''))
 if(p.open)button(row,p.mine===i?'✓ Seu voto':'Votar',()=>send({action:'lendasVote',poll:p.id,option:i}))
 })
 if(p.open&&(state.gm||p.mineOwner))button(card,'Encerrar e anunciar',()=>send({action:'lendasPollClose',poll:p.id}))
 }
 const f=ui.el(polls,'fieldset');ui.el(f,'legend','Nova votação')
 const q=ui.input(f,'Pergunta','Quem lidera o grupo?')
 const opts=ui.input(f,'Opções · uma por linha',state.party.filter(t=>!t.npc&&!t.fields?.companionOf).map(t=>t.name).join('\n'),'area');opts.rows=3
 const secret=ui.input(f,'Voto secreto','','checkbox')
 ui.action(f,'Abrir votação',()=>send({action:'lendasPoll',question:q.value,options:opts.value,secret:secret.checked}))

 const roles=detailsBox(body,'Cargos e responsabilidades')
 const current=Object.entries(l.roles||{})
 if(current.length){const ul=ui.el(roles,'ul');for(const [k,v] of current)ui.el(ul,'li',k+': '+v)}
 else ui.desc(roles,'Nenhum cargo definido.')
 if(state.gm){
 const area=ui.input(roles,'Um por linha, no formato Cargo: Nome',current.map(([k,v])=>k+': '+v).join('\n')||'Líder: \nTesoureiro: \nCartógrafo: \nGuarda da noite: ','area')
 ui.action(roles,'Salvar cargos',()=>send({action:'lendasRoles',roles:Object.fromEntries(area.value.split('\n').map(x=>x.split(':')).filter(x=>x.length>1).map(([k,...v])=>[k.trim(),v.join(':').trim()]))}))
 }

 const res=detailsBox(body,'Vitórias e derrotas')
 const list=l.results||[]
 const tally=['Vitória','Derrota','Fuga','Acordo'].map(o=>o+': '+list.filter(r=>r.outcome===o).length).join(' · ')
 ui.desc(res,list.length?tally:'Nenhum encontro registrado.')
 for(const r of [...list].reverse().slice(0,12)){
 const row=ui.row(res)
 ui.el(row,'span',day(r.at)+' · '+r.outcome+' · '+r.title+(r.note?' · '+r.note:'')).style.flex=1
 if(state.gm)button(row,'Retirar',()=>send({action:'lendasResult',remove:true,result:r.id}))
 }
 if(state.gm){
 const g=ui.cols(res)
 const title=ui.input(g,'Encontro',''),outcome=ui.select(g,'Resultado',['Vitória','Derrota','Fuga','Acordo']),note=ui.input(g,'Observação','')
 ui.action(res,'Registrar',()=>send({action:'lendasResult',title:title.value,outcome:outcome.value,note:note.value}))
 }

 const ach=detailsBox(body,'Conquistas',true)
 const got=achievements()
 if(!got.length)ui.desc(ach,'As conquistas aparecem com as rolagens, vitórias e momentos da campanha.')
 const grid=ui.el(ach,'div',null,'lendasAch')
 for(const a of got){const c=ui.el(grid,'article');ui.el(c,'strong','🏆 '+a.title);ui.el(c,'small',a.who+' · '+a.desc)}
}

// ───────────── Laços e pendências ─────────────
const KINDS=['Pendência','Promessa','Profecia','Desaparecido','Juramento','Contrato','Dívida','Rivalidade','Segredo']
function alerts(t){
 const out=[]
 if(t.status!=='aberto')return out
 if(t.due&&new Date(t.due+'T23:59:59')<new Date())out.push('prazo vencido')
 if(Date.now()-t.touched>21*86400000)out.push('parado há mais de 3 semanas')
 return out
}
window.lendasAlerts=()=>(L().threads||[]).filter(t=>alerts(t).length)
function threadForm(parent,t){
 const g=ui.cols(parent)
 const kind=ui.select(g,'Tipo',KINDS,t?.kind||'Pendência')
 const title=ui.input(g,'Título',t?.title||'');title.maxLength=100
 const who=ui.input(g,'Envolvidos',t?.who||'')
 const due=ui.input(g,'Prazo (opcional)',t?.due||'','date')
 const txt=ui.input(parent,'Detalhes',t?.text||'','area');txt.rows=2
 const status=ui.select(parent,'Situação',[['aberto','Em aberto'],['resolvido','Resolvido']],t?.status||'aberto')
 let secret
 if(state.gm){secret=ui.input(parent,'Só o mestre vê','','checkbox');secret.checked=!!t?.secret}
 ui.action(parent,t?'Salvar':'Anotar',()=>send({action:'lendasThread',thread:t?.id,kind:kind.value,title:title.value,who:who.value,due:due.value,text:txt.value,status:status.value,secret:!!secret?.checked}))
}
function bondsPanel(){
 const {body}=box('Laços e pendências')
 const l=L()
 const th=detailsBox(body,'Promessas, profecias e assuntos pendentes',true)
 ui.desc(th,'Tudo o que a história deixou em aberto. Aparece um aviso quando o prazo vence ou quando o assunto fica mais de 3 semanas sem ser mexido.')
 const threads=[...(l.threads||[])].sort((a,b)=>(a.status>b.status)-(a.status<b.status)||alerts(b).length-alerts(a).length||b.touched-a.touched)
 for(const t of threads){
 const card=detailsBox(th,(t.status==='resolvido'?'✓ ':'')+t.kind+' · '+t.title+(t.secret?' · secreto':'')+(alerts(t).length?' · ⚠ '+alerts(t).join(', '):''))
 if(t.who)ui.el(card,'p','Envolvidos: '+t.who)
 if(t.text)ui.el(card,'p',t.text)
 if(t.due)ui.el(card,'p','Prazo: '+new Date(t.due+'T12:00').toLocaleDateString('pt-BR'))
 if(state.gm||t.mine){threadForm(card,t);button(card,'Apagar',()=>{if(confirm('Apagar esta anotação?'))send({action:'lendasThreadDelete',thread:t.id})})}
 }
 const add=detailsBox(th,'+ Nova anotação');threadForm(add)

 const bonds=detailsBox(body,'Laços e afinidade')
 const scale=v=>(v>0?'+':'')+v
 if(!(l.bonds||[]).length)ui.desc(bonds,'Nenhum laço registrado.')
 for(const b of l.bonds||[]){
 const row=ui.row(bonds)
 ui.el(row,'span',b.from+' → '+b.to+' · afinidade '+scale(b.affinity)+' · confiança '+scale(b.trust)+(b.note?' · '+b.note:'')+(b.secret?' · secreto':'')).style.flex=1
 if(state.gm)button(row,'Retirar',()=>send({action:'lendasBond',remove:true,bond:b.id}))
 }
 if(state.gm){
 const g=ui.cols(bonds)
 const from=ui.input(g,'De',''),to=ui.input(g,'Para','')
 const dl=ui.el(bonds,'datalist');dl.id='lendasNames';for(const n of names())ui.el(dl,'option').value=n
 from.setAttribute('list',dl.id);to.setAttribute('list',dl.id)
 const aff=ui.select(g,'Afinidade',[3,2,1,0,-1,-2,-3].map(v=>[String(v),scale(v)]),'0'),trust=ui.select(g,'Confiança',[3,2,1,0,-1,-2,-3].map(v=>[String(v),scale(v)]),'0')
 const note=ui.input(bonds,'Observação','')
 const secret=ui.input(bonds,'Só o mestre vê','','checkbox')
 ui.action(bonds,'Salvar laço',()=>send({action:'lendasBond',from:from.value,to:to.value,affinity:+aff.value,trust:+trust.value,note:note.value,secret:secret.checked}))
 }

 const fame=detailsBox(body,'Fama e infâmia')
 const entries=Object.entries(l.fame||{})
 if(!entries.length)ui.desc(fame,'Ninguém ficou famoso ainda.')
 for(const [n,v] of entries)ui.el(fame,'p',n+' · fama '+v.fame+' · infâmia '+v.infamy)
 if(state.gm){
 const g=ui.cols(fame)
 const who=ui.select(g,'Quem',names()),f=ui.input(g,'Fama (0 a 20)',0,'number'),i=ui.input(g,'Infâmia (0 a 20)',0,'number')
 who.onchange=()=>{const cur=l.fame?.[who.value];f.value=cur?.fame||0;i.value=cur?.infamy||0};who.onchange()
 ui.action(fame,'Salvar',()=>send({action:'lendasFame',name:who.value,fame:+f.value,infamy:+i.value}))
 }
}

// ───────────── Botões ─────────────
const gmOnly=[launch('↶ Desfazer',undo),launch('Restauração',restorePanel)]
const grp=launch('Grupo',groupPanel),bnd=launch('Laços e pendências',bondsPanel)
for(const b of gmOnly)b.hidden=true
gmOnly.forEach(b=>b.dataset.group='Mestre');grp.dataset.group='Sessão';bnd.dataset.group='Mundo'
document.querySelector('#toolGroups button.active')?.click()
const baseRender=render
render=function(){
 baseRender()
 for(const b of gmOnly)b.hidden=!state.gm
 const due=window.lendasAlerts().length
 bnd.textContent='Laços e pendências'+(due?' · ⚠ '+due:'')
}
})()
