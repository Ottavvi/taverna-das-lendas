'use strict'
// Recursos novos da Taverna das Lendas: clima e luz, cronômetro por turno,
// segurança da mesa (cartão X, sessão zero, avisos, avaliação), memórias
// (momentos, memorial, estatísticas de dados) e o modo TV.
const crypto=require('node:crypto')
const trim=(v,n=80)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n)
const text=(v,n=400)=>String(v??'').trim().slice(0,n)
function must(ok,msg='Ação reservada ao mestre'){if(!ok)throw Error(msg)}
function int(v,min,max){const n=Number(v);must(Number.isInteger(n)&&n>=min&&n<=max,'Valor fora dos limites');return n}

const WEATHER=['clear','rain','storm','snow','fog','ash','leaves']
const TIME=['day','dawn','dusk','night']
const FATES=['Caído','Aposentado','Desaparecido','Ascendido']

function data(s){
 const l=s.lendas??={}
 l.salt??=crypto.randomBytes(12).toString('hex')
 l.weather??={kind:'clear',time:'day',intensity:2,version:0}
 l.turnTimer??=0
 l.zero??={}
 l.warnings??=[]
 l.feedback??={round:1,votes:{}}
 l.moments??=[]
 l.memorial??=[]
 l.stats??={}
 l.seen??=0
 l.snaps??=[];l.points??=[];l.polls??=[];l.roles??={};l.threads??=[];l.bonds??=[];l.fame??={};l.results??=[]
 return l
}
// Ações que mexem no combate ganham uma cópia automática antes, para o mestre poder desfazer.
const UNDOABLE=['attack','areaCast','health','next','begin','finish','resolveReaction','spendReaction','status','move','lendasShape','lendasShapeEnd','lendasCast','lendasCastApply','lendasLegendUse','lendasLegendResist','lendasLair']
function capture(s,label,full){
 return {id:crypto.randomUUID(),at:Date.now(),label:trim(label,60),turn:s.turn||null,round:s.round||0,
 party:(s.party||[]).map(t=>({id:t.id,hp:t.hp,x:t.x,y:t.y,ac:t.ac,init:t.init,initiative:t.initiative,conditions:t.conditions,
 f:Object.fromEntries(['bio4','bio5','bio6','bio9','bio10','spells3','shape','poolSpent'].filter(k=>t.fields?.[k]!=null).map(k=>[k,t.fields[k]])),
 // Pontos de restauração guardam a ficha inteira (mochila, magias, anotações).
 full:full?structuredClone(t.fields||{}):undefined})),
 legend:s.lendas?.legend?structuredClone(s.lendas.legend):undefined}
}
const LABELS={attack:'Ataque',areaCast:'Área',health:'Vida',next:'Próximo turno',begin:'Início do combate',finish:'Fim do combate',resolveReaction:'Reação',spendReaction:'Reação',status:'Condição',move:'Movimento',lendasShape:'Forma alternativa',lendasShapeEnd:'Fim da forma',lendasCast:'Magia',lendasCastApply:'Magia aplicada',lendasLegendUse:'Ação lendária',lendasLegendResist:'Resistência lendária',lendasLair:'Ação de covil'}
function snapshot(s,a,name){
 if(!UNDOABLE.includes(a.action)||(!s.round&&a.action!=='begin'))return
 const l=data(s)
 l.snaps.push(capture(s,LABELS[a.action]+(name?' · '+name:'')))
 l.redo=[]
 if(l.snaps.length>15)l.snaps.splice(0,l.snaps.length-15)
}
function restore(s,snap){
 const ids=new Set(snap.party.map(t=>t.id))
 for(const saved of snap.party){
 const t=s.party.find(x=>x.id===saved.id);if(!t)continue
 Object.assign(t,{hp:saved.hp,x:saved.x,y:saved.y,ac:saved.ac,init:saved.init,initiative:saved.initiative,conditions:saved.conditions})
 t.fields??={}
 if(saved.full)t.fields=structuredClone(saved.full)
 else for(const k of ['bio4','bio5','bio6','bio9','bio10','spells3','shape','poolSpent'])if(saved.f[k]==null)delete t.fields[k];else t.fields[k]=saved.f[k]
 }
 // Ações lendárias, resistências e covil voltam junto.
 if(snap.legend&&s.lendas)s.lendas.legend=structuredClone(snap.legend)
 if(snap.turn)s.turn=snap.turn;else delete s.turn
 s.round=snap.round
 delete s.pending
 return s.party.filter(t=>!ids.has(t.id)).length
}
const anon=(l,user)=>crypto.createHash('sha256').update(l.salt+':'+user).digest('hex').slice(0,16)
const lines=(v,max=12)=>(Array.isArray(v)?v:String(v||'').split(/\r?\n/)).map(x=>trim(x,80)).filter(Boolean).slice(0,max)

