'use strict'
// Taverna das Lendas · painéis dos blocos 21 a 50: sobrevivência, mecanismos e inscrições, comércio,
// justiça, rumores e gazeta, projetos entre sessões, festival, planos e identidades, negociação,
// regras e sessão, dado físico, ações das criaturas, busca de ferramentas (Ctrl+K), modo iniciante,
// cores para daltonismo, macros e instalação como aplicativo.
;(()=>{
const L=()=>state?.lendas||{}
const send=data=>sync({id:'',...data})
const reopen=fn=>{document.querySelector('dialog.studio[open]')?.close();fn()}
const mine=()=>state.party.filter(t=>t.edit&&(!t.npc||state.gm))
const pickMine=(parent,label='Personagem')=>{const m=mine();return ui.select(parent,label,m.map(t=>[t.id,t.name]),m.some(t=>t.id===selected)?selected:m[0]?.id)}
const store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}}
const ABIL=[['0','FOR'],['1','DES'],['2','CON'],['3','INT'],['4','SAB'],['5','CAR']]
// Bônus de atributo da ficha (para testes de barganha, decifrar, projetos e negociação).
function bonusOf(t,i){try{if(t.fields?.auto==='on'){const r=Rules.calc(t.fields,t.role);return Rules.mod(r.stats[i])}}catch{}return Math.floor(((Number(t.fields?.['a'+i])||10)-10)/2)}
function bonusInput(parent,who,attr,label='Bônus do teste'){
 const el=ui.input(parent,label,0,'number')
 const set=()=>{const t=state.party.find(x=>x.id===who.value);if(t)el.value=bonusOf(t,attr)}
 who.addEventListener('change',set);set();return el
}

// ───────────── 21 e 22 · Sobrevivência e inspiração ─────────────
function survival(){
 const {body}=box('Sobrevivência e inspiração')
 const af=L().afflictions||{}
 const list=detailsBox(body,'Doenças, venenos e ferimentos',true)
 let any=false
 for(const [tid,items] of Object.entries(af))for(const x of items){
 any=true
 const t=state.party.find(p=>p.id===tid),r=ui.row(list)
 ui.el(r,'span',(t?.name||'?')+' · '+x.kind+': '+x.name+' · estágio '+x.stage+'/'+x.stages+' · '+x.ok+'/'+x.cure+' sucessos'+(x.effect?' · '+x.effect:'')).style.flex=1
 if(state.gm){button(r,'Salvaguarda do dia',async()=>{if(await send({action:'lendasAfflictionCheck',target:tid,affliction:x.id}))reopen(survival)});button(r,'×',async()=>{if(await send({action:'lendasAffliction',target:tid,affliction:x.id,remove:true}))reopen(survival)})}
 }
 if(!any)ui.desc(list,'Ninguém doente, envenenado ou ferido por enquanto.')
 if(state.gm){
 const g=ui.cols(list),who=ui.select(g,'Ficha',state.party.map(t=>[t.id,t.name])),kind=ui.select(g,'Tipo',['Doença','Veneno','Ferimento'])
 const name=ui.input(g,'Nome','Febre do pântano'),save=ui.select(g,'Salvaguarda',ABIL,'2'),dc=ui.input(g,'CD',12,'number'),cure=ui.input(g,'Sucessos para curar',3,'number'),stages=ui.input(g,'Estágios',3,'number')
 const eff=ui.input(list,'Efeito','Desvantagem em testes de Constituição')
 ui.action(list,'Aplicar',async()=>{if(await send({action:'lendasAffliction',target:who.value,kind:kind.value,name:name.value,save:+save.value,dc:+dc.value,cure:+cure.value,stages:+stages.value,effect:eff.value}))reopen(survival)})
 const dg=detailsBox(body,'Masmorra por turnos · turno '+(L().dturn||0))
 ui.desc(dg,'Cada turno são 10 minutos de exploração. A cada hora as tochas se apagam e as lanternas perdem alcance. O teste de encontro aleatório (1 em 1d6) aparece só para você.')
 const eg=ui.cols(dg),every=ui.input(eg,'Teste de encontro a cada (turnos)',2,'number')
 const r=ui.row(dg)
 button(r,'Avançar 10 minutos',()=>send({action:'lendasDungeonTurn',every:+every.value}))
 button(r,'Zerar',()=>send({action:'lendasDungeonTurn',reset:true}))
 }
 const ins=detailsBox(body,'Inspiração',true)
 for(const t of state.party.filter(t=>!t.npc)){
 const r=ui.row(ins);ui.el(r,'span',(t.inspired?'✦ ':'')+t.name+(t.inspired?' tem inspiração':'')).style.flex=1
 if(state.gm)button(r,t.inspired?'Tirar':'Dar inspiração',()=>send({action:'lendasInspire',target:t.id,reason:t.inspired?'':prompt('Motivo (boa interpretação, ideia, momento marcante)')||''}).then(ok=>ok&&reopen(survival)))
 if(t.edit&&t.inspired&&!t.npc){button(r,'Usar',()=>send({action:'lendasInspireUse',id:t.id}).then(ok=>ok&&reopen(survival)));button(r,'Passar a um aliado',()=>{const to=state.party.filter(x=>!x.npc&&x.id!==t.id);const name=prompt('Para quem? '+to.map(x=>x.name).join(', '));const target=to.find(x=>x.name.toLowerCase()===String(name||'').toLowerCase());if(target)send({action:'lendasInspireUse',id:t.id,give:target.id}).then(ok=>ok&&reopen(survival))})}
 }
}

