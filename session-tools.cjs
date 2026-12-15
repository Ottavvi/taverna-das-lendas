'use strict'
const {randomUUID}=require('node:crypto')
const live=new Map()
function check(ok,msg){if(!ok)throw Error(msg)}
function apply(file,s,a,user,gm){
 const room=live.get(file)||{}
 const poll=room.poll
 if(a.action==='sessionAttendance'){
 check(s.scheduledFor&&a.date===s.scheduledFor,'A data da sessão mudou.')
 const member=gm&&a.member?a.member:user
 check((member===s.gm||s.members.includes(member))&&!s.blocked?.includes(member),'Participante indisponível.')
 check(['Confirmado','Não vou'].includes(a.status)||gm&&['Presente','Faltou'].includes(a.status),'Resposta inválida.')
 const attendance=s.attendance??=[]
 const existing=attendance.find(r=>r.date===a.date&&r.member===member)
 check(gm||!['Presente','Faltou'].includes(existing?.status),'Presença já registrada pelo mestre.')
 if(existing)existing.status=a.status
 else attendance.push({date:a.date,member,status:a.status})
 s.attendance=attendance.slice(-500)
 }else if(a.action==='sessionDates'){
 check(gm,'Ação do mestre.')
 const dates=a.dates
 check(Array.isArray(dates)&&dates.length>=2&&dates.length<=8&&new Set(dates).size===dates.length&&dates.every(x=>Number.isSafeInteger(x)&&x>Date.now()&&x<8640000000000000),'Escolha de 2 a 8 horários futuros diferentes.')
 check(!s.scheduling,'Encerre a consulta anterior.')
 s.scheduling={id:randomUUID(),dates:dates.slice().sort((a,b)=>a-b),responses:[]}
 }else if(a.action==='sessionSlots'||a.action==='sessionDateClose'){
 const schedule=s.scheduling
 check(schedule&&a.schedule===schedule.id,'Consulta encerrada ou alterada.')
 if(a.action==='sessionSlots'){
 check(Array.isArray(a.slots)&&a.slots.length<=8&&a.slots.every(t=>schedule.dates.includes(t)),'Horário inválido.')
 schedule.responses=schedule.responses.filter(r=>r.user!==user)
 schedule.responses.push({user,slots:[...new Set(a.slots)]})
 }else{
 check(gm,'Ação do mestre.')
 if(a.date){
 check(schedule.dates.includes(a.date)&&a.date>Date.now(),'Horário indisponível.')
 s.scheduledFor=a.date
 s.log.push(['Agenda','Sessão marcada para '+new Date(a.date).toLocaleString('pt-BR',{timeZone:'America/Fortaleza'})+' (Fortaleza)'])
 }
 delete s.scheduling
 }
 }else if(a.action==='sessionPause')room.pause=true
 else if(a.action==='sessionVote'){
 check(poll&&poll.id===a.pollId,'Esta votação terminou.')
 check(Number.isInteger(a.index)&&a.index>=0&&a.index<poll.choices.length,'Escolha inválida.')
 poll.votes.set(user,a.index)
 }else{
 check(gm,'Ação do mestre.')
 if(a.action==='sessionResume')room.pause=false
 else if(a.action==='sessionTimer'){
 check(Number.isInteger(a.seconds)&&a.seconds>=0&&a.seconds<=3600,'Use até 3600 segundos.')
 room.until=a.seconds?Date.now()+a.seconds*1000:0
 }else if(a.action==='sessionPoll'){
 check(!poll,'Encerre a votação atual.')
 const choices=String(a.choices||'').split(/\r?\n/).map(v=>v.trim()).filter(Boolean)
 const title=String(a.title||'').trim()
 check(title&&title.length<=120&&choices.length>=2&&choices.length<=8&&new Set(choices).size===choices.length&&choices.every(v=>v.length<=60),'Use pergunta de até 120 caracteres e 2 a 8 opções distintas de até 60 caracteres.')
 room.poll={id:randomUUID(),title,choices,secret:!!a.secret,votes:new Map()}
 }else if(a.action==='sessionClose'){
 check(poll&&poll.id===a.pollId,'Votação desatualizada.')
 const totals=poll.choices.map((choice,i)=>{
 const names=[...poll.votes].filter(([u,j])=>i===j&&(u===s.gm||s.members.includes(u)&&!s.blocked?.includes(u))).map(([u])=>u)
 return choice+' · '+names.length+(!poll.secret&&names.length?' ('+names.join(', ')+')':'')
 })
 const entries=s.journal??=[]
 entries.push({id:randomUUID(),type:'Decisão',title:poll.title,text:totals.join(' / '),time:Date.now(),author:user,revision:1,private:false,parent:'',recipient:''})
 s.log.push(['Conselho',poll.title+' — '+totals.join(' / ')])
 delete room.poll
 }else throw Error('Comando de sessão inválido.')
 }
 if(room.pause||room.poll||room.until>Date.now())live.set(file,room)
 else live.delete(file)
}
function scheduleView(s,user,gm){
 const plan=s.scheduling
 const members=gm?[...new Set([s.gm,...s.members])].filter(u=>!s.blocked?.includes(u)):[user]
 const attendance=s.scheduledFor?members.map(member=>({member,status:s.attendance?.find(r=>r.date===s.scheduledFor&&r.member===member)?.status||'Sem resposta'})):[]
 if(!plan)return {scheduledFor:s.scheduledFor,attendance}
 const votes=plan.responses.filter(r=>r.user===s.gm||s.members.includes(r.user)&&!s.blocked?.includes(r.user))
 return {attendance,scheduledFor:s.scheduledFor,schedule:{id:plan.id,count:votes.length,mine:votes.find(r=>r.user===user)?.slots||[],dates:plan.dates.map(date=>({date,total:votes.filter(r=>r.slots.includes(date)).length}))}}
}
function view(file,user,s,gm){
 const room=live.get(file)
 if(!room)return {...scheduleView(s,user,gm),pause:false}
 const p=room.poll
 return {...scheduleView(s,user,gm),pause:!!room.pause,until:room.until||0,poll:p&&{id:p.id,title:p.title,choices:p.choices,secret:p.secret,count:p.votes.size,mine:p.votes.get(user)}}
}
const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
function knows(t,language){
 return String(t.fields?.combat3||'').split(/[,.;\n]|\s+e\s+/i).map(v=>normalize(v.replace(/^\s*idiomas?\s*:/i,''))).includes(normalize(language))
}
function speak(s,a,c,user,gm,hidden){
 const text=String(a.msg||'').trim().slice(0,800)
 check(c&&text&&(gm||c.owner===user),'Selecione seu personagem e escreva uma mensagem.')
 const audience=new Set([user,s.gm])
 let label
 if(a.action==='mindMessage'){
 const target=s.party.find(t=>t.id===a.target)
 check(target&&(gm||!hidden(target)),'Destinatário indisponível.')
 if(target.owner)audience.add(target.owner)
 label='Telepatia → '+target.name
 }else{
 const language=String(a.language||'').trim()
 check(language&&language.length<=40&&(gm||knows(c,language)),'Registre esse idioma na ficha antes de falar.')
 for(const t of s.party)if(t.owner&&knows(t,language))audience.add(t.owner)
 label=language
 }
 s.log.push([c.name,'['+label+'] '+text,null,null,null,{speech:true,audience:[...audience],masked:a.action==='languageMessage'?'['+label+'] · Fala incompreensível':null}])
}
function history(log,user){
 return log.flatMap(row=>{
 const meta=row[5],allowed=!meta?.audience||meta.audience.includes(user)
 if(meta?.speech)return allowed?[[row[0],row[1]]]:meta.masked?[[row[0],meta.masked]]:[]
 return allowed?[row]:[]
 })
}
module.exports={apply,view,speak,history,knows}
