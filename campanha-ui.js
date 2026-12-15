'use strict'
// Taverna das Lendas · Correio, linha do tempo, missões com consequências, rotinas e clima do calendário.
;(()=>{
const L=()=>state?.lendas||{}
const send=data=>sync({id:'',...data})
const when=t=>new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
const PERIODS=['Manhã','Tarde','Noite','Madrugada'],WEEK=['1º dia','2º dia','3º dia','4º dia','5º dia','6º dia','7º dia']
const reopen=fn=>{document.querySelector('dialog.studio[open]')?.close();fn()}
let pick=null
document.addEventListener('click',ev=>{if(!pick||!board.contains(ev.target))return;ev.stopImmediatePropagation();ev.preventDefault();const fn=pick;pick=null;modeBar.textContent='';fn(coords(ev))},true)

// ───────────── Correio ─────────────
function mailPanel(){
 const {body}=box('Correio')
 const list=L().letters||[]
 const inbox=detailsBox(body,'Recebidas e enviadas · '+list.length,true)
 if(!list.length)ui.desc(inbox,'Nenhuma carta ainda.')
 for(const x of [...list].reverse()){
 const card=detailsBox(inbox,(x.read===false?'✉ ':'')+x.kind+' · '+x.title+' · de '+x.from+' · '+when(x.at),x.read===false)
 if(x.seal)ui.desc(card,'Selo: '+x.seal)
 if(x.gone)ui.desc(card,'A tinta sumiu depois da leitura.')
 else if(x.read===false&&!x.mine)button(card,'Abrir o selo e ler',async()=>{if(await send({action:'lendasLetterRead',letter:x.id}))reopen(mailPanel)})
 else ui.el(card,'p',x.text,'lendasRiddle')
 if(x.vanish&&!x.gone)ui.desc(card,'Esta mensagem some um minuto depois de lida.')
 if(x.readBy)ui.desc(card,'Para '+x.to.join(', ')+' · lida por '+(x.readBy.join(', ')||'ninguém ainda'))
 if(x.mine||state.gm)button(card,'Apagar',async()=>{if(confirm('Apagar a carta?')&&await send({action:'lendasLetterDelete',letter:x.id}))reopen(mailPanel)})
 }
 const write=detailsBox(body,'Escrever',!list.length)
 const g=ui.cols(write)
 const kind=ui.select(g,'Tipo',['Carta','Pergaminho','Bilhete','Diário'])
 const mine=state.party.filter(t=>t.edit&&!t.npc||state.gm&&t.edit)
 const from=ui.select(g,'Assinar como',[...(state.gm?[['','Assinatura livre']]:[]),...mine.map(t=>[t.id,t.name])])
 const sign=state.gm?ui.input(g,'Assinatura livre','Mestre'):null
 const title=ui.input(g,'Título',''),seal=ui.input(g,'Selo (opcional)','')
 const txt=ui.input(write,'Mensagem','','area');txt.rows=4;txt.maxLength=2000
 ui.desc(write,'Destinatários')
 const boxes=(state.mailbox||[]).map(r=>[r.user,ui.input(write,(r.gm?'Mestre · ':'')+r.user+(r.names.length?' ('+r.names.join(', ')+')':''),'','checkbox')])
 const vanish=ui.input(write,'Some depois de lida','','checkbox')
 ui.action(write,'Enviar',async()=>{
 if(await send({action:'lendasLetter',id:from.value,kind:kind.value,title:title.value,text:txt.value,seal:seal.value,signature:sign?.value,vanish:vanish.checked,to:boxes.filter(([,b])=>b.checked).map(([u])=>u)}))reopen(mailPanel)
 })
}

// ───────────── Linha do tempo ─────────────
async function timelinePanel(){
 const {d,body}=box('Linha do tempo')
 const l=L(),gm=state.gm
 const entries=(await request(url,{action:'ledger'})).entries||[]
 // Resumo para retomar
 const sessions=l.sessions||[]
 const last=sessions.at(-1)
 const recap=detailsBox(body,last?'Para retomar · '+last.label+' · '+when(last.at):'Para retomar',true)
 if(!last)ui.desc(recap,gm?'Ao fim da sessão, guarde o resumo. Na próxima, todos encontram aqui o que aconteceu.':'O mestre ainda não guardou um resumo.')
 else{
 if(last.note)ui.el(recap,'p','Nota do mestre: '+last.note,'lendasWarn')
 if(last.missions.length)ui.el(recap,'p','Missões em aberto: '+last.missions.join(' · '))
 if(last.threads.length)ui.el(recap,'p','Pendências: '+last.threads.join(' · '))
 ui.el(recap,'p','Grupo: '+last.party.map(p=>p.name+' '+p.hp+'/'+p.max+' PV').join(' · '))
 const lines=detailsBox(recap,'Últimos acontecimentos · '+last.lines.length)
 for(const [who,t] of last.lines)ui.el(lines,'p',who+' — '+t)
 for(const old of sessions.slice(0,-1).reverse())detailsBox(recap,old.label+' · '+when(old.at)).append(...old.lines.map(([w,t])=>{const p=document.createElement('p');p.textContent=w+' — '+t;return p}))
 }
 if(gm){
 const g=ui.cols(recap),label=ui.input(g,'Nome da sessão','Sessão '+(sessions.length+1)),note=ui.input(g,'Nota privada para você','')
 ui.action(recap,'Encerrar sessão e guardar resumo',async()=>{if(await send({action:'lendasSessionMark',label:label.value,note:note.value}))reopen(timelinePanel)})
 }
 // Registros por personagem e no mapa
 const links=l.entryLinks||{}
 const filter=ui.select(body,'Mostrar registros de',[['','Todos'],...state.party.map(t=>[t.id,t.name])])
 const list=ui.el(body,'div',null,'lendasList')
 function draw(){
 list.replaceChildren()
 for(const e of [...entries].sort((a,b)=>(a.created||a.time)-(b.created||b.time))){
 const ln=links[e.id]
 if(filter.value&&!ln?.who?.includes(filter.value))continue
 const card=detailsBox(list,(e.type||'Registro')+' · '+e.title+(e.done?' ✓':'')+(ln?.cell!=null?' · 📜 no mapa':''))
 if(e.text)ui.el(card,'p',e.text)
 if(ln?.who?.length)ui.desc(card,'Ligado a: '+ln.who.map(id=>state.party.find(t=>t.id===id)?.name).filter(Boolean).join(', '))
 if(gm){
 const who=state.party.map(t=>{const c=ui.input(card,t.name,'','checkbox');c.checked=!!ln?.who?.includes(t.id);return [t.id,c]})
 const r=ui.row(card)
 const save=cell=>send({action:'lendasEntryLink',entry:e.id,who:who.filter(([,c])=>c.checked).map(([id])=>id),cell})
 button(r,'Ligar às fichas marcadas',()=>save(ln?.cell??''))
 button(r,'Marcar no mapa',()=>{d.close();modeBar.textContent='Clique no lugar de '+e.title;pick=p=>save(p.x+18*p.y)})
 if(ln?.cell!=null)button(r,'Tirar do mapa',()=>save(''))
 if(e.type==='Missão')missionBox(card,e,entries)
 }
 }
 }
 filter.onchange=draw;draw()
}
function missionBox(parent,m,entries){
 const box2=detailsBox(parent,'Consequências e recompensa'+(m.rewarded?' · entregue':''))
 if(!m.paths?.length)ui.desc(box2,'Sem caminhos. A recompensa usa o primeiro bloco abaixo.')
 const paths=m.paths?.length?m.paths:['']
 const forms=paths.map(p=>{
 const o=m.outcomes?.[p]||{}
 const f=detailsBox(box2,(p||'Recompensa')+(m.choice===p?' · escolhido':''),m.choice===p)
 const g=ui.cols(f)
 const gold=ui.input(g,'PO',o.gold||0,'number'),xp=ui.input(g,'XP por pessoa',o.xp||0,'number'),fac=ui.input(g,'Facção',o.faction||''),rep=ui.input(g,'Reputação',o.rep||0,'number')
 const txt=ui.input(f,'O que acontece',o.text||'')
 const reveal=entries.filter(e=>e.private&&!e.recipient&&e.id!==m.id).map(e=>{const c=ui.input(f,'Revelar: '+e.title,'','checkbox');c.checked=!!o.reveal?.includes(e.id);return [e.id,c]})
 return [p,{gold,xp,fac,rep,txt,reveal}]
 })
 ui.action(box2,'Guardar consequências',()=>send({action:'lendasMissionPlan',entry:m.id,outcomes:Object.fromEntries(forms.map(([p,f])=>[p,{gold:+f.gold.value,xp:+f.xp.value,faction:f.fac.value,rep:+f.rep.value,text:f.txt.value,reveal:f.reveal.filter(([,c])=>c.checked).map(([id])=>id)}]))}))
 if(!m.rewarded){
 ui.desc(box2,m.done?'Missão concluída. Confirme quem participou para entregar.':'Conclua a missão em Crônicas para liberar a entrega.')
 const heroes=state.party.filter(t=>!t.npc).map(t=>{const c=ui.input(box2,t.name,'','checkbox');c.checked=true;return [t.id,c]})
 ui.action(box2,'Entregar recompensa',()=>send({action:'lendasMissionReward',entry:m.id,targets:heroes.filter(([,c])=>c.checked).map(([id])=>id)}))
 }
}

// ───────────── Rotinas e calendário ─────────────
function routinePanel(){
 const {body}=box('Rotinas e calendário')
 const l=L()
 ui.desc(body,'Dia '+(l.day||1)+' do calendário · '+WEEK[l.weekday||0]+' da semana'+(state.gm?' · avance os dias em Mundo':''))
 const today=new Set(l.routinesToday||[])
 for(const r of l.routines||[]){
 const card=detailsBox(body,(state.gm&&!today.has(r.id)?'(folga hoje) ':'')+r.npc+(state.gm&&!r.public?' · secreta':''),true)
 for(const p of PERIODS)if(r.plan[p])ui.el(card,'p',p+': '+r.plan[p])
 if(state.gm)button(card,'Apagar',async()=>{if(await send({action:'lendasRoutine',remove:true,routine:r.id}))reopen(routinePanel)})
 }
 if(!(l.routines||[]).length)ui.desc(body,state.gm?'Cadastre onde cada PdM está em cada período do dia.':'Nenhuma rotina conhecida hoje.')
 if(!state.gm)return
 const add=detailsBox(body,'Nova rotina')
 const g=ui.cols(add),npc=ui.input(g,'PdM','')
 const plan=Object.fromEntries(PERIODS.map(p=>[p,ui.input(g,p,'')]))
 const days=WEEK.map((w,i)=>{const c=ui.input(add,w,'','checkbox');c.checked=true;return [i,c]})
 const pub=ui.input(add,'Os jogadores sabem desta rotina','','checkbox')
 ui.action(add,'Guardar rotina',async()=>{if(await send({action:'lendasRoutine',npc:npc.value,public:pub.checked,days:days.filter(([,c])=>c.checked).map(([i])=>i),plan:Object.fromEntries(PERIODS.map(p=>[p,plan[p].value]))}))reopen(routinePanel)})
 const follow=ui.input(body,'Clima do mapa segue o clima da região a cada dia do calendário','','checkbox');follow.checked=!!l.weatherFollow
 follow.onchange=()=>send({action:'lendasWeatherFollow',on:follow.checked})
}

function overlay(){
 board.querySelectorAll('.chronFeat').forEach(el=>el.remove())
 for(const [,v] of Object.entries(L().entryLinks||{})){
 if(v.cell==null)continue
 const el=ui.el(board,'span','📜','mapFeat chronFeat');positionGrid(el,v.cell%18,Math.floor(v.cell/18),state.ext);el.title=v.title
 }
}
const mail=launch('Correio',mailPanel),tl=launch('Linha do tempo',timelinePanel),rt=launch('Rotinas',routinePanel)
mail.dataset.group='Sessão';tl.dataset.group='Mundo';rt.dataset.group='Mundo'
document.querySelector('#toolGroups button.active')?.click()
const baseRender=render
render=function(){
 baseRender()
 const unread=(L().letters||[]).filter(x=>x.read===false).length
 mail.textContent=unread?'Correio · '+unread:'Correio'
 try{overlay()}catch(e){console.error(e)}
}
})()