// ───────────── 28 e 29 · Mecanismos e inscrições ─────────────
function mechanisms(){
 const {body}=box('Mecanismos e inscrições')
 for(const x of L().levers||[]){
 const card=detailsBox(body,'⚙ '+x.title+(x.solved?' · resolvido':''),!x.solved)
 if(x.hint)ui.desc(card,x.hint)
 const r=ui.row(card)
 ;[...x.state].forEach((b,i)=>{const k=button(r,(b==='1'?'▲':'▼')+' '+(i+1),()=>send({action:'lendasLeverPull',lever:x.id,index:i,id:selected||''}));k.disabled=x.solved})
 ui.desc(card,(x.coop>1?'Precisa de '+x.coop+' pessoas diferentes mexendo. Já mexeram: '+x.touched.length+'. ':'')+(x.linked?'Cada alavanca puxa também as vizinhas.':''))
 if(state.gm){ui.desc(card,'Combinação: '+x.target.replace(/1/g,'▲').replace(/0/g,'▼'));button(card,'Apagar',()=>send({action:'lendasLever',remove:true,lever:x.id}).then(ok=>ok&&reopen(mechanisms)))}
 }
 for(const x of L().inscriptions||[]){
 const card=detailsBox(body,'📜 '+x.title+' · '+x.language+' · '+x.level,true)
 ui.el(card,'p',x.text,'lendasRiddle')
 if(!state.gm&&!['fluente','decifrada'].includes(x.level)&&mine().length){
 const g=ui.cols(card),who=pickMine(g),b=bonusInput(g,who,3,'Bônus (INT + Investigação ou História)')
 button(card,'Tentar decifrar (CD '+x.dc+')',()=>send({action:'lendasDecipher',id:who.value,inscription:x.id,bonus:+b.value}).then(ok=>ok&&reopen(mechanisms)))
 }
 if(state.gm)button(card,'Apagar',()=>send({action:'lendasInscription',remove:true,inscription:x.id}).then(ok=>ok&&reopen(mechanisms)))
 }
 if(!(L().levers||[]).length&&!(L().inscriptions||[]).length)ui.desc(body,'Nada por aqui ainda.')
 if(!state.gm)return
 const lv=detailsBox(body,'Novo mecanismo de alavancas')
 const g=ui.cols(lv),title=ui.input(g,'Nome','Portão das runas'),count=ui.input(g,'Alavancas',4,'number'),target=ui.input(g,'Combinação (1 = para cima)','1011'),coop=ui.input(g,'Pessoas diferentes',1,'number'),door=ui.input(g,'Abre a porta na casa (0 a 215)','')
 const linked=ui.input(lv,'Alavancas ligadas (puxar uma vira as vizinhas)','','checkbox'),hint=ui.input(lv,'Dica para os jogadores','')
 ui.action(lv,'Criar',()=>send({action:'lendasLever',title:title.value,count:+count.value,target:target.value,coop:+coop.value,door:door.value,linked:linked.checked,hint:hint.value}).then(ok=>ok&&reopen(mechanisms)))
 const ins=detailsBox(body,'Nova inscrição antiga')
 const h=ui.cols(ins),it=ui.input(h,'Título','Lápide do rei'),lang=ui.input(h,'Idioma','Dracônico'),rel=ui.input(h,'Idiomas parecidos (vírgula)','Comum Antigo'),dc=ui.input(h,'CD para decifrar',15,'number')
 const tx=ui.input(ins,'Texto','','area');tx.rows=3
 ui.desc(ins,'Quem tem o idioma na ficha (campo Idiomas) lê tudo. Quem conhece um idioma parecido lê metade. Os outros veem runas e podem tentar decifrar aos poucos.')
 ui.action(ins,'Gravar',()=>send({action:'lendasInscription',title:it.value,language:lang.value,related:rel.value,dc:+dc.value,text:tx.value}).then(ok=>ok&&reopen(mechanisms)))
}