// Ações. Devolve true quando a ação pertence a este módulo.
function act(s,a,c,gm,user){
 const action=String(a.action||'')
 if(!action.startsWith('lendas'))return false
 const l=data(s)
 switch(action){
 case 'lendasWeather':{
 must(gm)
 must(WEATHER.includes(a.kind)&&TIME.includes(a.time),'Clima ou horário inválido.')
 l.weather={kind:a.kind,time:a.time,intensity:int(a.intensity,1,3),version:l.weather.version+1}
 const names={clear:'Céu limpo',rain:'Chuva',storm:'Tempestade',snow:'Neve',fog:'Neblina',ash:'Cinzas e brasas',leaves:'Folhas ao vento'}
 const hours={day:'dia',dawn:'alvorecer',dusk:'entardecer',night:'noite'}
 if(a.announce)s.log.push(['Ambiente',names[a.kind]+' · '+hours[a.time]])
 break}
 case 'lendasTurnTimer':
 must(gm);l.turnTimer=int(a.seconds,0,600);break
 case 'lendasXCard':
 // Sem nome: ninguém, nem o mestre, vê quem tocou o cartão.
 must(!l.xcard||Date.now()-l.xcard>30000,'O cartão X já foi tocado agora há pouco.')
 l.xcard=Date.now()
 s.log.push(['Cartão X','Alguém tocou o cartão X. O mestre vai ajustar ou pular a cena, sem perguntas.'])
 break
 case 'lendasXClear':
 must(gm);delete l.xcard;break
 case 'lendasZero':{
 const key=anon(l,user)
 if(a.clear){delete l.zero[key];break}
 const entry={lines:lines(a.lines),veils:lines(a.veils),tone:{}}
 for(const k of ['combate','exploracao','interpretacao','misterio','humor'])entry.tone[k]=int(a.tone?.[k]??3,1,5)
 entry.note=text(a.note,300)
 must(entry.lines.length+entry.veils.length+Object.keys(entry.tone).length,'Preencha pelo menos um campo.')
 must(Object.keys(l.zero).length<80||l.zero[key],'Limite de respostas atingido.')
 l.zero[key]=entry;break}
 case 'lendasWarnings':
 must(gm);l.warnings=lines(a.warnings,15);break
 case 'lendasFeedback':{
 const score=int(a.score,1,5)
 l.feedback.votes[anon(l,user)]={score,text:text(a.text,300)}
 break}
 case 'lendasFeedbackReset':
 must(gm);l.feedback={round:l.feedback.round+1,votes:{}};break
 case 'lendasMoment':{
 const body=text(a.text,300)
 must(body,'Descreva o momento.')
 must(l.moments.length<200,'Limite de 200 momentos. Retire algum antes.')
 l.moments.push({id:crypto.randomUUID(),text:body,who:trim(a.who,40),by:user,at:Date.now(),approved:gm})
 break}
 case 'lendasMomentReview':{
 must(gm)
 const m=l.moments.find(x=>x.id===a.moment)
 must(m,'Momento não encontrado.')
 if(a.remove)l.moments=l.moments.filter(x=>x!==m)
 else m.approved=true
 break}
 case 'lendasMemorial':{
 must(gm)
 if(a.remove){l.memorial=l.memorial.filter(x=>x.id!==a.entry);break}
 must(FATES.includes(a.fate),'Destino inválido.')
 const t=s.party.find(x=>x.id===a.target)
 const name=trim(t?.name||a.name,40)
 must(name,'Escolha um personagem.')
 must(l.memorial.length<100,'Limite de 100 registros no memorial.')
 l.memorial.push({id:crypto.randomUUID(),name,role:trim(t?.role||a.role,40),level:trim(t?.fields?.level||a.level,3),fate:a.fate,epitaph:text(a.epitaph,300),portrait:t?.fields?.portrait?.startsWith('data:image/')?t.fields.portrait.slice(0,32000):'',at:Date.now()})
 if(t&&a.retire){s.party=s.party.filter(x=>x!==t);if(s.turn===t.id){delete s.turn;s.round=0}}
 break}
 case 'lendasStatsReset':
 must(gm);l.stats={};break
 case 'lendasTactics':
 must(gm)
 l.tactics={cover:!!a.cover,opportunity:!!a.opportunity,flanking:!!a.flanking}
 break
 case 'lendasUndo':{
 must(gm)
 const snap=l.snaps.pop()
 must(snap,'Nada para desfazer.')
 l.redo??=[];l.redo.push(capture(s,snap.label));if(l.redo.length>15)l.redo.shift()
 const extra=restore(s,snap)
 s.log.push(['Mestre','Desfez: '+snap.label+(extra?' · '+extra+' peça(s) nova(s) mantida(s)':'')])
 break}
 case 'lendasRedo':{
 must(gm)
 const again=l.redo?.pop()
 must(again,'Nada para refazer.')
 l.snaps.push(capture(s,again.label))
 restore(s,again)
 s.log.push(['Mestre','Refez: '+again.label])
 break}
 case 'lendasPoint':{
 must(gm)
 const name=trim(a.label,60)||'Ponto de restauração'
 l.points.push(capture(s,name,true));if(l.points.length>10)l.points.shift()
 s.log.push(['Mestre','Ponto de restauração: '+name])
 break}
 case 'lendasRestore':{
 must(gm)
 const snap=l.points.find(p=>p.id===a.point)
 must(snap,'Ponto não encontrado.')
 l.snaps.push(capture(s,'Antes de voltar a '+snap.label))
 const extra=restore(s,structuredClone(snap))
 s.log.push(['Mestre','Voltou ao ponto: '+snap.label+(extra?' · '+extra+' peça(s) nova(s) mantida(s)':'')])
 break}
 case 'lendasPointDelete':
 must(gm);l.points=l.points.filter(p=>p.id!==a.point);break
 case 'lendasPoll':{
 const question=text(a.question,160),options=lines(a.options,8)
 must(question&&options.length>=2,'Escreva a pergunta e pelo menos duas opções.')
 must(new Set(options).size===options.length,'As opções precisam ser diferentes.')
 must(l.polls.filter(p=>p.open).length<10,'Feche alguma votação antes de abrir outra.')
 l.polls.push({id:crypto.randomUUID(),question,options,secret:!!a.secret,open:true,by:user,at:Date.now(),votes:{}})
 if(l.polls.length>30)l.polls.splice(0,l.polls.length-30)
 s.log.push(['Votação',question])
 break}
 case 'lendasVote':{
 const p=l.polls.find(x=>x.id===a.poll)
 must(p&&p.open,'Votação encerrada.')
 const i=int(a.option,0,p.options.length-1)
 p.votes[p.secret?anon(l,user):user]=i
 break}
 case 'lendasPollClose':{
 const p=l.polls.find(x=>x.id===a.poll)
 must(p,'Votação não encontrada.');must(gm||p.by===user,'Só quem abriu ou o mestre pode encerrar.')
 p.open=false
 const counts=p.options.map((_,i)=>Object.values(p.votes).filter(v=>v===i).length),top=Math.max(...counts)
 const winners=p.options.filter((_,i)=>counts[i]===top&&top>0)
 s.log.push(['Votação',p.question+' → '+(winners.length?winners.join(' e ')+(winners.length>1?' (empate)':'')+' · '+top+' voto(s)':'sem votos')])
 break}
 case 'lendasRoles':{
 must(gm)
 const roles={}
 for(const [k,v] of Object.entries(a.roles||{}).slice(0,12)){const key=trim(k,30),val=trim(v,40);if(key&&val)roles[key]=val}
 l.roles=roles;break}
 case 'lendasThread':{
 const KINDS=['Pendência','Promessa','Profecia','Desaparecido','Juramento','Contrato','Dívida','Rivalidade','Segredo']
 must(KINDS.includes(a.kind),'Tipo inválido.')
 const existing=a.thread?l.threads.find(t=>t.id===a.thread):null
 if(existing)must(gm||existing.by===user,'Só quem anotou ou o mestre pode mudar.')
 must(!a.secret||gm,'Só o mestre registra pendências secretas.')
 const due=/^\d{4}-\d{2}-\d{2}$/.test(a.due||'')?a.due:''
 const entry={kind:a.kind,title:text(a.title,100),text:text(a.text,600),who:trim(a.who,60),due,secret:!!a.secret&&gm,status:a.status==='resolvido'?'resolvido':'aberto',touched:Date.now()}
 must(entry.title,'Dê um título.')
 if(existing)Object.assign(existing,entry)
 else{must(l.threads.length<150,'Limite de 150 anotações.');l.threads.push({id:crypto.randomUUID(),by:user,at:Date.now(),...entry})}
 break}
 case 'lendasThreadDelete':{
 const t=l.threads.find(x=>x.id===a.thread)
 must(t&&(gm||t.by===user),'Não encontrado.')
 l.threads=l.threads.filter(x=>x!==t);break}
 case 'lendasBond':{
 must(gm)
 if(a.remove){l.bonds=l.bonds.filter(b=>b.id!==a.bond);break}
 const from=trim(a.from,40),to=trim(a.to,40)
 must(from&&to&&from!==to,'Escolha dois nomes diferentes.')
 const entry={from,to,affinity:int(a.affinity,-3,3),trust:int(a.trust,-3,3),note:text(a.note,200),secret:!!a.secret}
 const old=l.bonds.find(b=>b.from===from&&b.to===to)
 if(old)Object.assign(old,entry);else{must(l.bonds.length<120,'Limite de 120 laços.');l.bonds.push({id:crypto.randomUUID(),...entry})}
 break}
 case 'lendasFame':{
 must(gm)
 const name=trim(a.name,40);must(name,'Escolha um nome.')
 l.fame[name]={fame:int(a.fame,0,20),infamy:int(a.infamy,0,20)}
 if(Object.keys(l.fame).length>60)delete l.fame[Object.keys(l.fame)[0]]
 break}
 case 'lendasResult':{
 must(gm)
 if(a.remove){l.results=l.results.filter(r=>r.id!==a.result);break}
 must(['Vitória','Derrota','Fuga','Acordo'].includes(a.outcome),'Resultado inválido.')
 const title=trim(a.title,80);must(title,'Dê um nome ao encontro.')
 l.results.push({id:crypto.randomUUID(),title,outcome:a.outcome,note:text(a.note,200),at:Date.now()})
 if(l.results.length>200)l.results.shift()
 s.log.push(['Mestre',a.outcome+' · '+title])
 break}
 case 'lendasShape':{
 // Forma alternativa (forma selvagem, metamorfose). A peça guarda os valores originais para voltar depois.
 must(c,'Escolha uma ficha da mesa.')
 must(!c.fields?.shape,'Volte à forma normal antes de assumir outra.')
 must(['2014','2024','3.5'].includes(a.mode),'Regra de forma inválida.')
 const f=c.fields??={}
 const form={name:trim(a.name,40),sourceId:trim(a.sourceId,60),mode:a.mode,hp:int(a.hp,1,999),ac:int(a.ac,0,60),init:int(a.init,-10,20),
 str:int(a.str,1,30),dex:int(a.dex,1,30),con:int(a.con,1,30),speed:trim(a.speed,60)}
 must(form.name,'Dê um nome à forma.')
 const base={hp:c.hp,ac:c.ac,init:c.init,bio4:f.bio4??'',bio6:f.bio6??''}
 let delta=0
 if(a.mode==='2014'){c.hp=form.hp;f.bio4=String(form.hp)}
 else if(a.mode==='2024'){
 const temp=int(a.temp??0,0,99)
 base.temp=temp
 if(temp>(Number(f.bio5)||0))f.bio5=String(temp)
 }else{
 const level=Math.max(1,Number(f.level)||1)
 delta=(Math.floor((form.con-10)/2)-Math.floor(((Number(f.a2)||10)-10)/2))*level
 c.hp=Math.max(0,c.hp+delta);f.bio4=String(Math.max(1,(Number(f.bio4)||c.hp)+delta))
 }
 base.delta=delta
 c.ac=form.ac;c.init=form.init;f.bio6=form.speed||f.bio6
 f.shape=JSON.stringify({form,base,at:Date.now()})
 s.log.push([c.name,'Assume a forma de '+form.name+' · '+c.hp+' PV · CA '+c.ac])
 break}
 case 'lendasShapeEnd':{
 must(c?.fields?.shape,'Esta ficha não está em outra forma.')
 const note=endShape(c)
 s.log.push([c.name,note])
 break}
 default:return require('./lendas3.cjs').act(s,a,c,gm,user,l)
 }
 return true
}

