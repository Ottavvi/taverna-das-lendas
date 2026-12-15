'use strict'
// Bloco 6 · Campanhas e missões: consequências das missões ramificadas com recompensa confirmada,
// cartas e pergaminhos com destinatários, registros ligados a fichas e ao mapa e o resumo para retomar a sessão.
// Bloco 9 · Mundo vivo: rotinas de PdM pelo calendário e clima do mapa seguindo o clima da região.
const crypto=require('node:crypto')
const trim=(v,n=80)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n)
const text=(v,n=400)=>String(v??'').trim().slice(0,n)
function must(ok,msg='Ação reservada ao mestre'){if(!ok)throw Error(msg)}
function int(v,min,max){const n=Number(v);must(Number.isInteger(n)&&n>=min&&n<=max,'Valor fora dos limites');return n}
const KINDS=['Carta','Pergaminho','Bilhete','Diário']
const PERIODS=['Manhã','Tarde','Noite','Madrugada']
function data(l){
 l.letters??=[];l.entryLinks??={};l.sessions??=[];l.routines??=[]
 return l
}
const vault=()=>require('./archive.cjs')
function arrived(s,x){
 if(x.lost)return false
 if(x.deliverDay!=null){try{return vault().world(s).day>=x.deliverDay}catch{return true}}
 return (x.deliverAt||0)<=Date.now()
}