// ───────────── 31 · Comércio ─────────────
function commerce(){
 const {body}=box('Comércio')
 if(mine().length){
 const hg=detailsBox(body,'Barganhar',true)
 const g=ui.cols(hg),who=pickMine(g),item=ui.input(g,'Item',''),price=ui.input(g,'Preço pedido (PO)',100,'number'),dc=ui.input(g,'CD do comerciante',15,'number'),b=bonusInput(g,who,5,'Bônus (CAR + Persuasão)')
 ui.desc(hg,'Passou por 5 ou mais: 20% de desconto. Passou: 10%. Falhou por 5 ou mais: o comerciante sobe 10%.')
 ui.action(hg,'Barganhar',()=>send({action:'lendasHaggle',id:who.value,item:item.value,price:+price.value,dc:+dc.value,bonus:+b.value}))
 }
 const au=detailsBox(body,'Leilões · '+(L().auctions||[]).filter(x=>x.open).length,true)
 for(const x of L().auctions||[]){
 const top=x.bids.at(-1),r=ui.row(au)
 ui.el(r,'span',x.item+' · de '+x.sellerName+' · '+(top?top.amount+' PO de '+top.name:'mínimo '+x.min+' PO')+(x.open?'':' · encerrado')).style.flex=1
 if(x.open&&mine().length)button(r,'Dar lance',()=>{const v=prompt('Seu lance em PO (acima de '+(top?.amount||x.min-1)+')');if(v)send({action:'lendasBid',id:mine().find(t=>t.id===selected)?.id||mine()[0].id,auction:x.id,amount:+v}).then(ok=>ok&&reopen(commerce))})
 if(x.open&&(state.gm||x.by===state.user))button(r,'Encerrar',()=>send({action:'lendasAuctionClose',auction:x.id}).then(ok=>ok&&reopen(commerce)))
 }
 const ng=ui.cols(au),seller=mine().length?pickMine(ng,'Vendedor'):null,ai=ui.input(ng,'Item',''),min=ui.input(ng,'Lance mínimo',10,'number')
 ui.action(au,'Abrir leilão',()=>send({action:'lendasAuction',id:seller?.value||'',item:ai.value,min:+min.value}).then(ok=>ok&&reopen(commerce)))
 const od=detailsBox(body,'Encomendas · '+(L().orders||[]).filter(x=>!x.done).length)
 for(const x of L().orders||[]){const r=ui.row(od);ui.el(r,'span',x.name+' · '+x.item+' com '+x.maker+' · '+x.price+' PO'+(x.ready!=null?' · pronta no dia '+x.ready:'')+(x.done?' · entregue':'')).style.flex=1;if(state.gm&&!x.done)button(r,'Entregar',()=>send({action:'lendasOrderDeliver',order:x.id}).then(ok=>ok&&reopen(commerce)))}
 if(mine().length){
 const og=ui.cols(od),who=pickMine(og),it=ui.input(og,'Item','Espada longa de prata'),mk=ui.input(og,'Artesão','Ferreiro Brom'),pr=ui.input(og,'Preço',150,'number'),dy=ui.input(og,'Dias',5,'number')
 ui.desc(od,'Paga metade agora e o resto na entrega. Os dias contam pelo calendário do Mundo.')
 ui.action(od,'Encomendar',()=>send({action:'lendasOrder',id:who.value,item:it.value,maker:mk.value,price:+pr.value,days:+dy.value}).then(ok=>ok&&reopen(commerce)))
 }
}

