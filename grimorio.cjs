'use strict'
// Grimório no combate: conjurar uma magia do acervo com alcance, área, salvaguarda, ataque,
// dano, cura, condições e concentração calculados no servidor. Também resolve os efeitos
// com salvaguarda das ações lendárias e de covil (lendarios.cjs).
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const G=require('./grimorio.js'),geo=require('./geometry.js'),rules=require('./rules.js')
const {roll,d20}=require('./rolling.js'),{enqueue}=require('./roll-server.cjs'),turns=require('./rounds.cjs')
const trim=(v,n=80)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n)
function must(ok,msg='Ação reservada ao mestre'){if(!ok)throw Error(msg)}
function int(v,min,max){const n=Number(v);must(Number.isInteger(n)&&n>=min&&n<=max,'Valor fora dos limites');return n}
const die=n=>crypto.randomInt(1,n+1)
const root=fs.existsSync(path.join(__dirname,'acervo'))?__dirname:path.dirname(__dirname)

let cache=null
function book(){
 if(!cache){
 const spells=JSON.parse(fs.readFileSync(path.join(root,'acervo','Spells.json'),'utf8'))
 cache={spells,byIndex:new Map(spells.map(x=>[x.index,x])),catalog:G.catalog(spells),monsters:null}
 }
 return cache
}
function monster(index){
 const b=book()
 if(!b.monsters){
 try{b.monsters=new Map(JSON.parse(fs.readFileSync(path.join(root,'acervo','Monsters.json'),'utf8')).map(m=>[m.index,m]))}catch{b.monsters=new Map()}
 }
 return index?b.monsters.get(index):null
}
const adjust=(t,v)=>require('./adventure.cjs').adjust(t,v)
const auto=(t,ed)=>t.fields?.auto==='on'&&t.fields.edition===ed
const mod=n=>Math.floor((Number(n||10)-10)/2)
const ABBR=['STR','DEX','CON','INT','WIS','CHA']

// CD, ataque e atributo de conjuração da ficha automática (ou nada, se a ficha é manual).
function casterInfo(s,c,p){
 if(!auto(c,s.edition))return null
 const r=rules.calc(c.fields,c.role)
 const cl=r.casters.find(x=>p.classes.includes(x.job))||r.casters[0]
 if(!cl)return {r,none:true}
 const m=rules.mod(r.stats[cl.attr]),legacy=s.edition==='3.5'
 return {r,job:cl.job,mod:m,level:r.n,
 dc:legacy?10+p.level+m:8+r.prof+m,
 attack:legacy?r.bab+rules.mod(r.stats[p.attack==='melee'?0:1]):r.prof+m,
 parts:legacy?'10 + círculo '+p.level+' + '+['FOR','DES','CON','INT','SAB','CAR'][cl.attr]+' '+rules.sign(m):'8 + proficiência '+r.prof+' + '+['FOR','DES','CON','INT','SAB','CAR'][cl.attr]+' '+rules.sign(m)}
}
// Bônus de salvaguarda do alvo: ficha automática, criatura do bestiário ou atributos da ficha.
function saveBonus(t,ed,index){
 const v=rules.saveBonus(t,ed,index)
 if(v!=null)return v
 const f=t.fields||{}
 if(ed==='3.5')return parseInt(f['legacy'+(2+index)])||0
 const m=monster(f.sourceId)
 const prof=m?.proficiencies?.find(p=>p.proficiency?.index==='saving-throw-'+ABBR[index].toLowerCase())
 if(prof)return prof.value
 return f['a'+index]!=null&&f['a'+index]!==''?mod(f['a'+index]):0
}
function factorFor(s,t,type,override){
 if(override!=null&&override!==''&&override!=='auto'){const f=Number(override);must([0,.5,1,2].includes(f),'Fator inválido.');return f}
 if(!type||s.edition==='3.5')return 1
 try{
 if(auto(t,s.edition))return require('./specialties.js').defense(t.fields,rules.calc(t.fields,t.role),type,1)
 }catch{return 1}
 return G.monsterFactor(monster(t.fields?.sourceId),type)
}
const has=(t,...k)=>(t.conditions||[]).some(x=>k.includes(x.effect))