// Volta à forma normal e devolve uma frase para o diário.
function endShape(t){
 const f=t.fields,{form,base}=JSON.parse(f.shape)
 delete f.shape
 t.ac=base.ac;t.init=base.init;f.bio6=base.bio6
 if(form.mode==='2014'){t.hp=base.hp;f.bio4=base.bio4}
 else if(form.mode==='3.5'){t.hp=Math.max(0,t.hp-base.delta);f.bio4=String(Math.max(1,(Number(f.bio4)||1)-base.delta))}
 return 'Volta à forma normal · '+t.hp+' PV · CA '+t.ac
}
// Chamado antes de aplicar dano. Na regra de 2014, quem cai a 0 PV na forma volta ao normal
// e o dano que sobrou passa para os PV originais. Devolve o dano restante ou null.
function shapeDamage(t,left){
 if(!t.fields?.shape||left<=0)return null
 const {form}=JSON.parse(t.fields.shape)
 if(form.mode!=='2014'||left<t.hp)return null
 const overflow=left-t.hp
 const note=endShape(t)
 t.fields.shapeNote=form.name+' cai. '+note+(overflow?' · '+overflow+' de dano excedente':'')
 return overflow
}
// Leva as notas de forma para o diário depois da ação.
function notes(s){
 require('./grimorio.cjs').after(s);require('./lendarios.cjs').phases(s);require('./campanha.cjs').tick(s);require('./vida.cjs').tick(s)
 for(const t of s.party||[])if(t.fields?.shapeNote){s.log.push([t.name,t.fields.shapeNote]);delete t.fields.shapeNote}
}