// ───────────── 32 · Justiça ─────────────
function justice(){
 const {body}=box('Leis e justiça')
 const laws=detailsBox(body,'Leis · '+(L().laws||[]).length,true)
 for(const x of L().laws||[]){const r=ui.row(laws);ui.el(r,'span',x.region+' · '+x.text+(x.penalty?' · pena: '+x.penalty:'')).style.flex=1;if(state.gm)button(r,'×',()=>send({action:'lendasLaw',remove:true,law:x.id}).then(ok=>ok&&reopen(justice)))}
 const crimes=detailsBox(body,'Crimes, procurados e julgamentos · '+(L().crimes||[]).length,true)
 for(const x of L().crimes||[]){
 const c=detailsBox(crimes,(x.secret?'🔒 ':'')+x.who+' · '+x.status+(x.bounty?' · '+x.bounty+' PO':''))
 ui.el(c,'p',x.crime+(x.region?' · '+x.region:''));if(x.witnesses)ui.desc(c,'Testemunhas: '+x.witnesses);if(x.evidence)ui.desc(c,'Provas: '+x.evidence);if(x.sentence)ui.desc(c,'Pena: '+x.sentence)
 if(state.gm)crimeForm(c,x)
 }
 if(!state.gm)return
 const lg=detailsBox(body,'Nova lei'),g=ui.cols(lg),region=ui.input(g,'Região','Porto Real'),tx=ui.input(g,'Lei','Proibido portar armas nos portões'),pen=ui.input(g,'Pena','Multa de 10 PO')
 ui.action(lg,'Gravar lei',()=>send({action:'lendasLaw',region:region.value,text:tx.value,penalty:pen.value}).then(ok=>ok&&reopen(justice)))
 crimeForm(detailsBox(body,'Novo registro'))
}
function crimeForm(parent,x){
 const g=ui.cols(parent),who=ui.input(g,'Quem',x?.who||''),what=ui.input(g,'O quê',x?.crime||''),region=ui.input(g,'Onde',x?.region||''),bounty=ui.input(g,'Recompensa (PO)',x?.bounty||0,'number')
 const status=ui.select(g,'Situação',['Suspeito','Procurado','Preso','Em julgamento','Condenado','Absolvido','Cumprindo pena','Livre'],x?.status||'Suspeito'),sentence=ui.input(g,'Pena',x?.sentence||'')
 const wit=ui.input(parent,'Testemunhas',x?.witnesses||''),ev=ui.input(parent,'Provas',x?.evidence||''),sec=ui.input(parent,'Só o mestre sabe','','checkbox');sec.checked=!!x?.secret
 ui.action(parent,x?'Atualizar':'Registrar',()=>send({action:'lendasCrime',crime:x?.id,who:who.value,what:what.value,region:region.value,bounty:+bounty.value,status:status.value,sentence:sentence.value,witnesses:wit.value,evidence:ev.value,secret:sec.checked}).then(ok=>ok&&reopen(justice)))
}

// ───────────── 37 e 38 · Rumores, gazeta e festival ─────────────
function gazette(){
 const {body}=box('Rumores e gazeta')
 const news=detailsBox(body,'Gazeta da região',true)
 const notable=(state.log||[]).filter(r=>typeof r[1]==='string'&&/^(Missão|Tesouro|Festival|Justiça|Leilão)$/.test(r[0])||/Nova fase|Ativou uma armadilha|identificado|desaba|era .*!/.test(String(r[1]))).slice(-10).reverse()
 if(!notable.length)ui.desc(news,'Nada de notável ainda.')
 for(const r of notable)ui.el(news,'p','• '+(r[0]==='Missão'||r[0]==='Festival'||r[0]==='Justiça'||r[0]==='Leilão'||r[0]==='Tesouro'?r[0]+': ':r[0]+' — ')+r[1])
 for(const c of (L().contests||[]).slice(-3).reverse())ui.el(news,'p','• Festival: '+c.kind+' · vencedor: '+c.winner)
 const rum=detailsBox(body,'Rumores pelas cidades',true)
 for(const x of L().rumors||[]){
 const c=detailsBox(rum,(state.gm?'['+x.truth+'] ':'')+Object.values(x.reach)[0].slice(0,60))
 for(const [city,t] of Object.entries(x.reach))ui.el(c,'p',city+': '+t)
 if(state.gm){ui.desc(c,'Chegou a '+x.spread+' de '+x.cities.length+' cidades.');button(c,'Apagar',()=>send({action:'lendasRumor',remove:true,rumor:x.id}).then(ok=>ok&&reopen(gazette)))}
 }
 if(!(L().rumors||[]).length)ui.desc(rum,'Nenhum rumor correndo.')
 if(!state.gm)return
 const nr=detailsBox(body,'Novo rumor')
 const g=ui.cols(nr),tx=ui.input(g,'Rumor','Um dragão foi visto perto das minas'),cities=ui.input(g,'Cidades, na ordem (vírgula)','Porto Real, Vila do Vale, Forte Norte'),truth=ui.select(g,'É',[['?','Não se sabe'],['verdade','Verdade'],['falso','Falso']])
 ui.desc(nr,'O rumor anda uma cidade por dia do calendário do Mundo e muda um pouco a cada passagem. Use o botão para espalhar já.')
 const r=ui.row(nr)
 ui.action(r,'Soltar rumor',()=>send({action:'lendasRumor',text:tx.value,cities:cities.value,truth:truth.value}).then(ok=>ok&&reopen(gazette)))
 button(r,'Espalhar um passo',()=>send({action:'lendasRumorSpread'}).then(ok=>ok&&reopen(gazette)))
}
function festival(){
 const {body}=box('Festival e competições')
 const g=ui.cols(body)
 const kind=ui.select(g,'Competição',['Arco e flecha','Corrida','Bebida','Três dados']),rounds=ui.input(g,'Rodadas',3,'number'),prize=ui.input(g,'Prêmio (PO)',50,'number')
 ui.desc(body,'Arco e flecha e corrida: soma de d20 + bônus por rodada. Bebida: salvaguarda de CON com CD 10 que sobe 2 por caneca, até sobrar um. Três dados: 3d6, maior vence.')
 const rows=state.party.map(t=>{const r=ui.row(body),c=ui.input(r,t.name,'','checkbox'),b=ui.input(r,'Bônus',t.npc?0:bonusOf(t,1),'number');c.checked=!t.npc;return [t.id,c,b]})
 ui.action(body,'Começar',()=>send({action:'lendasContest',kind:kind.value,rounds:+rounds.value,prize:+prize.value,targets:rows.filter(([,c])=>c.checked).map(([id])=>id),bonuses:Object.fromEntries(rows.map(([id,,b])=>[id,+b.value]))}))
}

