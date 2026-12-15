'use strict'
// Taverna das Lendas · Enigmas, Investigação e Viagem
;(()=>{
const L=()=>state?.lendas||{}
const send=data=>sync({id:'',...data})

// ───────────── Enigmas ─────────────
function puzzleForm(parent,p){
 const g=ui.cols(parent)
 const title=ui.input(g,'Título',p?.title||''),kind=ui.select(g,'Tipo',['Palavra','Combinação','Sequência de runas'],p?.kind||'Palavra')
 const answer=ui.input(g,'Resposta (sem acentos e maiúsculas contarem)',p?.answer||'')
 const limit=ui.input(g,'Tentativas (0 = sem limite)',p?.limit||0,'number')
 const prompt=ui.input(parent,'Enunciado que o grupo vê',p?.prompt||'','area');prompt.rows=3
 const hint=ui.input(parent,'Dica (você revela quando quiser)',p?.hint||'')
 const reward=ui.input(parent,'O que acontece ao resolver (aparece só depois)',p?.reward||'','area');reward.rows=2
 const door=ui.select(parent,'Abrir uma porta ao resolver',[['','Nenhuma'],...((state.ext?.blocks)||[]).filter(b=>b.type!=='open').map(b=>[String(b.cell),({door:'Porta',wall:'Parede',secret:'Porta secreta'})[b.type]+' na coluna '+(b.cell%18+1)+', linha '+(Math.floor(b.cell/18)+1)])],p?.door!=null?String(p.door):'')
 ui.action(parent,p?'Salvar enigma':'Criar enigma',()=>send({action:'lendasPuzzle',puzzle:p?.id,title:title.value,kind:kind.value,answer:answer.value,limit:+limit.value,prompt:prompt.value,hint:hint.value,reward:reward.value,door:door.value}))
}
function puzzlesPanel(){
 const {body}=box('Enigmas')
 const list=L().puzzles||[]
 if(!list.length)ui.desc(body,state.gm?'Crie fechaduras de combinação, charadas e sequências de runas. Ao acertar, a recompensa aparece e uma porta do mapa pode abrir sozinha.':'Nenhum enigma por enquanto.')
 for(const p of [...list].reverse()){
 const card=detailsBox(body,(p.solved?'✓ ':'🔒 ')+p.title+' · '+p.kind,!p.solved)
 if(p.prompt)ui.el(card,'p',p.prompt,'lendasRiddle')
 if(p.hint)ui.el(card,'p','Dica: '+p.hint)
 if(p.solved){ui.el(card,'p','Resolvido por '+p.solved.who+'.');if(p.reward)ui.el(card,'p',p.reward,'lendasReward')}
 else{
 const r=ui.row(card)
 const guess=ui.input(r,p.kind==='Combinação'?'Números':p.kind==='Sequência de runas'?'Runas, na ordem':'Resposta','')
 ui.action(r,'Tentar',()=>send({action:'lendasPuzzleTry',puzzle:p.id,answer:guess.value}))
 if(p.left!=null)ui.desc(card,p.left+' tentativa(s) restante(s).')
 }
 if(p.tries.length)ui.desc(card,'Tentativas: '+p.tries.map(t=>t.who+' "'+t.guess+'"'+(t.ok?' ✓':'')).join(' · '))
 if(state.gm){
 const tools=ui.row(card)
 if(p.hint&&!p.hintShown)button(tools,'Revelar a dica',()=>send({action:'lendasPuzzleHint',puzzle:p.id}))
 button(tools,'Apagar',()=>{if(confirm('Apagar o enigma?'))send({action:'lendasPuzzleDelete',puzzle:p.id})})
 puzzleForm(detailsBox(card,'Editar'),p)
 }
 }
 if(state.gm)puzzleForm(detailsBox(body,'+ Novo enigma',!list.length))
}

// ───────────── Investigação ─────────────
function cluesPanel(){
 const {body}=box('Investigação')
 const clues=L().clues||[]
 const board=ui.el(body,'div',null,'lendasBoard')
 if(!clues.length)ui.desc(board,state.gm?'Cadastre pistas, evidências e depoimentos. Só aparecem para o grupo depois de reveladas. Marcar como verdadeira ou falsa fica só com você.':'Nenhuma pista revelada ainda.')
 for(const c of clues){
 const card=ui.el(board,'article',null,'clue '+c.kind.toLowerCase()+(c.revealed?'':' hidden'))
 ui.el(card,'small',c.kind+(c.source?' · '+c.source:'')+(state.gm?(c.revealed?' · revelada':' · oculta')+(c.truth!=='?'?' · '+c.truth:''):''))
 ui.el(card,'strong',c.title)
 if(c.text)ui.el(card,'p',c.text)
 if(state.gm){
 const r=ui.row(card)
 button(r,c.revealed?'Ocultar':'Revelar',()=>send({action:'lendasClue',clue:c.id,kind:c.kind,title:c.title,text:c.text,source:c.source,truth:c.truth,revealed:!c.revealed}))
 button(r,'Apagar',()=>{if(confirm('Apagar a pista?'))send({action:'lendasClueDelete',clue:c.id})})
 }
 }
 // Depoimentos lado a lado, agrupados por quem falou.
 const talks=clues.filter(c=>c.kind==='Depoimento'&&c.source)
 if(talks.length>1){
 const cmp=detailsBox(body,'Comparar depoimentos')
 const by={};for(const t of talks)(by[t.source]??=[]).push(t)
 const grid=ui.el(cmp,'div',null,'lendasCompare')
 for(const [src,items] of Object.entries(by)){const col=ui.el(grid,'div');ui.el(col,'strong',src);for(const t of items)ui.el(col,'p',t.title+(t.text?': '+t.text:''))}
 }
 const hyp=detailsBox(body,'Minhas hipóteses (só você vê)',true)
 for(const h of L().hypotheses||[]){
 const row=ui.el(hyp,'div',null,'petRow')
 const info=ui.el(row,'div');ui.el(info,'strong',['','Palpite','Provável','Quase certeza'][h.confidence]+' · '+h.text)
 ui.el(info,'small',h.clues.map(id=>clues.find(c=>c.id===id)?.title).filter(Boolean).join(' · ')||'Sem pistas ligadas')
 button(row,'Apagar',()=>send({action:'lendasHypothesis',remove:true,hypothesis:h.id}))
 }
 const f=ui.el(hyp,'fieldset');ui.el(f,'legend','Nova hipótese')
 const t=ui.input(f,'O que você acha que aconteceu?','','area');t.rows=2
 const conf=ui.select(f,'Confiança',[['1','Palpite'],['2','Provável'],['3','Quase certeza']],'2')
 const checks=ui.el(f,'div',null,'lendasChecks')
 const picks=clues.filter(c=>c.revealed||state.gm).map(c=>{const el=ui.input(checks,c.title,'','checkbox');el.dataset.id=c.id;return el})
 ui.action(f,'Guardar hipótese',()=>send({action:'lendasHypothesis',text:t.value,confidence:+conf.value,clues:picks.filter(x=>x.checked).map(x=>x.dataset.id)}))
 if(state.gm){
 const add=detailsBox(body,'+ Nova pista ou depoimento',!clues.length)
 const g=ui.cols(add)
 const kind=ui.select(g,'Tipo',['Pista','Evidência','Depoimento','Documento']),title=ui.input(g,'Título',''),source=ui.input(g,'Quem disse ou onde estava',''),truth=ui.select(g,'Verdade (só você vê)',[['?','Não definido'],['verdadeira','Verdadeira'],['falsa','Falsa']])
 const txt=ui.input(add,'Detalhes','','area');txt.rows=2
 const rev=ui.input(add,'Revelar agora','','checkbox')
 ui.action(add,'Guardar',()=>send({action:'lendasClue',kind:kind.value,title:title.value,source:source.value,truth:truth.value,text:txt.value,revealed:rev.checked}))
 }
}

// ───────────── Viagem e acampamento ─────────────
const TERRAINS=[['estrada','Estrada'],['planicie','Planície'],['floresta','Floresta'],['colina','Colinas'],['montanha','Montanhas'],['pantano','Pântano'],['deserto','Deserto'],['neve','Neve'],['subterraneo','Subterrâneo'],['mar','Mar']]
function travelPanel(){
 const {body}=box('Viagem e acampamento')
 const tr=L().travel||{supplies:{},watch:[]}
 ui.desc(body,'Viagem: '+(tr.days||0)+' dia(s) · '+(tr.km||0)+' km percorridos.')
 const sup=detailsBox(body,'Suprimentos · rações e água em dias',true)
 const t=ui.el(sup,'table',null,'lendasTable'),h=ui.el(ui.el(t,'thead'),'tr')
 for(const c of ['Quem','Rações','Água',''])ui.el(h,'th',c)
 const tb=ui.el(t,'tbody')
 for(const p of state.party.filter(x=>!x.npc)){
 const s=tr.supplies?.[p.id]||{food:0,water:0,hungry:0,thirsty:0}
 const row=ui.el(tb,'tr')
 ui.el(row,'td',p.name+(s.hungry?' · '+s.hungry+' dia(s) sem comer':'')+(s.thirsty?' · sem água':''))
 if(p.edit){
 const f=ui.el(ui.el(row,'td'),'input');f.type='number';f.min=0;f.value=s.food;f.style.width='70px'
 const w=ui.el(ui.el(row,'td'),'input');w.type='number';w.min=0;w.value=s.water;w.style.width='70px'
 button(ui.el(row,'td'),'Salvar',()=>sync({id:p.id,action:'lendasSupplies',food:+f.value,water:+w.value}))
 }else{ui.el(row,'td',String(s.food));ui.el(row,'td',String(s.water));ui.el(row,'td','')}
 }
 ui.desc(sup,'Cada dia de viagem gasta uma ração e um dia de água de quem está de pé. Na 5e, dá para ficar 3 + mod. de CON dias sem comer; depois disso, ganha um nível de exaustão por dia. Sem água suficiente, faça um teste de CON CD 15 ou ganhe exaustão.')
 if(state.gm){
 const day=detailsBox(body,'Avançar um dia de viagem',true)
 const g=ui.cols(day)
 const terrain=ui.select(g,'Terreno',TERRAINS),pace=ui.select(g,'Ritmo',[['lento','Lento · 29 km'],['normal','Normal · 39 km'],['rapido','Rápido · 48 km']],'normal'),hours=ui.input(g,'Horas de marcha',8,'number')
 ui.desc(day,'Terreno difícil corta a distância pela metade. O teste de encontro aparece só no seu diário. Acima de 8 horas é marcha forçada.')
 const r=ui.row(day)
 ui.action(r,'Avançar o dia',()=>send({action:'lendasTravelDay',terrain:terrain.value,pace:pace.value,hours:+hours.value}))
 button(r,'Zerar a contagem',()=>send({action:'lendasTravelReset'}))
 }
 const watch=detailsBox(body,'Turnos de vigília',!!state.gm)
 if((tr.watch||[]).some(Boolean))tr.watch.forEach((w,i)=>ui.el(watch,'p',(i+1)+'º turno · '+(w||'ninguém')))
 else ui.desc(watch,'Nenhum turno definido.')
 if(state.gm){
 const g=ui.cols(watch)
 const shifts=[0,1,2,3].map(i=>ui.input(g,(i+1)+'º turno (2 h)',tr.watch?.[i]||''))
 ui.action(watch,'Salvar turnos',()=>send({action:'lendasWatch',shifts:shifts.map(x=>x.value)}))
 }
}

const pz=launch('Enigmas',puzzlesPanel),cl=launch('Investigação',cluesPanel),tv=launch('Viagem',travelPanel)
pz.dataset.group='Jogo';cl.dataset.group='Mundo';tv.dataset.group='Mapa'
document.querySelector('#toolGroups button.active')?.click()
})()