// Estatísticas de todos os dados, por personagem ou jogador, a partir do diário.
// Rolagens com público restrito ficam de fora para não revelar segredos.
function tally(s){
 const l=data(s)
 let newest=l.seen
 for(const row of s.log||[]){
 const meta=row[5]
 if(!meta?.terms||!meta.rolledAt||meta.rolledAt<=l.seen||meta.audience)continue
 newest=Math.max(newest,meta.rolledAt)
 const who=trim(row[0],40)||'?'
 const mine=l.stats[who]??={}
 for(const term of meta.terms){
 if(!term.faces||!term.sides)continue
 const d=mine['d'+term.sides]??={rolls:0,sum:0,max:0,min:0}
 for(const f of term.faces){
 d.rolls++;d.sum+=f.n
 if(f.n===term.sides)d.max++
 if(f.n===1)d.min++
 }
 }
 }
 l.seen=newest
 if(Object.keys(l.stats).length>80)l.stats=Object.fromEntries(Object.entries(l.stats).slice(-80))
}

// Liga o cronômetro compartilhado quando o turno muda.
function afterTurn(file,s,before){
 const l=data(s)
 require('./lendarios.cjs').afterTurn(s,before)
 if(!l.turnTimer||!s.turn||s.turn===before)return
 require('./session-tools.cjs').apply(file,s,{action:'sessionTimer',seconds:l.turnTimer},s.gm,true)
}