// ───────────── 39 e 42 · Projetos entre sessões ─────────────
function projects(){
 const {body}=box('Projetos entre sessões')
 ui.desc(body,'Pesquisas mágicas, experimentos, treinos, ofícios, projetos do grupo e ações secretas para o mestre. Cada trabalho é um teste: passar dá 1 ponto, passar por 5 dá 2 e por 10 dá 3. Experimentos têm um resultado surpresa.')
 for(const x of L().projects||[]){
 const c=detailsBox(body,(x.secret?'🔒 ':'')+x.name+' · '+x.kind+' · '+x.title+' · '+x.progress+'/'+x.goal+(x.done?' · concluído':x.ready?' · pronto':''),!x.done)
 for(const n of x.notes||[])ui.el(c,'p',n)
 if(x.result)ui.el(c,'p','Resultado: '+x.result,'lendasWarn')
 if(!x.done&&mine().some(t=>t.id===x.who||x.kind==='Projeto do grupo')){
 const g=ui.cols(c),who=pickMine(g),b=ui.input(g,'Bônus do teste',0,'number')
 button(c,'Trabalhar (CD '+x.dc+')',()=>send({action:'lendasProjectWork',id:x.kind==='Projeto do grupo'?who.value:x.who,project:x.id,bonus:+b.value}).then(ok=>ok&&reopen(projects)))
 }
 if(state.gm&&!x.done){const res=ui.input(c,'Resultado (o que o personagem ganha)','');button(c,'Resolver',()=>send({action:'lendasProjectResolve',project:x.id,result:res.value}).then(ok=>ok&&reopen(projects)))}
 }
 if(!mine().length)return
 const n=detailsBox(body,'Novo projeto',!(L().projects||[]).length)
 const g=ui.cols(n),who=pickMine(g),kind=ui.select(g,'Tipo',['Pesquisa mágica','Experimento','Treinamento','Ofício','Projeto do grupo','Ação secreta']),title=ui.input(g,'Título',''),goal=ui.input(g,'Pontos para concluir',5,'number'),dc=ui.input(g,'CD de cada trabalho',12,'number')
 ui.action(n,'Começar projeto',()=>send({action:'lendasProject',id:who.value,kind:kind.value,title:title.value,goal:+goal.value,dc:+dc.value}).then(ok=>ok&&reopen(projects)))
}

// ───────────── 34 e 35 · Planos, controle e disfarces ─────────────
function identities(){
 const {body}=box('Planos e identidades')
 if(mine().length){
 const dg=detailsBox(body,'Disfarce',!state.gm)
 const g=ui.cols(dg),who=pickMine(g),fake=ui.input(g,'Nome falso',''),goal=ui.input(g,'Objetivo secreto (só o mestre vê)','')
 ui.desc(dg,'Os outros passam a ver só o nome falso, inclusive no diário. "Revelar" volta o nome verdadeiro e anuncia.')
 const r=ui.row(dg)
 ui.action(r,'Disfarçar',()=>send({action:'lendasDisguise',target:who.value,name:fake.value,goal:goal.value}))
 button(r,'Revelar',()=>send({action:'lendasDisguise',target:who.value,reveal:true}))
 }
 if(!state.gm)return
 const pl=detailsBox(body,'Planos de existência e sonhos',true)
 ui.desc(pl,'Peças em outro plano (sonho, Plano Astral, Feéria) só são vistas por quem tem peça no mesmo plano. Deixe o nome vazio para voltar ao plano material.')
 for(const [name,p] of Object.entries(L().planes||{}))ui.desc(pl,name+(p.rate?' · tempo: '+p.rate:'')+(p.rules?' · '+p.rules:''))
 const g=ui.cols(pl),plane=ui.input(g,'Plano','Sonho de Ana'),rate=ui.input(g,'Ritmo do tempo','1 hora aqui = 1 minuto lá'),rules=ui.input(pl,'Regras do ambiente','')
 const picks=state.party.map(t=>{const c=ui.input(pl,t.name+(t.plane?' ('+t.plane+')':''),'','checkbox');return [t.id,c]})
 ui.action(pl,'Levar para o plano',()=>send({action:'lendasPlane',plane:plane.value,rate:rate.value,rules:rules.value,targets:picks.filter(([,c])=>c.checked).map(([id])=>id)}).then(ok=>ok&&reopen(identities)))
 const ct=detailsBox(body,'Emprestar controle (possessão, substituto de quem faltou)')
 const h=ui.cols(ct),tok=ui.select(h,'Peça',state.party.map(t=>[t.id,t.name+(t.lentFrom!=null?' (emprestada)':'')])),to=ui.select(h,'Para',(state.mailbox||[]).map(r=>[r.user,r.user+(r.names.length?' ('+r.names.join(', ')+')':'')]))
 const r=ui.row(ct)
 ui.action(r,'Emprestar',()=>send({action:'lendasControl',target:tok.value,user:to.value}).then(ok=>ok&&reopen(identities)))
 button(r,'Devolver',()=>send({action:'lendasControl',target:tok.value,back:true}).then(ok=>ok&&reopen(identities)))
 const dz=L().disguises||{};if(Object.keys(dz).length)ui.desc(body,'Disfarces ativos: '+Object.entries(dz).map(([id,real])=>(state.party.find(t=>t.id===id)?.name||'?')+' é '+real).join(' · '))
}

