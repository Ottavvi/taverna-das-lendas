'use strict'
const crypto=require('node:crypto'),rules=require('./rules'),opts=require('./options')
function check(v,msg){if(!v)throw Error(msg)}
function held(t){return (t.conditions||[]).some(x=>['incapacitated','stunned','paralyzed','unconscious'].includes(x.effect))||!t.hp}
function ready(t){return !held(t)&&!t.reacted}
function initiative(t){return t.initiative??t.init}
function endSave(s,t,x,draw){
 const ed=s.edition,old=ed==='3.5',i=Number(x.save),f=t.fields||{}
 if(x.save==null||x.save===''||!Number.isInteger(i)||i<0||i>(old?2:5))return false
 const data=stats(t,ed)
 const labels=old?['Fortitude','Reflexos','Vontade']:['FOR','DES','CON','INT','SAB','CAR']
 const prof=data?.prof||2+Math.floor((Number(f.level||1)-1)/4)
 const proficient=!old&&(Number(f['res'+i])>0||data&&[...rules.modern[data.first].slice(1,3),data.benefits.save,data.benefits.stoneSave].includes(i))
 let bonus=old?(data?.saves[i]??(parseInt(f['legacy'+(2+i)])||0)):rules.mod(data?.stats[i]??Number(f['a'+i]||10))+(proficient?prof:0)
 const has=k=>t.conditions.some(y=>y.effect===k)
 if(old)bonus-=(has('shaken')?2:0)+(has('sickened')?2:0)
 const automatic=!old&&i<2&&['paralyzed','unconscious','stunned'].some(has)
 const mode=!old&&i===1&&has('restrained')?'dis':'normal'
 const roll=require('./rolling'),result=roll.roll(roll.d20(mode,bonus),draw||require('./roll-server.cjs').draw)
 const face=result.terms[0].faces.find(v=>v.used).n
 const ok=!automatic&&(old&&face===20||(!old||face!==1)&&result.total>=x.dc)
 if(s.log)require('./roll-server.cjs').enqueue(s,t.name,labels[i]+' · '+x.label,result,{dc:x.dc,outcome:automatic?'Falha automática':ok?'Condição encerrada':'Falha',breakdown:'Salvaguarda '+labels[i]+' '+rules.sign(bonus),audience:[s.gm,t.owner].filter(Boolean)})
 return ok
}
function tick(s,phase,actor,draw){
 for(const t of s.party){
 t.conditions=(t.conditions||[]).filter(x=>{
 if((x.phase||'round')!==phase||phase!=='round'&&actor!==t.id)return true
 if(--x.rounds>0)return !endSave(s,t,x,draw)
 return false
 })
 if(phase==='start'&&actor===t.id){
 delete t.reacted;delete t.guard
 }
 if(phase==='round'){
 t.opportunities=0
 for(const k of ['die','courage']){
 const effect=t.aid?.[k]
 if(effect?.rounds&&--effect.rounds<=0)delete t.aid[k]
 }
 }
 }
}
function reset(s){
 for(const t of s.party){delete t.reacted;delete t.guard;delete t.opportunities;delete t.once}
 delete s.pending;s.turnKey=crypto.randomUUID()
}
function next(s){
 check(!s.pending,'Resolva o dano pendente antes de avançar.')
 const order=[...s.party].sort((a,b)=>initiative(b)-initiative(a))
 tick(s,'end',s.turn)
 const i=(order.findIndex(t=>t.id===s.turn)+1)%order.length
 if(i===0){s.round=(s.round||0)+1;tick(s,'round')}
 s.turn=order[i].id;s.turnKey=crypto.randomUUID();tick(s,'start',s.turn)
}
function stats(t,ed){
 if(!t?.fields||t.fields.auto!=='on'||t.fields.edition!==ed)return
 try{return rules.calc(t.fields,t.role)}catch{return null}
}
function limit(t,ed){
 const r=stats(t,ed)
 return ed==='3.5'&&r?.activeFeats.includes('Reflexos de Combate')?1+Math.max(0,rules.mod(r.stats[1])):1
}
function opportunity(s,c){
 check(s.round&&s.turn!==c.id&&!held(c),'A oportunidade exige combate, outro turno e personagem apto.')
 if(s.edition==='3.5'){
 check((c.opportunities||0)<limit(c,s.edition),'Sem oportunidades nesta rodada.')
 c.opportunities=(c.opportunities||0)+1
 }else{
 check(ready(c),'Reação já usada.')
 c.reacted=true
 }
}
function modifiers(c,target,mode,ed,near){
 const has=(t,...keys)=>(t.conditions||[]).some(x=>keys.includes(x.effect))
 if(ed==='3.5'){
 const hit=(has(c,'shaken')?-2:0)+(has(c,'sickened')?-2:0)+(has(c,'prone')?-4:0)
 return {mode:'normal',hit,ac:(has(target,'prone')?(near?-4:4):0)+(has(target,'stunned')?-2:0),damage:has(c,'sickened')?-2:0}
 }
 const adv=mode==='adv'||has(target,'blinded','stunned','paralyzed','unconscious','restrained')||near&&has(target,'prone')
 const dis=mode==='dis'||has(c,'blinded','poisoned','prone','restrained')||!near&&has(target,'prone')
 return {mode:adv===dis?'normal':adv?'adv':'dis',hit:0,damage:0,ac:has(target,'shield')?5:0,crit:near&&has(target,'paralyzed','unconscious')}
}
function defenses(s,t,p){
 if(!ready(t)||!s.round||!['2024','5e'].includes(s.edition))return []
 // Conjuração pausada à espera da Contramágica (grimorio.cjs).
 if(p.kind==='counter')return require('./grimorio.cjs').reactionSlot(t,s.edition,'counterspell',3)?['Contramágica']:[]
 const r=stats(t,s.edition)
 if(!r)return []
 const level=job=>r.classes.find(x=>x.job===job)?.n||0
 const choices=[]
 if(level('Ladino')>=5)choices.push('Esquiva sobrenatural')
 // Escudo arcano: +5 na CA contra o ataque que acertou, se isso bastar para errar.
 if(!p.critical&&p.attack!=null&&p.attack<p.ac+5&&require('./grimorio.cjs').reactionSlot(t,s.edition,'shield'))choices.push('Escudo arcano')
 if(!p.critical&&p.melee&&r.activeFeats.includes('Duelista Defensivo')&&p.attack<p.ac+r.prof)choices.push('Duelista Defensivo')
 if(p.melee&&r.benefits.groups.some(g=>g.key==='moves'&&g.selected.includes('Aparar'))){
 const item=r.benefits.resources.find(x=>x.key==='superiority')
 if(item&&Number(opts.json(t.fields.poolSpent).superiority||0)<item.max)choices.push('Aparar')
 }
 // Repreensão Infernal: quem sofre dano e continua de pé responde contra o atacante a até 18 m, se o vê.
 const attacker=p.attacker&&s.party.find(x=>x.id===p.attacker)
 if(attacker&&attacker!==t&&p.damage>0&&Number(t.hp)>p.damage){
 const geo=require('./geometry.js')
 if(geo.dist(t,attacker,s.ext||{})<=12&&!geo.obstructed(t,attacker,s.ext||{},false)&&require('./grimorio.cjs').reactionSlot(t,s.edition,'hellish-rebuke'))choices.push('Repreensão Infernal')
 }
 return choices
}
function defer(s,t,p){
 if(!defenses(s,t,p).length)return false
 check(!s.pending,'Resolva a reação pendente.')
 s.pending={...p,id:crypto.randomUUID(),target:t.id}
 return true
}
function view(s,gm,user){
 const p=s.pending,t=s.party.find(x=>x.id===p?.target)
 if(!t||!gm&&t.owner!==user)return
 if(p.kind==='counter')return {id:p.id,target:t.id,kind:'counter',spell:p.spellName,slot:p.slot,caster:s.party.find(x=>x.id===p.caster)?.name,choices:defenses(s,t,p)}
 return {id:p.id,target:t.id,damage:p.damage,choices:defenses(s,t,p)}
}
function resolve(s,t,a,adjust,draw=side=>crypto.randomInt(1,side+1)){
 const p=s.pending
 check(p&&p.id===a.event&&p.target===t.id,'Esta reação já foi resolvida ou é de outro personagem.')
 const key=a.choice
 check(key==='Passar'||defenses(s,t,p).includes(key),'Reação indisponível.')
 let damage=p.damage,note=''
 if(key!=='Passar'){
 const r=stats(t,s.edition)
 if(key==='Esquiva sobrenatural')damage=Math.floor(damage/2)
 if(key==='Duelista Defensivo'){damage=0;if(s.edition==='2024')t.guard=r.prof}
 if(key==='Escudo arcano'){
 note=' · '+require('./grimorio.cjs').spendReaction(t,s.edition,'shield')+' · CA +5 até o próximo turno';damage=0
 t.conditions=[...(t.conditions||[]).filter(x=>x.effect!=='shield'),{label:'Escudo arcano · CA +5',rounds:1,effect:'shield',phase:'start'}].slice(-10)
 }
 if(key==='Aparar'){
 const spent=opts.json(t.fields.poolSpent),item=r.benefits.resources.find(x=>x.key==='superiority')
 const sides=Number(item.name.split('· d')[1]),face=draw(sides),mod=rules.mod(r.stats[1])
 spent.superiority=Number(spent.superiority||0)+1;t.fields.poolSpent=JSON.stringify(spent)
 damage=Math.floor(Math.max(0,p.raw-Math.max(0,face+mod))*p.factor)
 note=' · d'+sides+' ('+face+') + DES ('+mod+')'
 }
 t.reacted=true
 }
 if(damage)adjust(t,-damage)
 // O dano entra primeiro; a resposta em fogo vem depois.
 if(key==='Repreensão Infernal')note=require('./grimorio.cjs').rebuke(s,t,s.party.find(x=>x.id===p.attacker))
 const entry=s.log.find(x=>x[4]===p.logId)
 if(entry?.[5])Object.assign(entry[5],{done:true,applied:damage,waiting:false,reactionLabel:key==='Passar'?'':key+note+(key==='Esquiva sobrenatural'?' (÷ 2, arredondado para baixo)':''),breakdown:(entry[5].breakdown||'').replace('Aguardando reação',key)})
 const dc=s.edition==='2024'?Math.min(30,Math.max(10,Math.floor(damage/2))):Math.max(10,Math.floor(damage/2))
 s.log.push([t.name,key+note+' · '+damage+' de dano'+(damage&&t.fields?.spells3?' · concentração CD '+dc:'')])
 delete s.pending
}
function track(s,c,t,a,hit){
 if(!s.round||s.edition==='3.5')return
 const effects=a.effects||[]
 const once=['Ataque furtivo','Matador de Colossos','Frenesi','Dano divino','Assassinar · primeira rodada']
 if(s.edition==='2024')once.push('Investida')
 const marks=c.once?.turn===s.turnKey?c.once:{turn:s.turnKey,items:[]}
 for(const effect of effects){
 if(effect.startsWith('Afinidade · '))check(effect==='Afinidade · '+a.damageType,'A afinidade precisa coincidir com o dano escolhido.')
 if(effect==='Assassinar · primeira rodada')check(s.round===1&&effects.includes('Ataque furtivo'),'Assassinar exige ataque furtivo na primeira rodada.')
 if(effect==='Matador de Colossos'&&Number(t.fields?.bio4)>0)check(t.hp<Number(t.fields.bio4),'O alvo precisa estar ferido.')
 if(['Frenesi','Dano divino'].includes(effect))check(c.id===s.turn&&effects.includes('Fúria'),'Marque Fúria e use no próprio turno.')
 if(!once.includes(effect)&&effect!=='Dano feérico')continue
 const key=effect==='Dano feérico'?effect+t.id:effect
 check(!marks.items.includes(key),effect+' já usado neste turno.')
 if(hit)marks.items.push(key)
 }
 if(hit)c.once=marks
}
module.exports={endSave,track,tick,reset,next,opportunity,modifiers,defenses,defer,resolve,view,held,limit,ready}