function view(s,gm,user){
 const l=data(s)
 const zero=Object.values(l.zero)
 const shuffle=list=>[...new Set(list)].sort()
 const fb=Object.values(l.feedback.votes)
 return {mailbox:require('./campanha.cjs').recipients(s,user),lendas:{
 weather:l.weather,
 turnTimer:l.turnTimer,
 xcard:l.xcard&&Date.now()-l.xcard<15*60000?l.xcard:0,
 warnings:l.warnings,
 zero:{mine:l.zero[anon(l,user)]||null,count:zero.length,
 summary:gm?{lines:shuffle(zero.flatMap(z=>z.lines)),veils:shuffle(zero.flatMap(z=>z.veils)),
 tone:Object.fromEntries(['combate','exploracao','interpretacao','misterio','humor'].map(k=>[k,zero.length?Math.round(zero.reduce((n,z)=>n+(z.tone[k]||3),0)/zero.length*10)/10:0])),
 notes:shuffle(zero.map(z=>z.note).filter(Boolean))}:undefined},
 feedback:{round:l.feedback.round,voted:!!l.feedback.votes[anon(l,user)],count:fb.length,
 summary:gm?{average:fb.length?Math.round(fb.reduce((n,v)=>n+v.score,0)/fb.length*10)/10:0,
 spread:[1,2,3,4,5].map(n=>fb.filter(v=>v.score===n).length),comments:shuffle(fb.map(v=>v.text).filter(Boolean))}:undefined},
 moments:l.moments.filter(m=>m.approved||gm||m.by===user).map(({by,...m})=>({...m,mine:by===user})),
 memorial:l.memorial,
 stats:l.stats,
 undo:gm?l.snaps.map(x=>({id:x.id,label:x.label,at:x.at,round:x.round})).reverse():undefined,
 redo:gm?(l.redo||[]).map(x=>({label:x.label})).reverse():undefined,
 points:gm?l.points.map(x=>({id:x.id,label:x.label,at:x.at,round:x.round})):undefined,
 polls:l.polls.map(p=>{
 const counts=p.options.map((_,i)=>Object.values(p.votes).filter(v=>v===i).length)
 const mine=p.votes[p.secret?anon(l,user):user]
 return {id:p.id,question:p.question,options:p.options,secret:p.secret,open:p.open,at:p.at,mineOwner:p.by===user,counts,mine:mine??null,
 voters:p.secret?undefined:Object.entries(p.votes).map(([u,v])=>[u,v])}
 }),
 roles:l.roles,
 threads:l.threads.filter(t=>gm||!t.secret).map(({by,...t})=>({...t,mine:by===user})),
 bonds:l.bonds.filter(b=>gm||!b.secret),
 fame:l.fame,
 results:l.results,
 tactics:require('./tactics.cjs').settings(s),
 ...require('./lendas3.cjs').view(l,gm,user),
 ...require('./grimorio.cjs').view(l,gm,user),
 ...require('./lendarios.cjs').view(l,gm),
 ...require('./campanha.cjs').view(s,l,gm,user),
 ...require('./oficina.cjs').view(s,l,gm,user),
 ...require('./vida.cjs').view(s,l,gm,user)
 }}
}

const ANONYMOUS=['lendasXCard','lendasZero','lendasFeedback','lendasVote']
module.exports={snapshot,act,tally,afterTurn,view,data,WEATHER,TIME,ANONYMOUS,shapeDamage,endShape,notes}