// ───────────── 49 · Negociação e rivais ─────────────
function parley(){
 const {body}=box('Negociação com criaturas')
 const npcs=state.party.filter(t=>t.npc)
 if(!npcs.length){ui.desc(body,'Nenhuma criatura na mesa.');return}
 const ATT=['Hostil','Indiferente','Amistoso']
 if(mine().some(t=>!t.npc)){
 const g=ui.cols(body),who=pickMine(g),target=ui.select(g,'Criatura',npcs.map(t=>[t.id,t.name])),how=ui.select(g,'Abordagem',[['persuade','Negociar (Persuasão)'],['intimidate','Intimidar']]),b=bonusInput(g,who,5,'Bônus (CAR + perícia)')
 ui.desc(body,'CD 20 contra hostis, 15 contra indiferentes e 10 contra amistosos. Passar melhora a atitude. Falhar por 5 ou mais deixa a criatura hostil.')
 ui.action(body,'Tentar',()=>send({action:'lendasParley',id:who.value,target:target.value,approach:how.value,bonus:+b.value}))
 }
 if(!state.gm)return
 const at=detailsBox(body,'Atitudes e rivalidades (mestre)',true)
 for(const t of npcs){
 const r=ui.row(at),sel=ui.select(r,t.name,ATT.map((a,i)=>[String(i),a]),String((L().attitudes||{})[t.id]??1))
 sel.onchange=()=>send({action:'lendasAttitude',target:t.id,attitude:+sel.value})
 button(r,'Rival…',()=>{const rival=prompt('Quem esta criatura passou a odiar? (deixe vazio para só anotar)')??'';const note=prompt('O que ela lembra do encontro?')??'';send({action:'lendasRival',target:t.id,rival,note,encounter:true})})
 }
 for(const [,v] of Object.entries(L().rivals||{}))ui.desc(at,v.name+' · '+v.encounters+' encontro(s)'+(v.rivals.length?' · rivais: '+v.rivals.join(', '):'')+(v.notes.length?' · lembra: '+v.notes.at(-1):''))
}

