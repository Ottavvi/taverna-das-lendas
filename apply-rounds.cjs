const fs=require('fs')
function patch(f,changes){
 let s=fs.readFileSync(f,'utf8').replaceAll('\r','')
 for(const [a,b] of changes){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(f,s)
}
patch('server.cjs',[
['const mappings={',"const mappings={'/rounds-ui.js':'rounds-ui.js',"],
["const name=c?.name",`if(s.pending&&(['begin','next','finish','edition','scene','attack','dungeon','remove','status','resolveAid','recover','map','fog','visibility','access','link','move'].includes(a.action)||c?.id===s.pending.target&&['save','health'].includes(a.action)))throw Error('Resolva o dano pendente em Reações antes de continuar.')
 const name=c?.name`],
["send({...adv.visible(s,gm,user,hidden),offers", "send({...adv.visible(s,gm,user,hidden),turnKey:s.turnKey,pending:require('./rounds.cjs').view(s,gm,user),offers"]
])
patch('index.html',[['<script src="/aid-ui.js"></script>','<script src="/aid-ui.js"></script><script src="/rounds-ui.js"></script>'],['window.refreshAid?.();','window.refreshAid?.();window.roundBadge?.();']])
patch('aid.js',[["{value:item.value,since:now,until:", "{value:item.value,rounds:item.kind==='die'?(s.edition==='2024'?600:100):0,since:now,until:"]])
const src=fs.readFileSync('adventure.cjs','utf8').replaceAll('\r','')
patch('adventure.cjs',[
["const {randomInt", "const turns=require('./rounds.cjs')\nconst {randomInt"],
["switch(a.action){",`if(a.turnKey!==undefined)must(a.turnKey===s.turnKey,'O turno mudou. Abra o combate novamente.')
 switch(a.action){
 case 'resolveReaction':owner();turns.resolve(s,c,a,adjust);break
 case 'spendReaction':owner();must(s.round&&s.edition!=='3.5'&&turns.ready(c),'Reação indisponível.');c.reacted=true;break
 case 'endSong':owner();must(c.aid?.courage&&!c.aid.courage.rounds);c.aid.courage.rounds=5;break`],
["s.round=1;log", "turns.reset(s);s.round=1;log"],
["delete s.turn;s.round=0;","turns.reset(s);delete s.turn;s.round=0;"],
[src.slice(src.indexOf(' const order=',src.indexOf("case 'next':")),src.indexOf(" case 'status':")), " turns.next(s);break}\n"],
["{label:trim(a.label,36),rounds:int(a.rounds,1,99)}", "{label:trim(a.label,36),rounds:int(a.rounds,1,99),effect:trim(a.effect,20),phase:['start','end'].includes(a.phase)?a.phase:'round'}"],
["const bonus=int(a.bonus,-99,99)+extraEffects.hit",`if(a.opportunity)turns.opportunity(s,c)
 must(!s.round||!turns.held(c),'Atacante incapacitado.')
 const near=a.melee===true
 const mods=turns.modifiers(c,target,a.mode,legacy?'3.5':s.edition,near)
 const defense=Number(target.ac)+mods.ac+(near?Number(target.guard||0):0)
 if(mods.hit||mods.ac||mods.damage||mods.mode!==a.mode&&!legacy)extraEffects.lines.push('Condições · ataque '+mods.hit+' · CA '+mods.ac+' · dano '+mods.damage)
 extraEffects.damage+=mods.damage
 const bonus=int(a.bonus,-99,99)+extraEffects.hit+mods.hit`],
["d20(legacy?'':a.mode,bonus)", "d20(mods.mode,bonus)"],
["r.total>=target.ac","r.total>=defense"],
["const info={dc:target.ac", "const info={dc:defense"],
["let crit=face>=critMin", "let crit=face>=critMin||!!(hit&&mods.crit)"],
["confirm.total>=target.ac","confirm.total>=defense"],
["if(info.done&&applied)adjust(target,-applied)",`if(info.done&&applied){
 if(!hidden(c)&&!hidden(target)&&turns.defer(s,target,{damage:applied,raw:damage.total,factor,melee:near,critical:crit,ac:defense,attack:r.total})){
 info.done=false;info.waiting=true;info.breakdown+=' · Aguardando reação'
 }else adjust(target,-applied)
 }`],
["if(!legacy&&applied&&target.fields?.spells3)", "if(!legacy&&applied&&!info.waiting&&target.fields?.spells3)"],
["if(!hidden(c)&&!hidden(target))enqueue(s,c.name,'Ataque · '+target.name,r,info)", "if(!hidden(c)&&!hidden(target)){enqueue(s,c.name,'Ataque · '+target.name,r,info);if(info.waiting)s.pending.logId=s.log.at(-1)[4]}"]
])
patch('rounds.cjs',[["ac:target.guard||0","ac:0"],["{done:true,applied:damage,waiting:false}","{done:true,applied:damage,waiting:false,breakdown:(entry[5].breakdown||'').replace('Aguardando reação',key)}"]])
patch('studio.js',[
["function showFight(){","function showFight(){\n const turnKey=state.turnKey"],
["action:'next'","action:'next',turnKey"],
["const classCrit=third?",`const melee=ui.input(attack,'Corpo a corpo a até 1,5 m','','checkbox')
 const opportunity=ui.input(attack,'Ataque de oportunidade · consumir recurso do turno','','checkbox')
 opportunity.parentElement.hidden=!state.round
 const classCrit=third?`],
["dispatch('attack',{damageType", "dispatch('attack',{turnKey,melee:melee.checked,opportunity:opportunity.checked,damageType"],
["button(panel,'Adicionar',()=>send({action:'status',target:target.value,label:label.value,rounds:rounds.value}))",`const phase=ui.select(panel,'Descontar duração',[['round','Virada da rodada'],['start','Início do turno do alvo'],['end','Fim do turno do alvo']])
 const effect=ui.select(panel,'Efeito em combate',[['','Apenas registro'],['prone','Caído'],['stunned','Atordoado'],['unconscious','Inconsciente'],['paralyzed','Paralisado'],['incapacitated','Incapacitado'],...(state.edition==='3.5'?[['shaken','Abalado'],['sickened','Enjoado']]:[['poisoned','Envenenado'],['blinded','Cego'],['restrained','Contido']])])
 button(panel,'Adicionar',()=>send({action:'status',turnKey,target:target.value,label:effect.value?effect.selectedOptions[0].text:label.value,rounds:rounds.value,phase:phase.value,effect:effect.value}))`]
])