function act(s,a,c,gm,user,l){
 data(l)
 const journal=s.journal||[]
 switch(a.action){
 // ── Missões ramificadas ──
 case 'lendasMissionPlan':{
 must(gm)
 const m=journal.find(x=>x.id===a.entry&&x.type==='Missão');must(m,'Missão não encontrada.')
 const out={}
 for(const path of m.paths||[]){
 const v=a.outcomes?.[path];if(!v)continue
 out[path]={gold:int(v.gold??0,0,1000000),xp:int(v.xp??0,0,1000000),faction:trim(v.faction,40),rep:int(v.rep??0,-100,100),
 reveal:(Array.isArray(v.reveal)?v.reveal:[]).filter(id=>journal.some(x=>x.id===id)).slice(0,10),text:text(v.text,500)}
 }
 m.outcomes=out
 break}
 case 'lendasMissionReward':{
 must(gm)
 const m=journal.find(x=>x.id===a.entry&&x.type==='Missão');must(m,'Missão não encontrada.')
 must(m.done,'Conclua a missão em Crônicas antes de entregar a recompensa.')
 must(!m.rewarded,'A recompensa desta missão já foi entregue.')
 must(m.choice||!m.paths?.length,'Escolha em Crônicas o caminho que o grupo seguiu.')
 const o=m.outcomes?.[m.choice]||{}
 const heroes=(Array.isArray(a.targets)?a.targets:[]).map(id=>s.party.find(t=>t.id===id&&!t.npc)).filter(Boolean)
 must(heroes.length,'Escolha quem participou.')
 const notes=[]
 if(o.gold){
 const w=(s.ext??={}).wallet??={},share=Math.floor(o.gold/heroes.length),rest=o.gold-share*heroes.length
 for(const h of heroes)w[h.id]=(w[h.id]||0)+share
 if(rest){w.chest=(w.chest||0)+rest;s.ext.chest=w.chest}
 notes.push(o.gold+' PO ('+share+' para cada'+(rest?', '+rest+' no tesouro':'')+')')
 }
 if(o.xp){
 for(const h of heroes){h.fields??={};h.fields.bio3=String((parseInt(String(h.fields.bio3||0).replace(/\D/g,''))||0)+o.xp)}
 notes.push(o.xp+' XP para cada')
 }
 if(o.faction&&o.rep){
 if(s.link)vault().lore(s,{action:'world',kind:'reputation',title:o.faction,change:o.rep,text:'Consequência de '+m.title},user,gm,s.gm===user,c)
 else{l.fame??={};const f=l.fame[o.faction]??={fame:0,infamy:0},step=Math.max(1,Math.round(Math.abs(o.rep)/5));if(o.rep>0)f.fame=Math.min(20,f.fame+step);else f.infamy=Math.min(20,f.infamy+step)}
 notes.push(o.faction+' '+(o.rep>0?'+':'')+o.rep)
 }
 for(const id of o.reveal||[]){const x=journal.find(e=>e.id===id);if(x?.private&&!x.recipient){x.private=false;notes.push('revelado: '+x.title)}}
 m.rewarded={at:Date.now(),to:heroes.map(h=>h.name)}
 s.log.push(['Missão',m.title+(m.choice?' · '+m.choice:'')+' · '+(notes.join(' · ')||'sem recompensa registrada')+(o.text?' · '+o.text:'')])
 break}
 // ── Cartas e pergaminhos ──
 case 'lendasLetter':{
 const to=(Array.isArray(a.to)?a.to:[]).filter(u=>u===s.gm||s.members.includes(u)).slice(0,10)
 must(to.length,'Escolha pelo menos um destinatário.')
 must(KINDS.includes(a.kind),'Tipo inválido.')
 const from=c&&(gm||c.owner===user)?c.name:gm?trim(a.signature,40)||'Mestre':user
 const body=text(a.text,2000);must(body,'Escreva a mensagem.')
 must(l.letters.length<300,'Limite de 300 cartas. Apague as antigas.')
 // Mensageiro: demora dias do calendário (ou minutos reais sem calendário) e pode ser interceptado. Correio mágico chega na hora.
 const courier=a.courier==='mensageiro'?'mensageiro':'magico'
 let day=null
 try{if(s.link)day=require('./archive.cjs').world(s).day}catch{}
 const days=courier==='mensageiro'?int(a.days??1,0,60):0
 l.letters.push({id:crypto.randomUUID(),kind:a.kind,title:trim(a.title,60)||a.kind,text:body,from,by:user,to,seal:trim(a.seal,40),vanish:!!a.vanish,read:{},at:Date.now(),
 courier,deliverDay:courier==='mensageiro'&&day!=null?day+days:null,deliverAt:courier==='mensageiro'&&day==null?Date.now()+days*60000:Date.now()})
 s.log.push(['Correio',a.kind+' de '+from+' para '+to.length+' destinatário(s)'+(courier==='mensageiro'?' · por mensageiro, '+days+(day!=null?' dia(s)':' min'):'')+(a.seal?' · selo: '+trim(a.seal,40):'')])
 break}
 case 'lendasLetterIntercept':{
 must(gm)
 const x=l.letters.find(v=>v.id===a.letter);must(x&&x.courier==='mensageiro'&&!arrived(s,x),'Só cartas em trânsito por mensageiro.')
 x.intercepted=true;if(a.stop)x.lost=true
 s.log.push(['Correio',x.text,undefined,undefined,crypto.randomUUID(),{speech:true,audience:[s.gm]}])
 if(x.seal&&!a.stop)x.broken=true
 break}
 case 'lendasLetterRead':{
 const x=l.letters.find(v=>v.id===a.letter);must(x&&x.to.includes(user)&&arrived(s,x),'Carta não encontrada.')
 x.read[user]=Date.now()
 break}
 case 'lendasLetterDelete':{
 const x=l.letters.find(v=>v.id===a.letter);must(x&&(gm||x.by===user),'Carta não encontrada.')
 l.letters=l.letters.filter(v=>v!==x);break}
 // ── Registros ligados a fichas e ao mapa ──
 case 'lendasEntryLink':{
 must(gm)
 const x=journal.find(e=>e.id===a.entry);must(x,'Registro não encontrado.')
 const who=(Array.isArray(a.who)?a.who:[]).filter(id=>s.party.some(t=>t.id===id)).slice(0,20)
 const cell=a.cell===''||a.cell==null?null:int(a.cell,0,require('./geometry.js').size(s.ext)-1)
 if(!who.length&&cell==null)delete l.entryLinks[x.id];else l.entryLinks[x.id]={who,cell}
 break}
 // ── Retomada da sessão ──
 case 'lendasSessionMark':{
 must(gm)
 const visible=require('./session-tools.cjs').history(s.log,'').filter(r=>!r[5]?.audience).slice(-40)
 const open=journal.filter(x=>x.type==='Missão'&&!x.done&&!x.private).map(x=>x.title)
 l.sessions.push({id:crypto.randomUUID(),at:Date.now(),label:trim(a.label,60)||'Sessão '+(l.sessions.length+1),note:text(a.note,800),
 lines:visible.map(r=>[trim(r[0],40),trim(typeof r[2]==='number'?(r[1]||'Rolagem')+' = '+r[2]:r[1],160)]),
 missions:open.slice(0,15),threads:(l.threads||[]).filter(t=>!t.secret&&!t.done).map(t=>t.title).slice(0,15),
 party:s.party.filter(t=>!t.npc).map(t=>({name:t.name,hp:t.hp,max:Number(t.fields?.bio4)||t.hp}))})
 if(l.sessions.length>30)l.sessions.shift()
 s.log.push(['Mesa','Fim de '+l.sessions.at(-1).label+'. O resumo fica em Mundo → Linha do tempo.'])
 break}
 // ── Rotinas de PdM ──
 case 'lendasRoutine':{
 must(gm)
 if(a.remove){l.routines=l.routines.filter(r=>r.id!==a.routine);break}
 must(l.routines.length<60,'Limite de 60 rotinas.')
 const plan=Object.fromEntries(PERIODS.map(p=>[p,trim(a.plan?.[p],80)]))
 const days=(Array.isArray(a.days)?a.days:[]).map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<7)
 const entry={npc:trim(a.npc,40),plan,days:days.length?[...new Set(days)]:[0,1,2,3,4,5,6],public:!!a.public}
 must(entry.npc,'Dê o nome do PdM.')
 const old=a.routine&&l.routines.find(r=>r.id===a.routine)
 if(old)Object.assign(old,entry);else l.routines.push({id:crypto.randomUUID(),...entry})
 break}
 case 'lendasWeatherFollow':
 must(gm);l.weatherFollow=!!a.on;l.lastDay=null;break
 default:return require('./oficina.cjs').act(s,a,c,gm,user,l)
 }
 return true
}
// Dia do calendário do mundo e o que muda com ele.
const WEATHER={'Chuva':'rain','Neblina':'fog','Vento forte':'leaves','Nublado':'clear','Céu limpo':'clear'}
function tick(s){
 const l=s.lendas
 if(!l||!s.link)return
 let w
 try{w=vault().world(s)}catch{return}
 if(l.lastDay===w.day)return
 const first=l.lastDay==null
 l.lastDay=w.day
 if(first)return
 if(l.weatherFollow){
 const m=w.markets.find(x=>x.name===s.region)
 const kind=WEATHER[m?.weather]
 if(kind){l.weather={...l.weather,kind,version:(l.weather?.version||0)+1};s.log.push(['Ambiente','Dia '+w.day+' · '+m.weather+' em '+m.name])}
 }
}
function routinesToday(l,day){
 const weekday=((day||1)-1)%7
 return (l.routines||[]).filter(r=>r.days.includes(weekday))
}
function view(s,l,gm,user){
 data(l)
 let day=1
 try{if(s.link)day=vault().world(s).day}catch{}
 const ids=new Set(require('./archive.cjs').journal(s,user,gm).map(x=>x.id))
 return {
 letters:l.letters.filter(x=>x.to.includes(user)&&arrived(s,x)||x.by===user||gm&&(x.to.includes(s.gm)&&arrived(s,x)||x.courier==='mensageiro'&&!arrived(s,x)&&!x.lost)).map(x=>{
 if(gm&&x.by!==user&&!x.to.includes(user)||gm&&!arrived(s,x)&&x.by!==user)return {id:x.id,kind:x.kind,title:x.title,from:x.from,to:x.to,seal:x.seal,at:x.at,transit:true,intercepted:!!x.intercepted,text:x.intercepted?x.text:''}
 const mine=x.to.includes(user),gone=x.vanish&&mine&&x.read[user]&&Date.now()-x.read[user]>60000
 return {id:x.id,kind:x.kind,title:x.title,from:x.from,to:x.to,seal:x.seal,broken:!!x.broken,courier:x.courier,transit:!arrived(s,x),vanish:x.vanish,at:x.at,
 text:gone?'':x.text,gone,read:mine?!!x.read[user]:undefined,readBy:x.by===user||gm?Object.keys(x.read):undefined,mine:x.by===user}
 }),
 entryLinks:Object.fromEntries(Object.entries(l.entryLinks).filter(([id])=>ids.has(id)).map(([id,v])=>[id,{...v,title:(s.journal||[]).find(e=>e.id===id)?.title||''}])),
 sessions:l.sessions.map(x=>gm?x:{...x,note:undefined}),
 day,weekday:((day-1)%7),
 routines:gm?l.routines:routinesToday(l,day).filter(r=>r.public).map(({npc,plan})=>({npc,plan})),
 routinesToday:gm?routinesToday(l,day).map(r=>r.id):undefined,
 weatherFollow:!!l.weatherFollow
 }
}
// Contas para o Correio, fora do bloco 'lendas' (que não leva nomes de conta por causa do cartão X).
function recipients(s,user){
 return [s.gm,...(s.members||[])].filter(u=>u!==user).map(u=>({user:u,gm:u===s.gm,names:s.party.filter(t=>t.owner===u&&!t.npc).map(t=>t.name)}))
}
module.exports={act,view,tick,recipients,PERIODS}
