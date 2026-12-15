'use strict'
const {randomUUID}=require('node:crypto')
function check(ok,message){if(!ok)throw Error(message)}
function integer(n,max){
 check(Number.isSafeInteger(n)&&n>=0&&n<=max,'Informe valores inteiros dentro dos limites.')
 return n
}
module.exports=function encounter(s,a,gm,log){
 check(gm,'Somente o mestre pode administrar encontros.')
 const old=s.encounter
 check((old?.version||'')===a.version,'O encontro mudou. Reabra o painel.')
 check(!s.pending,'Resolva a reação antes de alterar o encontro.')
 const member=(id,npc)=>s.party.find(t=>t.id===id&&!!t.npc===npc)
 if(a.action==='planEncounter'){
 const {heroes,enemies}=a
 check(Array.isArray(heroes)&&Array.isArray(enemies)&&heroes.length&&enemies.length&&heroes.length+enemies.length<=60,'Selecione personagens e criaturas.')
 check(heroes.every(id=>member(id,false))&&enemies.every(e=>member(e?.id,true)),'Participante indisponível.')
 check(new Set([...heroes,...enemies.map(e=>e.id)]).size===heroes.length+enemies.length,'Participante repetido.')
 const title=String(a.title||'').trim().slice(0,60)
 check(title,'Dê um nome ao encontro.')
 check(!old?.paid||a.newPlan===true,'Este encontro já foi premiado.')
 s.encounter={title,version:randomUUID(),heroes,enemies:enemies.map(e=>({
 id:e.id,xp:integer(e.xp,1000000),threshold:integer(e.threshold,999),
 phase:String(e.phase||'').trim().slice(0,200),variant:['Comum','Elite','Chefe'].includes(e.variant)?e.variant:'Comum'
 }))}
 return
 }
 check(a.action==='awardEncounter'&&old&&!old.paid,'Encontro indisponível ou já premiado.')
 const heroes=old.heroes.map(id=>member(id,false))
 check(heroes.every(Boolean)&&old.enemies.every(e=>member(e.id,true)),'Revise o grupo antes de distribuir XP.')
 const total=old.enemies.reduce((n,e)=>n+e.xp,0),share=Math.floor(total/heroes.length)
 check(share>0,'XP insuficiente para distribuir.')
 const values=heroes.map(t=>{
 const raw=String(t.fields?.bio3||'0').trim()
 check(/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:\s*XP)?$/i.test(raw),'Revise o XP de '+t.name)
 return integer(Number(raw.replace(/\D/g,''))+share,Number.MAX_SAFE_INTEGER)
 })
 heroes.forEach((t,i)=>{t.fields??={};t.fields.bio3=String(values[i])})
 old.paid={share,remainder:total%heroes.length}
 old.version=randomUUID()
 log('Encontro concluído · '+share+' XP por participante · '+old.paid.remainder+' XP não distribuídos.')
}