// Efeito com salvaguarda (ou dano/cura direta) em vários alvos. Usado por magias e lendários.
// e: {name, formula, fixed, heal, type, save:{index,success}, dc, condition, conc, caster}
function resolve(s,source,targets,e,o){
 const legacy=s.edition==='3.5',results=[]
 const r=e.formula&&!e.fixed?roll(e.formula,die):null
 const amount=r?r.total:e.fixed?Number(e.formula):0
 if(r&&o.show(source))enqueue(s,source.name,e.name+(e.heal?' · cura':' · dano'),r,{breakdown:e.formula+(e.type?' · '+e.type:'')})
 for(const t of targets){
 const factor=e.heal?1:factorFor(s,t,e.type,o.factors?.[t.id])
 let passed=false,check=null,bonus=0
 if(e.save){
 bonus=saveBonus(t,s.edition,e.save.index)
 const mode=legacy?'normal':['adv','dis'].includes(o.modes?.[t.id])?o.modes[t.id]:'normal'
 check=roll(d20(mode,bonus),die)
 const face=check.terms[0].faces.find(f=>f.used).n
 const automatic=!legacy&&e.save.index<2&&has(t,'paralyzed','unconscious','stunned')
 passed=!automatic&&(legacy&&(face===1||face===20)?face===20:check.total>=e.dc)
 if(o.show(t))enqueue(s,t.name,'Salvaguarda · '+e.name,check,{dc:e.dc,outcome:automatic?'Falha automática':passed?'Sucesso':'Falha',
 breakdown:(legacy?G.SAVES35[e.save.index]:G.ABILITY_PT[e.save.index])+' '+rules.sign(bonus)+' · CD '+e.dc+(o.dcParts?' ('+o.dcParts+')':'')})
 }
 const full=Math.floor(amount*factor)
 const half=e.save?.success==='half'?Math.floor(Math.floor(amount/2)*factor):0
 const value=e.heal?amount:passed?half:full
 const condition=e.condition&&(!e.save||!passed)?e.condition:null
 results.push({t,value,passed,saved:!!e.save,heal:!!e.heal,full,half,factor,condition})
 }
 return {results,amount}
}
// Aplica (ou deixa pendente) o resultado, com notas de concentração.
function conditionFor(e,dc){
 const c=e.condition
 if(!c)return null
 const out={id:crypto.randomUUID().slice(0,8),label:trim(c.label,36),rounds:Math.max(1,Math.min(99,c.rounds||10)),effect:c.effect||'',phase:c.repeat?'end':'round',from:{caster:e.caster,spell:e.name,conc:!!e.conc}}
 if(c.repeat&&c.save!=null)Object.assign(out,{save:c.save,dc})
 return out
}
function apply(s,res,e,dc,legend){
 const lines=[]
 for(const row of res){
 const {t}=row
 const before=t.hp,temp=Number(t.fields?.bio5||0)
 if(row.value)adjust(t,row.heal?row.value:-row.value)
 let cond=null
 if(row.condition){
 cond=conditionFor({...e,condition:row.condition},dc)
 t.conditions=[...(t.conditions||[]),cond].slice(-10)
 }
 const absorbed=temp-Number(t.fields?.bio5||0)
 const conc=!row.heal&&row.value&&s.edition!=='3.5'&&t.fields?.spells3?' · concentração CD '+Math.min(s.edition==='2024'?30:99,Math.max(10,Math.floor(row.value/2))):''
 // Para a Resistência lendária poder desfazer a falha.
 if(row.saved&&!row.passed&&legend?.[t.id])legend[t.id].last={turnKey:s.turnKey,spell:e.name,diff:Math.max(0,(t.hp<before?before-t.hp:0)-row.half),cond:cond?.id||null,at:Date.now()}
 lines.push([t.name,e.name+(row.saved?' · '+(row.passed?'sucesso':'falha'):'')+(row.value?' · '+(row.heal?'cura '+row.value:row.value+' de dano'+(e.type?' ('+e.type.toLowerCase()+')':''))+(row.factor!=null&&row.factor!==1&&!row.heal?' × '+row.factor:'')+' · '+before+' → '+t.hp+' PV':row.saved&&!row.condition?' · sem efeito':'')+(absorbed?' · '+absorbed+' PV temporários absorvidos':'')+(cond?' · '+cond.label:'')+conc])
 }
 return lines
}

