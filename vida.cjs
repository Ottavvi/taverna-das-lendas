'use strict'
// Blocos 21 a 49: doenças e venenos, turnos de masmorra, inspiração, alavancas cooperativas,
// inscrições antigas, dados físicos, barganha, leilões e encomendas, leis e crimes, planos,
// controle e disfarces, competições, rumores, projetos entre sessões, trava de regras,
// negociação e rivalidades de criaturas.
const crypto=require('node:crypto')
const {roll,d20}=require('./rolling.js')
const trim=(v,n=80)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n)
const text=(v,n=400)=>String(v??'').trim().slice(0,n)
function must(ok,msg='Ação reservada ao mestre'){if(!ok)throw Error(msg)}
function int(v,min,max){const n=Number(v);must(Number.isInteger(n)&&n>=min&&n<=max,'Valor fora dos limites');return n}
const die=n=>crypto.randomInt(1,n+1)
const uid=()=>crypto.randomUUID()
const secret=(s,who,line)=>s.log.push([who,line,undefined,undefined,uid(),{speech:true,audience:[s.gm]}])
const face=r=>r.terms[0].faces.find(f=>f.used).n
const ABILITY=['FOR','DES','CON','INT','SAB','CAR']
const ATTITUDE=['Hostil','Indiferente','Amistoso']
function data(l){
 for(const k of ['levers','inscriptions','auctions','orders','laws','crimes','rumors','projects','contests'])l[k]??=[]
 for(const k of ['afflictions','attitudes','rivals','deciphered','disguises','planes'])l[k]??={}
 l.dturn??=0
 return l
}
const wallet=s=>(s.ext??={}).wallet??={}
const worldDay=s=>{try{return s.link?require('./archive.cjs').world(s).day:null}catch{return null}}
// Distorções de rumor a cada cidade.
const DISTORT=[t=>'Dizem que '+t.charAt(0).toLowerCase()+t.slice(1),t=>t.replace(/\b(\d+)\b/,n=>String(+n*2)),t=>t+' E foi à noite, sem testemunhas.',t=>t.replace(/\buma?\b/i,'uma dúzia de'),t=>t+' Alguns juram que era magia.',t=>t]
const SURPRISE=['O experimento explode em fumaça colorida: nada de útil, mas ninguém se feriu.','Uma descoberta inesperada: +1 de progresso extra.','O frasco racha. Perde 1 de progresso.','Uma visão estranha aparece no reflexo do frasco (o mestre decide o que significa).','Funciona melhor do que o previsto: +2 de progresso.','O material reage mal: 1d4 de dano em quem fez o experimento.']