// ───────────── 26, 33, 43, 48 · Regras e sessão ─────────────
function rulesSession(){
 const {body}=box('Regras e sessão')
 const lock=ui.input(body,'Travar as regras durante a sessão (edição e magias próprias não mudam)','','checkbox');lock.checked=!!L().rulesLock
 lock.onchange=()=>send({action:'lendasRulesLock',on:lock.checked})
 const redo=L().redo||[]
 const r=ui.row(body)
 const b=button(r,'↷ Refazer'+(redo[0]?': '+redo[0].label:''),()=>send({action:'lendasRedo'}).then(ok=>ok&&reopen(rulesSession)));b.disabled=!redo.length
 ui.desc(body,'Refazer devolve o que o último ↶ Desfazer tirou. Pontos de restauração agora guardam a ficha inteira (mochila, magias e anotações).')
 // Linha da investigação
 const clues=(L().clues||[]).filter(c=>c.when||c.order!=null)
 const inv=detailsBox(body,'Linha da investigação · '+clues.length)
 ui.desc(inv,'Preencha "Quando" ou "Ordem" nas pistas (Investigação) para montar a sequência dos acontecimentos.')
 for(const c of clues.sort((a,b)=>(a.order??0)-(b.order??0)))ui.el(inv,'p',(c.when?c.when+' · ':'')+c.kind+': '+c.title+(c.truth&&c.truth!=='?'?' ('+c.truth+')':''))
 const g=ui.cols(inv),clue=ui.select(g,'Pista',(L().clues||[]).map(c=>[c.id,c.title])),when=ui.input(g,'Quando','Noite do baile'),order=ui.input(g,'Ordem',1,'number')
 button(inv,'Marcar na linha',()=>{const c=(L().clues||[]).find(x=>x.id===clue.value);if(c)send({action:'lendasClue',clue:c.id,kind:c.kind,title:c.title,text:c.text,source:c.source,truth:c.truth,revealed:c.revealed,when:when.value,order:order.value}).then(ok=>ok&&reopen(rulesSession))})
 // Personagens esquecidos
 const forgot=detailsBox(body,'Personagens esquecidos')
 const recent=JSON.stringify((state.log||[]).slice(-150))+JSON.stringify((L().sessions||[]).slice(-3))
 const people=[...(state.ext?.pages||[]).filter(p=>/Pessoa|PdM|Personagem/i.test(p.kind||'')).map(p=>p.title),...state.party.filter(t=>t.npc).map(t=>t.name)]
 const lost=[...new Set(people)].filter(n=>!recent.includes(n))
 ui.desc(forgot,lost.length?'Sem aparecer nas últimas sessões: '+lost.join(', '):'Todos os PdM e verbetes de pessoas apareceram recentemente.')
}

// ───────────── 30 · Dado físico ─────────────
function physical(){
 const {body}=box('Dado físico')
 if(!mine().length){ui.desc(body,'Entre com um personagem.');return}
 const g=ui.cols(body),who=pickMine(g),formula=ui.input(g,'Fórmula','1d20+5'),total=ui.input(g,'Resultado total',10,'number'),label=ui.input(g,'Para quê','Ataque')
 ui.desc(body,'Rolou na mesa com dados de verdade? Registre aqui. O diário marca como dado físico.')
 ui.action(body,'Registrar',()=>send({action:'lendasPhysical',id:who.value,formula:formula.value,total:+total.value,label:label.value}))
}

// ───────────── Ações das criaturas do bestiário ─────────────
let monsters=null
async function creatureActions(){
 const {body}=box('Ações das criaturas')
 const npcs=state.party.filter(t=>t.npc&&t.fields?.sourceId)
 if(!npcs.length){ui.desc(body,'Adicione criaturas pelo Compêndio (bestiário SRD) para ter as ações prontas.');return}
 monsters??=await (await fetch('/acervo/Monsters.json')).json()
 const g=ui.cols(body),who=ui.select(g,'Criatura',npcs.map(t=>[t.id,t.name])),target=ui.select(g,'Alvo',state.party.filter(t=>!t.npc).map(t=>[t.id,t.name])),mode=ui.select(g,'Rolagem',[['normal','Normal'],['adv','Vantagem'],['dis','Desvantagem']])
 const out=ui.el(body,'div')
 const draw=()=>{
 out.replaceChildren()
 const t=npcs.find(x=>x.id===who.value),m=monsters.find(x=>x.index===t.fields.sourceId)
 if(!m){ui.desc(out,'Criatura fora do bestiário SRD.');return}
 for(const a of m.actions||[]){
 const d=a.damage?.find(x=>x.damage_dice),dice=String(d?.damage_dice||'').match(/^(\d+)d(\d+)\s*([+-]\s*\d+)?$/)
 const card=ui.el(out,'div',null,'grimAction');ui.el(card,'b',a.name);ui.el(card,'p',String(a.desc||'').slice(0,240),'muted')
 if(a.attack_bonus!=null&&dice){
 const reach=/reach (\d+) ft/i.exec(a.desc||''),range=/range (\d+)\/(\d+) ft/i.exec(a.desc||'')
 button(card,'Atacar (+'+a.attack_bonus+', '+d.damage_dice+')',()=>send({action:'attack',id:t.id,target:target.value,mode:mode.value,bonus:a.attack_bonus,count:+dice[1],sides:+dice[2],extra:Number(String(dice[3]||'0').replace(/\s/g,'')),factor:1,
 damageType:Grimorio.DAMAGE[d.damage_type?.index],melee:!range,reach:!!reach&&+reach[1]>=10,rangeCells:String(range?Math.round(+range[2]/5):reach?Math.round(+reach[1]/5):1),source:a.name,apply:true,turnKey:state.turnKey}))
 }
 }
 }
 who.onchange=draw;draw()
}