function data(l){l.casts??=[];return l}
// Espaço de magia mais baixo disponível para uma reação (Escudo arcano, Repreensão Infernal, Contramágica),
// a partir do círculo mínimo da magia.
function reactionSlot(t,ed,index,min=1){
 if(!auto(t,ed)||ed==='3.5')return null
 if(!G.has(t.fields,book().catalog,index))return null
 try{
 const r=rules.calc(t.fields,t.role),spent=require('./options.js').json(t.fields.poolSpent)
 const pool=require('./progression.js').summary(t.fields,r).resources.filter(x=>x.spell&&G.poolLevel(x,r.pact)>=min&&Number(spent[x.key]||0)<x.max)
 .sort((x,y)=>G.poolLevel(x,r.pact)-G.poolLevel(y,r.pact))[0]
 return pool?{...pool,level:G.poolLevel(pool,r.pact)}:null
 }catch{return null}
}
function spendReaction(t,ed,index,min=1){
 const pool=reactionSlot(t,ed,index,min)
 if(!pool)throw Error('Sem espaço de magia para a reação.')
 const r=rules.calc(t.fields,t.role)
 return require('./situational.js').spend(t.fields,require('./progression.js').summary(t.fields,r).resources,[{cost:pool.key,name:pool.name,attempt:true}],true).join(' · ')
}

// Repreensão Infernal: quem sofreu o dano responde com fogo em quem o atacou (salvaguarda de Destreza, metade se passar).
function rebuke(s,t,attacker){
 const ed=s.edition,pool=reactionSlot(t,ed,'hellish-rebuke')
 const x=book().byIndex.get('hellish-rebuke'),info=casterInfo(s,t,G.profile(x,{edition:ed}))
 const spent=spendReaction(t,ed,'hellish-rebuke')
 const p=G.profile(x,{slot:pool.level,level:info?.r?.n||1,mod:info?.mod||0,edition:ed})
 const dmg=roll(p.formula,die),save=roll(d20('normal',saveBonus(attacker,ed,1)),die),passed=save.total>=info.dc
 const factor=factorFor(s,attacker,p.damageType)
 const value=Math.floor((passed?Math.floor(dmg.total/2):dmg.total)*factor)
 enqueue(s,attacker.name,'Salvaguarda de Destreza · Repreensão Infernal',save,{dc:info.dc,outcome:passed?'Sucesso':'Falha'})
 enqueue(s,t.name,'Repreensão Infernal · '+attacker.name,dmg,{breakdown:p.formula+' · '+p.damageType+(passed?' · metade':'')+(factor!==1?' · × '+factor:'')})
 if(value)adjust(attacker,-value)
 return ' · '+pool.level+'º círculo · '+spent+' · '+attacker.name+' '+(passed?'passou':'falhou')+' (CD '+info.dc+') e sofreu '+value+' de dano de '+p.damageType
}