function act(s,a,c,gm,user,l){
 data(l)
 const own=t=>t&&(gm||t.owner===user)
 const tok=id=>s.party.find(t=>t.id===id)
 switch(a.action){
 // ── 21 · Doenças, venenos e ferimentos ──
 case 'lendasAffliction':{
 must(gm);const t=tok(a.target);must(t,'Escolha a ficha.')
 const list=l.afflictions[t.id]??=[]
 if(a.remove){l.afflictions[t.id]=list.filter(x=>x.id!==a.affliction);break}
 must(['Doença','Veneno','Ferimento'].includes(a.kind),'Tipo inválido.')
 must(list.length<8,'Limite de 8 aflições por ficha.')
 const x={id:uid(),kind:a.kind,name:trim(a.name,50)||a.kind,effect:text(a.effect,300),save:int(a.save??2,0,5),dc:int(a.dc??12,1,40),cure:int(a.cure??3,1,10),stages:int(a.stages??3,1,6),ok:0,stage:1}
 list.push(x)
 s.log.push([t.name,x.kind+': '+x.name+(x.effect?' · '+x.effect:'')])
 break}
 case 'lendasAfflictionCheck':{
 must(gm);const t=tok(a.target);must(t,'Escolha a ficha.')
 const x=(l.afflictions[t.id]||[]).find(v=>v.id===a.affliction);must(x,'Aflição não encontrada.')
 const legacy=s.edition==='3.5',index=legacy?require('./grimorio.js').to35(x.save):x.save
 const r=roll(d20('normal',require('./grimorio.cjs').saveBonus(t,s.edition,index)),die),ok=r.total>=x.dc
 require('./roll-server.cjs').enqueue(s,t.name,'Salvaguarda · '+x.name,r,{dc:x.dc,outcome:ok?'Sucesso':'Falha'})
 if(ok){x.ok++;if(x.ok>=x.cure){l.afflictions[t.id]=l.afflictions[t.id].filter(v=>v!==x);s.log.push([t.name,'Livre de '+x.name])}else s.log.push([t.name,x.name+' · '+x.ok+' de '+x.cure+' sucessos para se livrar'])}
 else{x.stage=Math.min(x.stages,x.stage+1);s.log.push([t.name,x.name+' piora · estágio '+x.stage+' de '+x.stages+(x.stage===x.stages?' (último)':'')])}
 break}
 // ── 21 · Exploração de masmorra por turnos de 10 minutos ──
 case 'lendasDungeonTurn':{
 must(gm)
 if(a.reset){l.dturn=0;break}
 l.dturn++
 const every=int(a.every??2,1,6),line='Turno de exploração '+l.dturn+' · '+(l.dturn*10>=60?Math.floor(l.dturn/6)+' h ':'')+(l.dturn*10%60)+' min na masmorra'
 s.log.push(['Masmorra',line+(l.dturn%6===0?' · tochas acesas há 1 hora se apagam':'')+(l.dturn%6===3?' · hora de um descanso curto ou a exaustão aperta':'')])
 // Lanternas carregadas perdem uma casa de alcance a cada hora.
 if(l.dturn%6===0)for(const t of s.party)if(t.light>0){t.light=Math.max(0,t.light-4);if(!t.light)delete t.light}
 if(l.dturn%every===0){const r=die(6);secret(s,'Masmorra','Teste de encontro (1d6): '+r+(r===1?' · ENCONTRO ALEATÓRIO!':' · nada'))}
 break}
 // ── 22 · Inspiração ──
 case 'lendasInspire':{
 must(gm);const t=tok(a.target);must(t&&!t.npc,'Escolha a ficha de um jogador.')
 t.inspired=!t.inspired
 s.log.push([t.name,t.inspired?'Recebe inspiração'+(a.reason?' · '+trim(a.reason,80):''):'Perde a inspiração'])
 break}
 case 'lendasInspireUse':{
 must(own(c)&&c.inspired,'Esta ficha não tem inspiração.')
 delete c.inspired;s.log.push([c.name,'Usa a inspiração'+(a.give?' para ajudar '+(tok(a.give)?.name||'um aliado'):'')])
 if(a.give){const t=tok(a.give);must(t&&!t.npc&&t!==c,'Escolha outro jogador.');t.inspired=true}
 break}
 // ── 28 · Alavancas e desafios cooperativos ──
 case 'lendasLever':{
 must(gm)
 if(a.remove){l.levers=l.levers.filter(x=>x.id!==a.lever);break}
 const count=int(a.count??4,2,8),target=String(a.target||'').replace(/[^01]/g,'').padEnd(count,'0').slice(0,count)
 must(l.levers.length<20,'Limite de 20 alavancas.')
 l.levers.push({id:uid(),title:trim(a.title,60)||'Alavancas',count,target,state:'0'.repeat(count),coop:int(a.coop??1,1,6),touched:[],door:a.door===''||a.door==null?null:int(a.door,0,require('./geometry.js').size(s.ext)-1),hint:text(a.hint,300),solved:false,linked:!!a.linked})
 break}
 case 'lendasLeverPull':{
 const x=l.levers.find(v=>v.id===a.lever);must(x&&!x.solved,'Mecanismo indisponível.')
 must(gm||s.party.some(t=>t.owner===user),'Entre com um personagem para mexer.')
 const i=int(a.index,0,x.count-1),flip=b=>b==='1'?'0':'1',st=[...x.state]
 st[i]=flip(st[i])
 // Alavancas ligadas: puxar uma vira também as vizinhas.
 if(x.linked){if(i>0)st[i-1]=flip(st[i-1]);if(i<x.count-1)st[i+1]=flip(st[i+1])}
 x.state=st.join('');if(!gm&&!x.touched.includes(user))x.touched.push(user)
 const who=c&&own(c)?c.name:gm?'Mestre':user
 if(x.state===x.target&&(gm||x.touched.length>=x.coop)){
 x.solved=true
 const b=x.door!=null&&(s.ext.blocks||[]).find(v=>v.cell===x.door)
 if(b){b.type='open'}
 s.log.push([who,x.title+' · o mecanismo cede'+(b?' e a passagem se abre':'')])
 }else s.log.push([who,x.title+' · puxa a alavanca '+(i+1)+(x.state===x.target?' · falta mais gente mexer junto':'')])
 break}
 // ── 29 · Inscrições antigas ──
 case 'lendasInscription':{
 must(gm)
 if(a.remove){l.inscriptions=l.inscriptions.filter(x=>x.id!==a.inscription);break}
 const body=text(a.text,1200);must(body,'Escreva a inscrição.')
 l.inscriptions.push({id:uid(),title:trim(a.title,60)||'Inscrição',language:trim(a.language,40),related:String(a.related||'').split(',').map(v=>trim(v,40)).filter(Boolean).slice(0,5),text:body,dc:int(a.dc??15,1,40)})
 break}
 case 'lendasDecipher':{
 must(own(c),'Escolha seu personagem.')
 const x=l.inscriptions.find(v=>v.id===a.inscription);must(x,'Inscrição não encontrada.')
 const done=l.deciphered[x.id]??={},bonus=int(a.bonus??0,-10,30)
 const r=roll(d20('normal',bonus),die),ok=r.total>=x.dc
 require('./roll-server.cjs').enqueue(s,c.name,'Decifrar · '+x.title,r,{dc:x.dc,outcome:ok?'Sucesso':'Falha',breakdown:'Inteligência (Investigação ou História) '+(bonus>=0?'+':'')+bonus})
 if(ok)done[user]=Math.min(1,(done[user]||0)+(r.total>=x.dc+5?.5:.3))
 break}
 // ── 30 · Dados físicos ──
 case 'lendasPhysical':{
 must(own(c),'Escolha seu personagem.')
 const formula=trim(a.formula,30);must(/^\d*d\d+([+-]\d+)?$/i.test(formula.replace(/\s/g,'')),'Use uma fórmula como 1d20+5.')
 s.log.push([c.name,'Dado físico · '+formula+' = '+int(a.total,-50,1000)+(trim(a.label,40)?' · '+trim(a.label,40):'')])
 break}
 // ── 31 · Barganha, leilões e encomendas ──
 case 'lendasHaggle':{
 must(own(c),'Escolha seu personagem.')
 const price=int(a.price,1,1000000),dc=int(a.dc??15,5,30),bonus=int(a.bonus??0,-10,30)
 const r=roll(d20('normal',bonus),die),diff=r.total-dc
 const pct=diff>=5?20:diff>=0?10:diff<=-5?-10:0,final=Math.round(price*(100-pct)/100)
 require('./roll-server.cjs').enqueue(s,c.name,'Barganha · '+(trim(a.item,40)||'compra'),r,{dc,outcome:pct>0?pct+'% de desconto':pct<0?'Ofendeu o comerciante':'Preço mantido'})
 s.log.push([c.name,(trim(a.item,40)||'Compra')+' · '+price+' PO → '+final+' PO'+(pct<0?' (o comerciante se ofendeu e subiu o preço)':'')])
 break}
 case 'lendasAuction':{
 const item=trim(a.item,60);must(item,'Diga o que vai a leilão.')
 must(l.auctions.filter(x=>x.open).length<10,'Limite de 10 leilões abertos.')
 l.auctions.push({id:uid(),item,seller:c&&own(c)?c.id:null,sellerName:c&&own(c)?c.name:'Mestre',by:user,min:int(a.min??1,1,1000000),bids:[],open:true})
 s.log.push(['Leilão',item+' · lance mínimo '+int(a.min??1,1,1000000)+' PO'])
 break}
 case 'lendasBid':{
 must(own(c),'Escolha seu personagem.')
 const x=l.auctions.find(v=>v.id===a.auction&&v.open);must(x,'Leilão encerrado.')
 must(c.id!==x.seller,'Não dá para dar lance no próprio leilão.')
 const amount=int(a.amount,1,1000000),top=x.bids.at(-1)?.amount||x.min-1
 must(amount>top,'O lance precisa passar de '+top+' PO.')
 must((wallet(s)[c.id]||0)>=amount,'Sem PO suficientes na carteira.')
 x.bids.push({id:c.id,name:c.name,amount,at:Date.now()})
 s.log.push(['Leilão',c.name+' dá '+amount+' PO por '+x.item])
 break}
 case 'lendasAuctionClose':{
 const x=l.auctions.find(v=>v.id===a.auction&&v.open);must(x&&(gm||x.by===user),'Leilão indisponível.')
 x.open=false
 const win=x.bids.at(-1),w=wallet(s)
 if(!win){s.log.push(['Leilão',x.item+' · sem lances']);break}
 must((w[win.id]||0)>=win.amount,win.name+' não tem mais as PO do lance. Cancele e reabra.')
 w[win.id]-=win.amount;if(x.seller)w[x.seller]=(w[x.seller]||0)+win.amount
 s.log.push(['Leilão',x.item+' vendido para '+win.name+' por '+win.amount+' PO'])
 break}
 case 'lendasOrder':{
 must(own(c),'Escolha seu personagem.')
 const days=int(a.days??3,0,365),price=int(a.price??0,0,1000000),day=worldDay(s)
 must((wallet(s)[c.id]||0)>=Math.ceil(price/2),'Sem PO para o sinal (metade do preço).')
 wallet(s)[c.id]-=Math.ceil(price/2)
 l.orders.push({id:uid(),who:c.id,name:c.name,item:trim(a.item,60)||'Encomenda',maker:trim(a.maker,40)||'Artesão',price,paid:Math.ceil(price/2),ready:day!=null?day+days:null,days,done:false})
 s.log.push([c.name,'Encomenda '+(trim(a.item,60)||'um item')+' a '+(trim(a.maker,40)||'um artesão')+' · '+price+' PO (sinal de '+Math.ceil(price/2)+') · pronta em '+days+' dia(s)'])
 break}
 case 'lendasOrderDeliver':{
 must(gm);const x=l.orders.find(v=>v.id===a.order&&!v.done);must(x,'Encomenda não encontrada.')
 const t=tok(x.who),rest=x.price-x.paid,w=wallet(s)
 must(!t||(w[t.id]||0)>=rest,'Faltam PO para pagar o restante ('+rest+').')
 if(t){w[t.id]-=rest;const list=JSON.parse(t.fields?.gear||'[]');list.push({name:x.item,qty:1,weight:0,ac:0});t.fields.gear=JSON.stringify(list)}
 x.done=true;s.log.push([x.name,'Recebe '+x.item+' de '+x.maker+(rest?' · paga os '+rest+' PO restantes':'')])
 break}
 // ── 32 · Leis, crimes e julgamentos ──
 case 'lendasLaw':{
 must(gm)
 if(a.remove){l.laws=l.laws.filter(x=>x.id!==a.law);break}
 must(l.laws.length<60,'Limite de 60 leis.')
 l.laws.push({id:uid(),region:trim(a.region,40)||'Todo o reino',text:text(a.text,300),penalty:trim(a.penalty,80)})
 break}
 case 'lendasCrime':{
 must(gm)
 const STATUS=['Suspeito','Procurado','Preso','Em julgamento','Condenado','Absolvido','Cumprindo pena','Livre']
 const old=a.crime&&l.crimes.find(x=>x.id===a.crime)
 const entry={who:trim(a.who,60),crime:trim(a.what,120),region:trim(a.region,40),witnesses:text(a.witnesses,300),evidence:text(a.evidence,400),bounty:int(a.bounty??0,0,1000000),status:STATUS.includes(a.status)?a.status:'Suspeito',sentence:trim(a.sentence,80),secret:!!a.secret}
 must(entry.who&&entry.crime,'Diga quem e o quê.')
 if(old){if(old.status!==entry.status&&!entry.secret)s.log.push(['Justiça',entry.who+' · '+entry.status+(entry.sentence?' · '+entry.sentence:'')]);Object.assign(old,entry)}
 else{must(l.crimes.length<100,'Limite de 100 registros.');l.crimes.push({id:uid(),...entry});if(!entry.secret&&entry.bounty)s.log.push(['Justiça','Procura-se '+entry.who+' · '+entry.crime+' · recompensa de '+entry.bounty+' PO'])}
 break}
 // ── 34 · Planos e sonhos ──
 case 'lendasPlane':{
 must(gm)
 const plane=trim(a.plane,40)
 for(const id of (Array.isArray(a.targets)?a.targets:[]).slice(0,20)){const t=tok(id);if(!t)continue;if(plane)t.plane=plane;else delete t.plane}
 if(plane&&(a.rate||a.rules))l.planes[plane]={rate:trim(a.rate,40),rules:text(a.rules,400)}
 secret(s,'Planos',(plane?'Peças levadas para '+plane:'Peças de volta ao plano material'))
 break}
 // ── 35 · Controle emprestado e disfarces ──
 case 'lendasControl':{
 must(gm);const t=tok(a.target);must(t,'Escolha a peça.')
 if(a.back){must(t.lentFrom!=null,'Esta peça não está emprestada.');t.owner=t.lentFrom;delete t.lentFrom;secret(s,t.name,'Controle devolvido');break}
 const to=String(a.user||'');must(to===s.gm||s.members.includes(to),'Escolha alguém da mesa.')
 if(t.lentFrom==null)t.lentFrom=t.owner;t.owner=to
 secret(s,t.name,'Controle emprestado para '+to+(a.reason?' · '+trim(a.reason,80):''))
 break}
 case 'lendasDisguise':{
 const t=tok(a.target);must(own(t),'Escolha uma peça sua.')
 if(a.reveal){const real=l.disguises[t.id];must(real,'Sem disfarce.');const fake=t.name;t.name=real;delete l.disguises[t.id];s.log.push([real,fake+' era '+real+'!']);break}
 const fake=trim(a.name,40);must(fake,'Escolha o nome falso.')
 if(!l.disguises[t.id])l.disguises[t.id]=t.name
 t.name=fake;secret(s,fake,'Identidade falsa de '+l.disguises[t.id]+(a.goal?' · objetivo: '+trim(a.goal,120):''))
 break}
 // ── 37 · Competições ──
 case 'lendasContest':{
 must(gm)
 const kind=String(a.kind||'')
 must(['Arco e flecha','Corrida','Bebida','Três dados'].includes(kind),'Competição inválida.')
 const ps=(Array.isArray(a.targets)?a.targets:[]).map(tok).filter(Boolean).slice(0,8)
 must(ps.length>=2,'Escolha pelo menos dois competidores.')
 const bonus=t=>Number(a.bonuses?.[t.id])||0,lines=[]
 let winner
 if(kind==='Bebida'){
 let dc=10,alive=[...ps],round=1
 while(alive.length>1&&round<=12){
 const next=alive.filter(t=>roll(d20('normal',bonus(t)),die).total>=dc)
 lines.push('Caneca '+round+' (CD '+dc+'): '+(alive.filter(t=>!next.includes(t)).map(t=>t.name).join(', ')||'ninguém')+' cai')
 if(next.length)alive=next
 dc+=2;round++
 }
 winner=alive.length===1?alive[0]:null
 }else{
 const rounds=kind==='Três dados'?1:int(a.rounds??3,1,5),score=new Map(ps.map(t=>[t,0]))
 for(let i=0;i<rounds;i++)for(const t of ps)score.set(t,score.get(t)+(kind==='Três dados'?roll('3d6',die).total:roll(d20('normal',bonus(t)),die).total))
 const best=Math.max(...score.values()),top=ps.filter(t=>score.get(t)===best)
 lines.push(ps.map(t=>t.name+' '+score.get(t)).join(' · '))
 winner=top.length===1?top[0]:null
 }
 const prize=int(a.prize??0,0,100000)
 if(winner&&prize)wallet(s)[winner.id]=(wallet(s)[winner.id]||0)+prize
 l.contests.push({at:Date.now(),kind,winner:winner?.name||'empate',lines});if(l.contests.length>20)l.contests.shift()
 s.log.push(['Festival',kind+' · '+lines.join(' / ')+' · '+(winner?'vence '+winner.name+(prize?' ('+prize+' PO)':''):'empate')])
 break}
 // ── 38 · Rumores ──
 case 'lendasRumor':{
 must(gm)
 if(a.remove){l.rumors=l.rumors.filter(x=>x.id!==a.rumor);break}
 const cities=String(a.cities||'').split(',').map(v=>trim(v,40)).filter(Boolean).slice(0,10)
 must(cities.length,'Informe as cidades por onde o rumor passa, separadas por vírgula.')
 const body=text(a.text,300);must(body,'Escreva o rumor.')
 l.rumors.push({id:uid(),truth:a.truth==='falso'?'falso':a.truth==='verdade'?'verdade':'?',cities,reach:{[cities[0]]:body},spread:1})
 break}
 case 'lendasRumorSpread':must(gm);spread(l);break
 // ── 39 e 42 · Projetos, pesquisas e treinos entre sessões ──
 case 'lendasProject':{
 must(own(c),'Escolha seu personagem.')
 must(l.projects.filter(x=>x.who===c.id&&!x.done).length<5,'Limite de 5 projetos abertos por personagem.')
 const KINDS=['Pesquisa mágica','Experimento','Treinamento','Ofício','Projeto do grupo','Ação secreta']
 must(KINDS.includes(a.kind),'Tipo inválido.')
 l.projects.push({id:uid(),who:c.id,name:c.name,by:user,kind:a.kind,title:trim(a.title,60)||a.kind,goal:int(a.goal??5,1,50),dc:int(a.dc??12,5,30),progress:0,notes:[],secret:a.kind==='Ação secreta'||!!a.secret,done:false,helpers:[]})
 break}
 case 'lendasProjectWork':{
 must(own(c),'Escolha seu personagem.')
 const x=l.projects.find(v=>v.id===a.project&&!v.done);must(x,'Projeto não encontrado.')
 must(x.who===c.id||x.kind==='Projeto do grupo','Só quem começou pode trabalhar neste projeto.')
 const r=roll(d20('normal',int(a.bonus??0,-10,30)),die)
 let gain=r.total>=x.dc+10?3:r.total>=x.dc+5?2:r.total>=x.dc?1:0,note=''
 if(x.kind==='Experimento'){const k=die(SURPRISE.length)-1;note=SURPRISE[k];gain+=k===1?1:k===2?-1:k===4?2:0}
 x.progress=Math.max(0,Math.min(x.goal,x.progress+gain))
 if(x.kind==='Projeto do grupo'&&!x.helpers.includes(c.name))x.helpers.push(c.name)
 x.notes.push(c.name+': '+r.total+(note?' · '+note:'')+' · '+x.progress+'/'+x.goal);if(x.notes.length>12)x.notes.shift()
 const line=x.title+' · '+(gain>0?'+'+gain:gain<0?String(gain):'sem avanço')+' ('+x.progress+'/'+x.goal+')'+(note?' · '+note:'')
 if(x.secret)secret(s,c.name,line);else s.log.push([c.name,line])
 if(x.progress>=x.goal){x.ready=true;secret(s,c.name,x.title+' está pronto para o mestre resolver')}
 break}
 case 'lendasProjectResolve':{
 must(gm);const x=l.projects.find(v=>v.id===a.project&&!v.done);must(x,'Projeto não encontrado.')
 x.done=true;x.result=text(a.result,400)
 const line=x.title+' · concluído'+(x.result?' · '+x.result:'')
 if(x.secret)secret(s,x.name,line);else s.log.push([x.name,line])
 break}
 // ── 48 · Trava de regras durante a sessão ──
 case 'lendasRulesLock':must(gm);l.rulesLock=!!a.on;s.log.push(['Mesa',l.rulesLock?'Regras travadas até o fim da sessão':'Regras destravadas']);break
 // ── 49 · Negociação e rivalidades ──
 case 'lendasAttitude':{
 must(gm);const t=tok(a.target);must(t&&t.npc,'Escolha uma criatura.')
 l.attitudes[t.id]=int(a.attitude??1,0,2);break}
 case 'lendasParley':{
 must(own(c),'Escolha seu personagem.')
 const t=tok(a.target);must(t&&t.npc,'Escolha uma criatura.')
 const att=l.attitudes[t.id]??1,dc=[20,15,10][att],r=roll(d20('normal',int(a.bonus??0,-10,30)),die)
 let next=att
 if(r.total>=dc)next=Math.min(2,att+1);else if(r.total<=dc-5)next=0
 l.attitudes[t.id]=next
 require('./roll-server.cjs').enqueue(s,c.name,(a.approach==='intimidate'?'Intimidar':'Negociar')+' · '+t.name,r,{dc,outcome:next>att?'Melhora':next<att?'Piora':'Sem mudança'})
 s.log.push([t.name,'Atitude: '+ATTITUDE[att]+' → '+ATTITUDE[next]+(next===2&&att<2?' · aceita conversar':next===0&&att>0?' · fica hostil':'')])
 break}
 case 'lendasRival':{
 must(gm);const t=tok(a.target);must(t&&t.npc,'Escolha uma criatura.')
 const key=t.fields?.rivalKey||t.name
 const r=l.rivals[key]??={name:t.name,rivals:[],notes:[],encounters:0}
 if(a.rival&&!r.rivals.includes(trim(a.rival,40)))r.rivals.push(trim(a.rival,40))
 if(a.note)r.notes.push(trim(a.note,160))
 if(a.encounter)r.encounters++
 r.rivals=r.rivals.slice(-8);r.notes=r.notes.slice(-12)
 break}
 default:return require('./regras.cjs').act(s,a,c,gm,user)
 }
 return true
}
function spread(l){
 for(const x of l.rumors){
 if(x.spread>=x.cities.length)continue
 const from=x.reach[x.cities[x.spread-1]]
 x.reach[x.cities[x.spread]]=DISTORT[crypto.randomInt(0,DISTORT.length)](from).slice(0,400)
 x.spread++
 }
}
// A cada dia do calendário os rumores andam uma cidade.
function tick(s){
 const l=s.lendas;if(!l?.rumors?.length||!s.link)return
 const day=worldDay(s);if(day==null)return
 if(l.rumorDay==null){l.rumorDay=day;return}
 while(l.rumorDay<day){spread(l);l.rumorDay++}
}
// Mostra a inscrição conforme o que cada pessoa sabe.
function reading(s,x,user,gm){
 if(gm)return {text:x.text,level:'mestre'}
 const knows=require('./session-tools.cjs').knows,mine=s.party.filter(t=>t.owner===user)
 if(mine.some(t=>knows(t,x.language)))return {text:x.text,level:'fluente'}
 let share=(s.lendas.deciphered[x.id]||{})[user]||0
 if(mine.some(t=>x.related.some(r=>knows(t,r))))share=Math.min(1,share+.5)
 if(share>=1)return {text:x.text,level:'decifrada'}
 const words=x.text.split(/(\s+)/)
 const keep=(i)=>((i*2654435761)>>>0)%100<share*100
 return {text:words.map((w,i)=>/\s/.test(w)||keep(i)?w:'᚛'+'ᚠᚢᚦᚨᚱᚲ'.slice(0,Math.min(6,w.length))+'᚜').join(''),level:share?Math.round(share*100)+'% decifrado':'indecifrável'}
}
function view(s,l,gm,user){
 data(l)
 const mine=s.party.filter(t=>t.owner===user).map(t=>t.id)
 return {
 afflictions:gm?l.afflictions:Object.fromEntries(Object.entries(l.afflictions).filter(([id])=>mine.includes(id))),
 dturn:gm?l.dturn:undefined,
 levers:l.levers.map(x=>({...x,target:gm?x.target:undefined})),
 inscriptions:l.inscriptions.map(x=>({id:x.id,title:x.title,language:x.language,dc:x.dc,...reading(s,x,user,gm),related:gm?x.related:undefined})),
 auctions:l.auctions.filter(x=>x.open||Date.now()-(x.bids.at(-1)?.at||0)<864e5),
 orders:gm?l.orders:l.orders.filter(x=>mine.includes(x.who)),
 laws:l.laws,crimes:l.crimes.filter(x=>gm||!x.secret),
 planes:gm?l.planes:undefined,
 disguises:gm?l.disguises:undefined,
 contests:l.contests,
 rumors:gm?l.rumors:l.rumors.map(x=>({id:x.id,reach:x.reach})),
 projects:l.projects.filter(x=>gm||x.by===user||!x.secret).map(x=>gm||x.by===user?x:{...x,notes:[]}),
 rulesLock:!!l.rulesLock,
 attitudes:gm?l.attitudes:undefined,rivals:gm?l.rivals:undefined
 }
}
module.exports={act,view,tick,reading,spread}