// ───────────── 25, 45, 50 · Ctrl+K, iniciante, daltonismo e macros ─────────────
function palette(){
 const {d,body}=box('Buscar ferramenta')
 const q=ui.input(body,'Digite o nome (Enter abre a primeira)',''),list=ui.el(body,'div',null,'grimRow')
 const all=[...studioBar.querySelectorAll(':scope>button[data-group]')].filter(b=>!b.hidden)
 const draw=()=>{list.replaceChildren();const n=q.value.toLowerCase();for(const b of all.filter(b=>b.textContent.toLowerCase().includes(n)).slice(0,14))button(list,b.textContent+' · '+b.dataset.group,()=>{d.close();b.click()})}
 q.oninput=draw;q.onkeydown=e=>{if(e.key==='Enter'){const b=list.querySelector('button');if(b)b.click()}}
 draw();setTimeout(()=>q.focus(),50)
}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&state){e.preventDefault();document.querySelector('dialog.studio[open]')?.close();palette()}})
const BEGIN=['Combate','Grimório','Bandeja','Guia do turno','Correio','Assistente','Trocas e cofre','★ Organizar','Glossário']
function helpPanel(){
 const {body}=box('Primeiros passos e atalhos')
 const p=store.get('taverna-acesso',{})
 const beginner=ui.input(body,'Modo iniciante: mostrar só as ferramentas essenciais','','checkbox');beginner.checked=!!p.beginner
 const cb=ui.input(body,'Cores para daltonismo (vida em azul e laranja)','','checkbox');cb.checked=!!p.colorblind
 const save=()=>{p.beginner=beginner.checked;p.colorblind=cb.checked;store.set('taverna-acesso',p);applyHelp()}
 beginner.onchange=cb.onchange=save
 ui.el(body,'h3','Sua primeira aventura')
 for(const step of ['1. Crie seu personagem em Meus personagens (ou importe uma ficha).','2. Entre na mesa pelo convite do mestre e arraste sua peça no mapa.','3. Para atacar, use Jogo → Combate. Para magias, Jogo → Grimório.','4. Os dados aparecem para todos no Diário da mesa, à direita.','5. Na sua vez, o Guia do turno mostra o que dá para fazer.','6. Não sabe um termo? Use o Glossário. Ctrl+K busca qualquer ferramenta.'])ui.el(body,'p',step)
 ui.el(body,'h3','Macros (sequências de rolagens)')
 ui.desc(body,'Uma macro por linha, no formato Nome = fórmula; fórmula. Exemplo: Ataque completo = 1d20+5; 1d8+3. Ficam neste navegador.')
 const ta=ui.input(body,'Minhas macros',(store.get('taverna-macros',[])).map(m=>m.name+' = '+m.rolls.join('; ')).join('\n'),'area');ta.rows=4
 const r=ui.row(body)
 button(r,'Guardar macros',()=>{store.set('taverna-macros',ta.value.split('\n').map(l=>l.split('=')).filter(x=>x.length===2).map(([n,f])=>({name:n.trim().slice(0,30),rolls:f.split(';').map(v=>v.trim()).filter(Boolean).slice(0,6)})).slice(0,12));reopen(helpPanel)})
 for(const m of store.get('taverna-macros',[]))button(r,'▶ '+m.name,async()=>{for(const f of m.rolls)await sync({action:'roll',formula:f,label:m.name,scope:'public'})})
 if('serviceWorker' in navigator)ui.desc(body,'Instalar como aplicativo: no Chrome ou Edge, use o ícone de instalar na barra de endereço (no celular, menu → Adicionar à tela inicial). As fichas abertas por último ficam disponíveis para consulta sem internet.')
}
function applyHelp(){
 const p=store.get('taverna-acesso',{})
 document.body.classList.toggle('colorblind',!!p.colorblind)
 for(const b of studioBar.querySelectorAll(':scope>button[data-group]'))b.classList.toggle('beginnerHide',!!p.beginner&&!BEGIN.some(n=>b.textContent.startsWith(n)))
}
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('/sw.js').catch(()=>{})

const tools=[['Sobrevivência',survival,'Jogo'],['Negociação',parley,'Jogo'],['Dado físico',physical,'Jogo'],['Mecanismos',mechanisms,'Mundo'],['Comércio',commerce,'Mundo'],['Justiça',justice,'Mundo'],['Rumores e gazeta',gazette,'Mundo'],['Projetos',projects,'Sessão'],['Planos e identidades',identities,'Sessão'],['Primeiros passos',helpPanel,'Sessão'],['Festival',festival,'Mestre'],['Regras e sessão',rulesSession,'Mestre'],['Ações das criaturas',creatureActions,'Mestre']]
const made=tools.map(([n,fn,g])=>{const b=launch(n,fn);b.dataset.group=g;return [b,g]})
document.querySelector('#toolGroups button.active')?.click()
const baseRender=render
render=function(){
 baseRender()
 for(const [b,g] of made)if(g==='Mestre')b.hidden=!state.gm
 applyHelp()
}
})()