// Contramágica: quem conjura perto de um inimigo que conhece a magia e tem espaço de 3º círculo
// para antes de gastar o espaço e de escolher os alvos. A conjuração continua (ou não) na resposta.
// Marca interna de conjuração retomada depois da Contramágica. Um Symbol não vem num JSON, então o jogador não consegue pular a reação.
const RESUMED=Symbol('retomada')
function counterspeller(s,c,ed){
 if(!s.round||ed==='3.5')return null
 return s.party.find(t=>t!==c&&!!t.npc!==!!c.npc&&turns.ready(t)&&geo.dist(t,c,s.ext||{})<=12&&!geo.obstructed(t,c,s.ext||{},false)&&reactionSlot(t,ed,'counterspell',3))||null
}
function counter(s,a,c,gm,user,l){
 const p=s.pending,ed=s.edition
 must(c&&(gm||c.owner===user),'Selecione um personagem seu.')
 must(p.id===a.event&&p.target===c.id,'Esta reação já foi resolvida ou é de outro personagem.')
 must(a.choice==='Passar'||turns.defenses(s,c,p).includes(a.choice),'Reação indisponível.')
 const caster=s.party.find(t=>t.id===p.caster)
 delete s.pending
 let countered=false
 if(a.choice==='Contramágica'){
 const pool=reactionSlot(c,ed,'counterspell',3),spent=spendReaction(c,ed,'counterspell',3)
 c.reacted=true
 const info=casterInfo(s,c,G.profile(book().byIndex.get('counterspell'),{edition:ed}))
 let text
 if(!caster)text='quem conjurava saiu da mesa'
 else if(ed==='2024'){
 // 2024: quem conjura faz uma salvaguarda de Constituição contra a CD de quem reage.
 const r=roll(d20('normal',saveBonus(caster,ed,2)),die)
 countered=r.total<info.dc
 enqueue(s,caster.name,'Salvaguarda de Constituição · Contramágica',r,{dc:info.dc,outcome:countered?'Falha':'Sucesso'})
 text=caster.name+' '+(countered?'falhou':'passou')+' na salvaguarda de Constituição (CD '+info.dc+')'
 }else if(p.slot<=pool.level){
 countered=true;text='anula sozinha (magia de '+(p.slot||0)+'º círculo, Contramágica de '+pool.level+'º)'
 }else{
 // 2014: magia de círculo maior pede um teste do atributo de conjuração contra CD 10 + círculo.
 const dc=10+p.slot,r=roll(d20('normal',info.mod),die)
 countered=r.total>=dc
 enqueue(s,c.name,'Teste de conjuração · Contramágica',r,{dc,outcome:countered?'Sucesso':'Falha'})
 text='teste de conjuração contra CD '+dc+' · '+(countered?'conseguiu':'não conseguiu')
 }
 s.log.push([c.name,'Contramágica ('+pool.level+'º círculo) · '+spent+' · '+text+' · '+p.spellName+(countered?' foi anulada':' continua')])
 }
 if(!caster)return true
 if(countered){
 // 2014: o espaço de quem conjurou é gasto mesmo assim. 2024: não é gasto.
 if(ed!=='2024'&&p.cast.pool)try{
 const pools=require('./progression.js').summary(caster.fields,rules.calc(caster.fields,caster.role)).resources,pool=pools.find(r=>r.spell&&r.key===p.cast.pool)
 if(pool)s.log.push([caster.name,p.spellName+' anulada · '+require('./situational.js').spend(caster.fields,pools,[{cost:pool.key,name:pool.name,attempt:true}],true).join(' · ')])
 }catch{}
 return true
 }
 // Retoma a conjuração como foi pedida. Se ela não for mais possível (alvo saiu do alcance etc.), desfaz só ela.
 const before=structuredClone(s)
 try{act(s,{...p.cast,[RESUMED]:true},caster,p.gm,p.user,l)}
 catch(e){for(const k of Object.keys(s))delete s[k];Object.assign(s,before);s.log.push([caster.name,p.spellName+' não pôde ser concluída: '+e.message])}
 return true
}

function act(s,a,c,gm,user,l){
 data(l)
 const ext=s.ext||{},ed=s.edition||'5e',legacy=ed==='3.5'
 const mask=geo.mask(s,user,gm),hidden=t=>mask.has(geo.cell(t,ext))
 const legend=l.legend
 switch(a.action){
 case 'lendasCast':{
 must(c&&(gm||c.owner===user),'Escolha um personagem seu.')
 const B=book(),brew=require('./oficina.cjs').homebrew(s),x=B.byIndex.get(String(a.spell||''))||brew.find(v=>v.index===a.spell)
 must(x,'Magia não encontrada no acervo.')
 if(!gm)must(G.has(c.fields,x.homebrew?G.catalog(brew):B.catalog,x.index),'Esta magia não está no grimório da ficha. Acrescente em Magias e salve a ficha.')
 must(!s.round||!turns.held(c),'Quem conjura está incapacitado.')
 const slot=x.level?int(a.slot??x.level,x.level,legacy?x.level:9):0
 const base=G.profile(x,{edition:ed})
 // Contramágica: um inimigo perto pode reagir antes de a magia acontecer.
 const reactor=!a[RESUMED]&&counterspeller(s,c,ed)
 if(reactor){
 must(!s.pending,'Resolva a reação pendente.')
 const {action,id,spell,slot:sl,pool,mode,modes,mod,dc,bonus,x:px,y:py,targets,factors,apply}=a
 s.pending={kind:'counter',id:crypto.randomUUID(),target:reactor.id,caster:c.id,spellName:base.name,slot,gm,user,
 cast:{action,id,spell,slot:sl,pool,mode,modes,mod,dc,bonus,x:px,y:py,targets,factors,apply}}
 s.log.push([c.name,'Começa a conjurar '+base.name+(slot?' ('+slot+'º círculo)':' (truque)')+' · '+reactor.name+' pode responder com Contramágica'])
 return true
 }
 const info=casterInfo(s,c,base)
 const m=info&&!info.none?info.mod:int(a.mod??0,-10,20)
 const p=G.profile(x,{slot,level:info?.r?.n||Number(c.fields?.level)||1,mod:m,edition:ed})
 const dc=p.save||p.condition?.repeat?(info&&!info.none?info.dc:int(a.dc,1,40)):0
 const atk=p.attack?(info&&!info.none?info.attack:int(a.bonus,-20,40)):0
 // Espaço de magia
 let spent=''
 if(a.pool){
 must(x.level,'Truques não gastam espaço.')
 must(info&&!info.none,'Ative a ficha automática desta edição para gastar espaços.')
 const pools=require('./progression.js').summary(c.fields,info.r).resources
 const pool=pools.find(r=>r.spell&&r.key===a.pool)
 must(pool,'Espaço inválido para esta ficha.')
 must(G.poolLevel(pool,info.r.pact)===slot,'O espaço escolhido é de outro círculo.')
 spent=require('./situational.js').spend(c.fields,pools,[{cost:pool.key,name:pool.name,attempt:true}],true).join(' · ')
 }
 // Alvos e área
 const directed=p.area&&(p.area.shape==='cone'||p.area.shape==='line')
 let cells=null
 if(p.area){
 const center=p.self&&!directed?{x:c.x,y:c.y}:{x:int(a.x,0,geo.cols(ext)-1),y:int(a.y,0,geo.rows(ext)-1)}
 if(!p.self&&!directed)must(geo.dist(c,center,ext)<=p.rangeCells&&!geo.obstructed(c,center,ext,false),'Centro fora do alcance ou atrás de uma parede.')
 cells=geo.area(center,p.area.size,ext,[],p.area.shape,{x:c.x,y:c.y})
 must(cells.length,'Escolha uma direção diferente da posição de quem conjura.')
 }
 const ids=Array.isArray(a.targets)?a.targets.slice(0,12):[]
 const targets=[]
 for(const id of ids){
 const t=s.party.find(v=>v.id===id)
 must(t&&(gm||!hidden(t)),'Alvo indisponível.')
 must(p.kind==='attack'||p.darts||!targets.includes(t),'Alvo repetido.')
 if(cells)must(cells.includes(geo.cell(t,ext)),t.name+' está fora da área.')
 else if(p.self&&!p.touch)must(t===c,'Esta magia afeta só quem conjura.')
 else if(t!==c)must(require('./mapas.cjs').reach(c,t,ext)<=Math.max(1,p.rangeCells)&&!geo.obstructed(c,t,ext,false),t.name+' está fora do alcance ou sem linha de visão.')
 targets.push(t)
 }
 must(targets.length||p.kind==='effect','Escolha pelo menos um alvo.')
 if(p.darts)must(targets.length<=p.darts,'São '+p.darts+' dardos neste círculo.')
 const e={name:p.name,formula:p.formula,fixed:p.fixed,heal:p.heal,type:p.damageType,save:p.save,dc,caster:c.id,conc:p.concentration,
 condition:p.condition&&{...p.condition,save:p.condition.repeat?(legacy?G.to35(p.condition.saveAbility):p.condition.saveAbility):null}}
 const show=t=>gm||!hidden(t)
 // Cabeçalho no diário
 const prev=String(c.fields?.spells3||'').split('\n')[0].trim()
 s.log.push([c.name,'Conjura '+p.name+(slot>p.level?' no '+slot+'º círculo':p.level?' ('+p.level+'º círculo)':' (truque)')+(spent?' · '+spent:p.level&&!a.pool?' · sem gastar espaço':'')+(p.concentration?' · concentração':'')+(p.area?' · '+({sphere:'raio',cube:'cubo',cone:'cone',line:'linha'})[p.area.shape]+' de '+(p.area.size*1.5).toLocaleString('pt-BR')+' m':'')+(prev&&p.concentration&&prev!==p.name?' · encerra '+prev:'')])
 if(p.concentration){c.fields??={};c.fields.spells3=p.name}
 let results=[]
 if(p.kind==='attack'){
 for(const t of targets){
 const melee=p.attack==='melee'
 const mods=turns.modifiers(c,t,a.mode,legacy?'3.5':ed,melee)
 const tac=require('./tactics.cjs').evaluate(s,c,t,melee,v=>turns.held(v))
 if(tac.advantage)mods.mode=mods.mode==='dis'?'normal':'adv'
 const bonus=atk+mods.hit+tac.hit,ac=Number(t.ac)+mods.ac+tac.ac
 const r=roll(d20(mods.mode,bonus),die),face=r.terms[0].faces.find(f=>f.used).n
 const hit=face===20||face!==1&&r.total>=ac,crit=face===20||hit&&!!mods.crit
 const info2={dc:ac,defense:true,outcome:crit?'Crítico':hit?'Acerto':'Erro',breakdown:['Ataque de magia '+rules.sign(atk)+(info&&!info.none?' ('+info.job+')':''),mods.mode==='adv'?'Vantagem':mods.mode==='dis'?'Desvantagem':'',...tac.lines].filter(Boolean).join(' · ')}
 let value=0,factor=1
 if(hit&&p.formula){
 const dmg=roll(crit&&!p.fixed?G.double(p.formula):p.formula,die)
 factor=factorFor(s,t,p.damageType,a.factors?.[t.id])
 value=Math.floor((p.fixed?Number(p.formula):dmg.total)*factor)
 Object.assign(info2,{damage:dmg,factor,applied:value})
 info2.breakdown+=' · Dano '+p.formula+(crit?' · Crítico: dados dobrados':'')+(p.damageType?' · '+p.damageType:'')
 }
 if(show(c)&&show(t))enqueue(s,c.name,p.name+' · '+t.name,r,info2)
 results.push({t,value,passed:false,saved:false,heal:false,full:value,half:0,factor,condition:hit&&p.condition&&!p.save?p.condition:null})
 }
 }else if(p.darts){
 // Cada dardo acerta sozinho; os dardos no mesmo alvo somam.
 for(const t of [...new Set(targets)]){
 const n=targets.filter(x=>x===t).length,r=roll(n+'d4+'+n,die),factor=factorFor(s,t,p.damageType,a.factors?.[t.id])
 if(show(t))enqueue(s,c.name,p.name+' · '+n+(n>1?' dardos':' dardo')+' em '+t.name,r,{breakdown:n+' × (1d4+1) · '+p.damageType})
 const value=Math.floor(r.total*factor)
 results.push({t,value,passed:false,saved:false,heal:false,full:value,half:0,factor,condition:null})
 }
 }else if(p.kind==='effect'){
 if(p.condition?.nosave)results=targets.map(t=>({t,value:0,saved:false,heal:false,full:0,half:0,factor:1,condition:p.condition}))
 }else{
 results=resolve(s,c,targets,e,{show,factors:a.factors,modes:a.modes,dcParts:info?.parts}).results
 }
 require('./oficina.cjs').fx(s,c,targets,p.attack?'raio':p.heal?'cura':p.area?'area':'magia',p.damageType)
 if(!results.length){if(p.notes.length)s.log.push([c.name,p.notes.join(' ')]);break}
 // Quem aplica: o mestre, ou o jogador quando todos os alvos são fichas dele.
 const own=results.every(r=>!r.t.npc&&r.t.owner===user)
 if(gm?a.apply!==false:own){
 for(const line of apply(s,results,e,dc,legend))if(show(s.party.find(t=>t.name===line[0])||c))s.log.push(line)
 }else{
 l.casts.push({id:crypto.randomUUID(),at:Date.now(),by:user,caster:c.name,casterId:c.id,spell:p.name,type:p.damageType,dc,conc:p.concentration,
 results:results.map(r=>({id:r.t.id,name:r.t.name,value:r.value,heal:r.heal,saved:r.saved,passed:r.passed,half:r.half,factor:r.factor??1,condition:r.condition}))})
 if(l.casts.length>20)l.casts.shift()
 s.log.push([c.name,p.name+' · resultado aguardando o mestre aplicar: '+results.map(r=>r.t.name+' '+(r.heal?'+':'−')+r.value+(r.condition?' e '+r.condition.label.split(' · ').pop():'')).join(', ')])
 }
 if(p.notes.length&&gm)s.log.push([c.name,p.notes.join(' '),undefined,undefined,crypto.randomUUID(),{speech:true,audience:[s.gm]}])
 break}
 case 'lendasCastApply':{
 must(gm)
 const cast=l.casts.find(x=>x.id===a.cast)
 must(cast,'Resultado não encontrado.')
 l.casts=l.casts.filter(x=>x!==cast)
 if(a.discard){s.log.push(['Mestre','Descartou o resultado de '+cast.spell+' de '+cast.caster]);break}
 const rows=cast.results.map(r=>({...r,t:s.party.find(t=>t.id===r.id)})).filter(r=>r.t)
 for(const line of apply(s,rows,{name:cast.spell,type:cast.type,caster:cast.casterId,conc:cast.conc},cast.dc,legend))s.log.push(line)
 break}
 default:return require('./lendarios.cjs').act(s,a,c,gm,user,l,{resolve,apply,hidden,show:t=>gm||!hidden(t),monster})
 }
 return true
}

// Depois de cada ação: condições presas à concentração terminam quando ela acaba.
function after(s){
 for(const t of s.party||[]){
 if(!t.conditions?.some(x=>x.from?.conc))continue
 const keep=[]
 for(const x of t.conditions){
 const caster=x.from?.conc&&s.party.find(p=>p.id===x.from.caster)
 const still=caster&&caster.hp>0&&String(caster.fields?.spells3||'').split('\n')[0].trim()===x.from.spell
 if(x.from?.conc&&!still){s.log.push([t.name,x.label+' termina: '+(caster?caster.name:'quem conjurou')+' perdeu a concentração']);continue}
 keep.push(x)
 }
 t.conditions=keep
 }
}
function view(l,gm,user){
 data(l)
 return {casts:gm?l.casts:l.casts.filter(x=>x.by===user).map(x=>({id:x.id,spell:x.spell,caster:x.caster,at:x.at,waiting:true}))}
}
module.exports={reactionSlot,spendReaction,rebuke,counter,act,after,view,resolve,apply,casterInfo,saveBonus,book,monster}
