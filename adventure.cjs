const turns=require('./rounds.cjs'),geo=require('./geometry.js')
const {randomInt,randomUUID}=require('node:crypto')
const fs=require('node:fs')
const trim=(v,n=80)=>String(v??'').trim().slice(0,n)
function must(v,msg='Ação reservada ao mestre'){if(!v)throw Error(msg)}
function int(v,min=0,max=9999){const n=Number(v);must(Number.isInteger(n)&&n>=min&&n<=max,'Valor fora dos limites');return n}
const die=n=>randomInt(1,n+1)
const choose=(mode,d=20)=>{
 const rolls=[die(d)]
 if(['adv','dis'].includes(mode))rolls.push(die(d))
 return {rolls,face:mode==='dis'?Math.min(...rolls):Math.max(...rolls)}
}
const mod=n=>Math.floor((Number(n||10)-10)/2)
function adjust(t,amount){
 const f=t.fields??={}
 const tmp=Math.max(0,Number(f.bio5)||0),absorbed=Math.min(tmp,Math.max(0,-amount))
 if(absorbed)f.bio5=String(tmp-absorbed)
 if(amount<0&&f.shape){
 // Forma alternativa da 5e: o dano que derruba a forma passa para os PV originais.
 const overflow=require('./lendas.cjs').shapeDamage(t,-amount-absorbed)
 if(overflow!==null)amount=-overflow-absorbed
 }
 const limit=Math.max(t.hp,Number(f.bio4)||999)
 t.hp=Math.max(0,Math.min(999,limit,t.hp+amount+absorbed))
 if(t.hp>0){f.bio9='0';f.bio10='0'}
 if(!t.hp)f.spells3=''
}
function visible(s,gm,user,hidden){
 const ext=s.ext||{}
 const economy=s.region&&ext.stock?.length?require("./archive.cjs").world(s):null
 return {paintingState:gm?{version:s.paintVersion||0,undo:s.paintHistory?.undo.length||0,redo:s.paintHistory?.redo.length||0}:undefined,encounter:gm?s.encounter:undefined,round:s.round||0,ext:{...ext,tiles:(ext.tiles||[]).filter(t=>gm||!hidden(geo.at(t.cell,ext))),stock:ext.stock?.map(i=>({...i,price:require('./archive.cjs').price(s,i,economy)})),scenes:gm?(ext.scenes||[]).map(({id,title})=>({id,title})):undefined,blocks:(ext.blocks||[]).filter(k=>gm||!hidden({x:k.cell%18,y:Math.floor(k.cell/18)})),secret:gm?ext.secret:undefined,
 pages:(ext.pages||[]).filter(p=>gm||!p.secret),wallet:undefined,features:require('./mapas.cjs').visible(ext,gm,hidden),
 // Porta secreta: para os jogadores é só parede.
 blocks:(ext.blocks||[]).map(b=>!gm&&b.type==='secret'?{cell:b.cell,type:'wall'}:b),
 funds:Object.fromEntries(s.party.filter(t=>gm||t.owner===user).map(t=>[t.id,ext.wallet?.[t.id]||0])),
 marks:(ext.marks||[]).filter(m=>gm||!hidden(m))}}
}
function act(s,a,c,gm,user,hidden){
 const ext=s.ext??={}
 const target=s.party.find(t=>t.id===a.target)
 const log=(v,who='Mesa')=>s.log.push([who,v])
 const owner=()=>must(c&&(gm||c.owner===user),'Selecione um personagem seu.')
 const entry=(arr)=>arr.find(v=>v.id===a.entry)
 function rollNote(text,total){s.log.push([c.name,text,total,20,randomUUID()])}
 const validateTarget=()=>must(target&&(gm||!hidden(target)),'Alvo indisponível.')
 if(require('./aid').apply(s,a,c,gm,user,hidden,adjust))return true
 if(a.turnKey!==undefined)must(a.turnKey===s.turnKey,'O turno mudou. Abra o combate novamente.')
 switch(a.action){
 case 'resolveReaction':
 owner()
 // Conjuração pausada pela Contramágica: o grimório decide se a magia continua.
 if(s.pending?.kind==='counter')require('./grimorio.cjs').counter(s,a,c,gm,user,require('./lendas.cjs').data(s))
 else turns.resolve(s,c,a,adjust)
 break
 case 'spendReaction':owner();must(s.round&&s.edition!=='3.5'&&turns.ready(c),'Reação indisponível.');c.reacted=true;break
 case 'endSong':owner();must(c.aid?.courage&&!c.aid.courage.rounds);c.aid.courage.rounds=5;break
 case 'begin':
 must(gm&&s.party.length)
 for(const t of s.party){
 const r=require('./rolling.js').roll(require('./rolling.js').d20('',t.init),die)
 t.initiative=r.total
 if(!hidden(t))require('./roll-server.cjs').enqueue(s,t.name,'Iniciativa',r)
 }
 s.turn=[...s.party].sort((a,b)=>b.initiative-a.initiative)[0].id
 turns.reset(s);s.round=1;log('Iniciativa rolada. Rodada 1.');break
 case 'finish':
 must(gm);for(const t of s.party){delete t.initiative;delete t.conditions}
 turns.reset(s);delete s.turn;s.round=0;log('Combate encerrado.');break
 case 'next':{
 must(gm&&s.party.length)
 turns.next(s);break}
 case 'status':
 must(gm);validateTarget()
 if(!a.clear&&['stunned','paralyzed','unconscious','incapacitated'].includes(a.effect)&&['5e','2024'].includes(s.edition)&&target.fields)target.fields.spells3=''
 if(!a.clear)must((target.conditions||[]).length<10,'Remova uma condição antes de adicionar outra.')
 target.conditions=a.clear?[]:[...(target.conditions||[]),{...(a.save!=null&&a.save!==''?{save:int(a.save,0,s.edition==='3.5'?2:5),dc:int(a.dc,1,99)}:{}),label:trim(a.label,36),rounds:int(a.rounds,1,99),effect:trim(a.effect,20),phase:['start','end'].includes(a.phase)?a.phase:'round'}].slice(-10)
 break
 case 'areaCast':{
 must(gm)
 must(c&&!s.pending&&a.edition===s.edition,'Reabra a prévia da área.')
 const map=require('./geometry'),rules=require('./rules'),{roll,d20}=require('./rolling'),{enqueue}=require('./roll-server.cjs')
 const center={x:int(a.x,0,geo.cols(ext)-1),y:int(a.y,0,geo.rows(ext)-1)},radius=int(a.radius,1,12)
 const shape=map.SHAPES.includes(a.shape)?a.shape:'sphere',directed=shape==='cone'||shape==='line'
 const cells=map.area(center,radius,ext,[],shape,{x:c.x,y:c.y})
 if(directed)must(cells.length,'Escolha uma direção diferente da posição de quem conjura.')
 else must(!map.obstructed(c,center,ext,false)&&map.dist(c,center,ext)<=int(a.range,0,200),'Centro bloqueado ou fora do alcance.')
 const heal=a.kind==='heal',third=s.edition==='3.5',save=!heal&&a.save!=='' 
 must(['heal','damage'].includes(a.kind)&&Array.isArray(a.targets)&&a.targets.length&&a.targets.length<=s.party.length,'Selecione os alvos.')
 const seen=new Set(),dc=save?int(a.dc,1,99):0,index=save?int(a.save,0,third?2:5):0
 const result=roll(a.formula,die),amount=int(result.total,0,999)
 const changes=a.targets.map(row=>{
 const t=s.party.find(p=>p.id===row.id)
 must(t&&!seen.has(t.id)&&cells.includes(geo.cell(t,ext))&&t.hp===row.hp&&t.x===row.x&&t.y===row.y,'Alvo alterado ou fora da área. Revise a seleção.')
 seen.add(t.id)
 const bonus=save?int(row.bonus??rules.saveBonus(t,s.edition,index)??0,-99,99):0
 const check=save?roll(d20(row.mode,bonus),die):null
 const face=check?.terms[0].faces.find(f=>f.used).n
 const passed=save&&(third&&(face===1||face===20)?face===20:check.total>=dc)
 let factor=heal?1:Number(row.factor??1)
 must([0,0.5,1,2].includes(factor),'Fator inválido.')
 if(!heal&&!third&&a.damageType&&t.fields?.auto==='on'&&t.fields.edition===s.edition){
 factor=require('./specialties').defense(t.fields,rules.calc(t.fields,t.role),a.damageType,factor)
 }
 const value=Math.floor((passed?Math.floor(amount*(a.negate?0:0.5)):amount)*factor)
 return {t,check,passed,value,bonus,factor}
 })
 if(a.spellSlot){
 must(c.fields?.auto==='on'&&c.fields.edition===s.edition,'Ative a ficha automática.')
 const pools=require('./progression').summary(c.fields,rules.calc(c.fields,c.role)).resources
 const slot=pools.find(r=>r.spell&&r.key===a.spellSlot)
 must(slot,'Espaço inválido.')
 require('./situational').spend(c.fields,pools,[{cost:slot.key,name:slot.name,attempt:true}],true)
 }
 if(!hidden(c)&&changes.some(row=>!hidden(row.t)))enqueue(s,c.name,(heal?'Cura em ':'Dano em ')+({sphere:'área',cube:'cubo',cone:'cone',line:'linha'}[shape]),result)
 for(const {t,check,passed,value,bonus,factor} of changes){
 const before=t.hp,temp=Number(t.fields?.bio5||0)
 adjust(t,heal?value:-value)
 if(hidden(t))continue
 if(check)enqueue(s,t.name,'Salvaguarda',check,{dc,outcome:passed?'Sucesso':'Falha',breakdown:'Bônus '+rules.sign(bonus)+' · CD '+dc})
 const absorbed=temp-Number(t.fields?.bio5||0)
 log((heal?'Cura':'Dano')+' em área · '+amount+(passed?(a.negate?' anulado':' pela metade'):'')+' × '+factor+' = '+value+' · '+before+' → '+t.hp+' PV'+(absorbed?' · '+absorbed+' PV temporários absorvidos':'')+(!heal&&value&&!third&&t.fields?.spells3?' · Concentração CD '+Math.min(s.edition==='2024'?30:Infinity,Math.max(10,Math.floor(value/2))):''),t.name)
 }
 break}
 case 'health':
 owner();adjust(c,int(a.delta,-999,999));if(!hidden(c))log('Vida '+c.hp+' PV',c.name);break
 case 'check':{
 owner()
 const {roll,d20}=require('./rolling.js'),{enqueue}=require('./roll-server.cjs')
 const f=c.fields??={},info=a.kind==='check'?{actor:c.id,at:Date.now()}:{}
 let mode=a.mode,bonus=a.kind==='death'?0:int(a.bonus,-99,99)
 if(a.kind==='check')info.breakdown=trim(a.source,145)||'Modificador '+(bonus>=0?'+':'')+bonus
 if(a.kind==='focus'&&f.auto==='on'&&['5e','2024'].includes(f.edition)){
 const rules=require('./rules.js'),r=rules.calc(f,c.role)
 const con=rules.mod(r.stats[2]),prof=rules.saveBonus(c,s.edition,2)-con
 bonus=con+prof
 const advantage=r.activeFeats.includes('Conjurador de Guerra')
 if(advantage)mode=mode==='dis'?'normal':'adv'
 info.breakdown='CON '+rules.sign(con)+' · Proficiência '+rules.sign(prof)+(advantage?' · Conjurador de Guerra':'')
 }
 const r=roll(d20(mode,bonus),die),face=r.terms[0].faces.find(t=>t.used).n
 if(a.kind==='death'){
 must(!c.hp,'A ficha ainda tem pontos de vida.')
 must(+f.bio9<3||!f.bio9,'Personagem já estabilizado.')
 must(+f.bio10<3||!f.bio10,'Já há três falhas registradas.')
 if(face===20)adjust(c,1)
 else{const k=face>=10?'bio9':'bio10';f[k]=String(Math.min(3,(Number(f[k])||0)+(face===1?2:1)))}
 info.outcome=c.hp?'Recuperou 1 PV':+f.bio9===3?'Estável':+f.bio10===3?'Três falhas':(f.bio9||0)+' sucessos / '+(f.bio10||0)+' falhas'
 }else if(a.kind==='focus'){
 info.dc=int(a.dc,1,99);info.outcome=r.total>=info.dc?'Concentração mantida':'Concentração perdida'
 if(r.total<info.dc)f.spells3=''
 }
 enqueue(s,c.name,a.kind==='death'?'Contra a morte':a.kind==='focus'?'Concentração':'Teste',r,info);break}
 case 'attack':{
 const rules=require('./rules.js')
 owner();validateTarget()
 const {roll,d20}=require('./rolling.js'),{enqueue}=require('./roll-server.cjs')
 const legacy=s.edition==='3.5',situ=require('./situational.js')
 const extraEffects={hit:0,damage:0,dice:[],lines:[]}
 if(a.effects?.length){
 must(Array.isArray(a.effects)&&a.effects.length<=30&&c.fields?.edition===s.edition&&c.fields.auto==='on','Reabra o combate e confira os efeitos.')
 Object.assign(extraEffects,situ.resolve(c.fields,require('./rules').calc(c.fields,c.role),a))
 }
 if(legacy&&c.aid?.courage?.until>Date.now()){
 const v=c.aid.courage.value
 extraEffects.hit+=v;extraEffects.damage+=v;extraEffects.lines.push('Coragem · ataque e dano +'+v)
 }
 if(a.opportunity){must(c!==target,'Escolha outro alvo.');turns.opportunity(s,c)}
 must(!s.round||!turns.held(c),'Atacante incapacitado.')
 const near=a.melee===true
 if(a.rangeCells!==undefined){
 const map=require('./geometry.js'),distance=require('./mapas.cjs').reach(c,target,ext),limit=near?(a.reach?2:1):int(a.rangeCells,1,200)
 must(!map.obstructed(c,target,ext,false),'Uma parede ou porta fechada bloqueia a linha de visão.')
 must(distance<=limit,'Alvo fora do alcance escolhido.')
 extraEffects.lines.push('Distância '+distance*1.5+' m de '+limit*1.5+' m')
 }
 if(a.spellSlot){
 must(c.fields?.auto==='on'&&c.fields.edition===s.edition,'Ative as regras automáticas desta edição.')
 const resources=require('./progression').summary(c.fields,rules.calc(c.fields,c.role)).resources
 const slot=resources.find(x=>x.spell&&x.key===a.spellSlot)
 must(slot,'Espaço inválido para esta ficha.')
 extraEffects.lines.push(...situ.spend(c.fields,resources,[{cost:slot.key,name:slot.name,attempt:true}],true))
 }
 const mods=turns.modifiers(c,target,a.mode,legacy?'3.5':s.edition,near)
 // Cobertura e flanqueamento pelo mapa.
 const tac=require('./tactics.cjs').evaluate(s,c,target,near,t=>turns.held(t))
 if(tac.advantage)mods.mode=mods.mode==='dis'?'normal':'adv'
 mods.hit+=tac.hit
 extraEffects.lines.push(...tac.lines)
 const defense=Number(target.ac)+mods.ac+tac.ac+(near?Number(target.guard||0):0)
 if(mods.hit||mods.ac||mods.damage||mods.mode!==a.mode&&!legacy)extraEffects.lines.push('Condições · ataque '+mods.hit+' · CA '+mods.ac+' · dano '+mods.damage)
 extraEffects.damage+=mods.damage
 const bonus=int(a.bonus,-99,99)+extraEffects.hit+mods.hit
 const r=roll(d20(mods.mode,bonus),die),face=r.terms[0].faces.find(t=>t.used).n
 const critMin=!legacy&&a.classCrit&&c.fields?.auto==='on'?require('./rules').calc(c.fields,c.role).benefits.crit:20
 const hit=face>=critMin||face!==1&&r.total>=defense
 turns.track(s,c,target,a,hit)
 if(extraEffects.costs?.length){
 const resources=require('./progression').summary(c.fields,require('./rules').calc(c.fields,c.role)).resources
 extraEffects.lines.push(...situ.spend(c.fields,resources,extraEffects.costs,hit))
 }
 extraEffects.lines.unshift(trim(a.source,145)||'Ataque base '+rules.sign(int(a.bonus,-99,99)),mods.mode==='adv'?'Vantagem':mods.mode==='dis'?'Desvantagem':'Normal')
 const info={dc:defense,defense:true,breakdown:extraEffects.lines.join(' · ')}
 let crit=face>=critMin||!!(hit&&mods.crit)
 const threshold=legacy?int(a.threat??20,2,20):20
 if(legacy&&hit&&face>=(extraEffects.doubleThreat?Math.max(2,21-2*(21-threshold)):threshold)){
 const confirm=roll(d20('',bonus),die),natural=confirm.terms[0].faces[0].n
 crit=natural===20||natural!==1&&confirm.total>=defense
 info.confirm=confirm
 }
 info.outcome=crit?'Crítico':hit?'Acerto':'Erro'
 if(hit){
 const times=crit?(legacy?int(a.critical??2,2,5):2):1
 const count=int(a.count,1,10),sides=int(a.sides,2,100),extra=int(a.extra,-99,99)
 info.breakdown+=' · Dano base '+count+'d'+sides+' '+rules.sign(extra)+(crit?' · Crítico ×'+times:'')
 const damage=roll(situ.formula(count,sides,extra,extraEffects,times,legacy),die)
 let factor=Number(a.factor);must([0,.5,1,2].includes(factor),'Ajuste inválido')
 const bypass=!legacy&&a.elemental&&a.damageType&&c.fields?.auto==='on'&&require('./rules').calc(c.fields,c.role).benefits.elements?.includes(a.damageType)
 if(bypass){
 if(factor===.5)factor=1
 info.breakdown+=' · Adepto Elemental · ignora resistência'
 }
 if(!bypass&&!legacy&&gm&&typeof a.damageType==='string'&&a.damageType&&target.fields?.auto==='on'&&target.fields.edition===s.edition){
 const defender=require('./rules').calc(target.fields,target.role)
 factor=require('./specialties').defense(target.fields,defender,a.damageType,factor)
 if(defender.benefits.resistances.includes(a.damageType))info.breakdown+=(info.breakdown?' · ':'')+'Resistência · '+a.damageType
 }
 const reduction=legacy?int(a.reduction||0,0,999):0
 const applied=Math.max(0,Math.floor(damage.total*factor)-reduction)
 Object.assign(info,{damage,factor,reduction,applied,done:!!(gm&&a.apply)})
 if(info.done&&applied){
 if(!hidden(c)&&!hidden(target)&&turns.defer(s,target,{damage:applied,raw:damage.total,factor,melee:near,critical:crit,ac:defense,attack:r.total,attacker:c.id})){
 info.done=false;info.waiting=true;info.breakdown+=' · Aguardando reação'
 }else adjust(target,-applied)
 }
 if(!legacy&&applied&&!info.waiting&&target.fields?.spells3)info.breakdown+=(info.breakdown?' · ':'')+'Teste de concentração CD '+Math.min(s.edition==='2024'?30:Infinity,Math.max(10,Math.floor(applied/2)))
 }
 if(!hidden(c)&&!hidden(target)){require('./oficina.cjs').fx(s,c,[target],near?'golpe':'flecha',a.damageType);enqueue(s,c.name,'Ataque · '+target.name,r,info);if(info.waiting)s.pending.logId=s.log.at(-1)[4]}
 break}
 case 'campaign':
 must(gm)
 if(a.capacity!==undefined)ext.capacity=int(a.capacity,0,60)
 for(const k of ['secret','weather','date','session','mission','theme','sound','display','grid','day'])if(Object.hasOwn(a,k))ext[k]=trim(a[k],['secret','mission'].includes(k)?4000:180)
 break
 case 'page':{
 must(gm)
 ext.pages??=[]
 const p=entry(ext.pages),data={kind:trim(a.kind,40),title:trim(a.title),text:trim(a.text,5000),secret:!!a.secret,
 // Enciclopédia: ano na linha do tempo do mundo e até 4 registros de origem (pais, panteão, idioma-mãe).
 year:a.year===''||a.year==null?null:int(a.year,-100000,100000),parents:(Array.isArray(a.parents)?a.parents:[]).filter(id=>(ext.pages||[]).some(x=>x.id===id)).slice(0,4)}
 must(data.title,'Informe o título')
 if(p)Object.assign(p,data)
 else{must(ext.pages.length<300,'Limite de registros atingido');ext.pages.push({...data,id:randomUUID()})}
 break}
 case 'sight':
 must(gm);ext.radius=int(a.radius,0,24);ext.grid=a.grid==='Hexagonal'?'Hexagonal':'Quadrada';break
 case 'paintLayer':require('./layers').apply(s,a,gm);break
 case 'dungeon':
 must(gm)
 must(geo.cols(ext)>=18&&geo.rows(ext)>=12,'O gerador de masmorras precisa de um mapa com pelo menos 18 × 12 casas.')
 act(s,{action:'scene',title:'Antes da masmorra · '+new Date().toLocaleString('pt-BR')},c,gm,user,hidden)
 ext.tiles=[];require('./layers').reset(s);require('./dungeon.cjs')(s,a.seed)
 break
 case 'block':{
 must(gm);require('./layers').reset(s);ext.blocks??=[]
 if(a.clear){ext.blocks=[];break}
 const cell=int(a.cell,0,geo.size(ext)-1),existing=ext.blocks.find(b=>b.cell===cell)
 ext.blocks=ext.blocks.filter(b=>b.cell!==cell)
 if(a.type==='wall'&&existing?.type!=='wall')ext.blocks.push({cell,type:'wall'})
 if(a.type==='door'&&existing?.type!=='open')ext.blocks.push({cell,type:existing?.type==='door'?'open':'door'})
 if(a.type==='secret'&&existing?.type!=='secret')ext.blocks.push({cell,type:'secret'})
 if(a.type==='reveal'&&existing?.type==='secret'){ext.blocks.push({cell,type:'door'});log('Uma passagem secreta foi descoberta!')}
 break}
 case 'scene':{
 must(gm);ext.scenes??=[]
 if(a.entry){
 const scene=entry(ext.scenes);must(scene,'Cenário indisponível')
 require('./layers').reset(s);ext.tiles=[];s.map=scene.map;s.fog=scene.fog;Object.assign(ext,scene.options)
 // Cenas antigas não guardavam o tamanho: eram 18 × 12.
 ext.cols=scene.options.cols||null;ext.rows=scene.options.rows||null
 for(const t of s.party)if(scene.pos[t.id])Object.assign(t,scene.pos[t.id])
 for(const t of s.party){t.x=Math.min(t.x,geo.cols(ext)-1);t.y=Math.min(t.y,geo.rows(ext)-1)}
 }else{
 must(trim(a.title)&&ext.scenes.length<30,'Informe um nome. Limite de 30 cenários.')
 const options={}
 for(const k of ['cols','rows','tiles','blocks','grid','radius','display','weather','sound','marks','image','type','features','lights','dark'])options[k]=ext[k]??null
 ext.scenes.push({id:randomUUID(),title:trim(a.title),options,map:s.map,fog:s.fog,pos:Object.fromEntries(s.party.map(t=>[t.id,{x:t.x,y:t.y}]))})
 }
 break}
 case 'mark':
 must(gm);ext.marks??=[]
 if(a.clear)ext.marks=[]
 else ext.marks=[...ext.marks,{x:int(a.x,0,geo.cols(ext)-1),y:int(a.y,0,geo.rows(ext)-1),r:int(a.radius,0,8),label:trim(a.label,32)}].slice(-40)
 break
 case 'openMap':must(gm);ext.image='';ext.marks=[];break
 case 'mapImage':{
 must(gm)
 must(typeof a.image==='string'&&/^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(a.image),'Use uma imagem PNG, JPEG, GIF ou WebP.')
 const [,type]=a.image.match(/^data:image\/(\w+)/)
 const key=randomUUID()
 fs.writeFileSync(key+'.map',Buffer.from(a.image.split(',')[1],'base64'))
 ext.tiles=[];require("./layers").reset(s);ext.image=key;ext.type=type;ext.marks=[];ext.blocks=[];s.fog=[];break}
 case 'planEncounter':
 case 'awardEncounter':
 require('./encounter.cjs')(s,a,gm,log);break
 case 'xp':{
 must(gm)
 const amount=int(a.amount,1,1000000)
 const group=a.target?s.party.filter(t=>t.id===a.target):s.party.filter(t=>!t.npc)
 must(group.length,'Selecione uma ficha')
 for(const t of group){t.fields??={};t.fields.bio3=String((parseInt(String(t.fields.bio3||0).replace(/\D/g,''))||0)+amount)}
 log('Experiência concedida · '+amount+' XP por participante selecionado.');break}
 case 'bank':{
 owner()
 const wallet=ext.wallet??={},amount=int(a.amount,1,99999)
 const delta=a.withdraw?-amount:amount
 const next=(c.bank||0)+delta,left=(wallet[c.id]||0)-delta
 must(next>=0&&left>=0,'Saldo insuficiente.')
 c.bank=next;wallet[c.id]=left;break}
 case 'discovery':case 'estate':{
 owner()
 if(a.action==='estate')must(gm)
 const entries=a.action==='estate'?(c.estates??=[]):(c.discoveries??=[])
 const label=trim(a.label,120)
 must(label&&entries.length<100&&!entries.some(e=>e.label===label&&e.region===s.region),'Informe um nome novo. Limite de 100 registros.')
 entries.push({label,region:s.region,day:require('./archive.cjs').world(s).day})
 break}
 case 'treasury':{
 owner()
 const wallet=ext.wallet??={},amount=int(a.amount,1,99999)
 if(a.withdraw)must(gm)
 const from=a.withdraw?'chest':c.id,to=a.withdraw?c.id:'chest'
 must(wallet[from]>=amount,'Saldo insuficiente')
 wallet[from]-=amount;wallet[to]=(wallet[to]||0)+amount;ext.chest=wallet.chest
 log(c.name+(a.withdraw?' recebeu ':' depositou ')+amount+' PO '+(a.withdraw?'do tesouro.':'no tesouro.'));break}
 case 'gift':{
 owner();validateTarget()
 const item=entry(ext.stock||[])
 must(item&&target!==c&&c.bag?.[item.id]>0,'Item ou destino inválido')
 target.bag??={};target.bag[item.id]=(target.bag[item.id]||0)+1;c.bag[item.id]--
 log(c.name+' entregou '+item.label+' a '+target.name);break}
 case 'recipe':{
 must(gm)
 const stock=ext.stock||[]
 must(a.product!==a.material&&stock.some(i=>i.id===a.product)&&stock.some(i=>i.id===a.material),'Escolha dois itens diferentes')
 ext.recipes??=[];must(ext.recipes.length<100,'Limite de receitas')
 ext.recipes.push({id:randomUUID(),material:a.material,product:a.product,qty:int(a.qty,1,999),cost:int(a.cost)})
 break}
 case 'craft':{
 owner()
 const recipe=entry(ext.recipes||[]),wallet=ext.wallet??={}
 must(recipe&&c.bag?.[recipe.material]>=recipe.qty&&(wallet[c.id]||0)>=recipe.cost,'Materiais ou saldo insuficientes.')
 c.bag[recipe.material]-=recipe.qty;c.bag[recipe.product]=(c.bag[recipe.product]||0)+1;wallet[c.id]=(wallet[c.id]||0)-recipe.cost
 log(c.name+' produziu '+ext.stock.find(i=>i.id===recipe.product).label);break}
 case 'stock':
 must(gm);ext.stock??=[];must(trim(a.label)&&ext.stock.length<100,'Verifique o nome e o limite de itens.')
 ext.stock.push({id:randomUUID(),label:trim(a.label),price:int(a.price),qty:int(a.qty,1,999),weight:int(a.weight,0,999)})
 break
 case 'gold':case 'buy':case 'sell':case 'give':{
 const wallet=ext.wallet??={}
 if(a.action==='gold'){
 must(gm)
 if(a.target)validateTarget()
 const k=target?.id||'chest'
 wallet[k]=int((wallet[k]||0)+int(a.delta,-99999,99999),0,10000000)
 if(!target)ext.chest=wallet[k]
 break}
 owner()
 const amount=int(a.amount||1,1,99999)
 if(a.action==='give'){
 validateTarget();must(target.id!==c.id,'Escolha outro personagem.')
 must(wallet[c.id]>=amount,'Saldo insuficiente')
 wallet[c.id]-=amount;wallet[target.id]=(wallet[target.id]||0)+amount
 log(c.name+' transferiu '+amount+' PO para '+target.name);break}
 const item=entry(ext.stock||[]);must(item,'Item indisponível')
 const price=require('./archive.cjs').price(s,item)
 must(a.quote===undefined||a.quote===price,'O preço mudou. Reabra o Mercado para conferir.')
 const bag=c.bag??={}
 if(a.action==='buy'){
 must(item.qty>0&&(wallet[c.id]||0)>=price,'Sem estoque ou saldo insuficiente')
 item.qty--;bag[item.id]=(bag[item.id]||0)+1;wallet[c.id]=(wallet[c.id]||0)-price
 }else{
 must(bag[item.id]>0,'Este item não está na mochila')
 bag[item.id]--;item.qty++;wallet[c.id]=(wallet[c.id]||0)+Math.floor(price/2)
 }
 log(c.name+(a.action==='buy'?' comprou ':' vendeu ')+item.label);break}
 default:return false
 }
 return true
}
function community(user,a,post,read,write){
 const file='comunidade.json',db=fs.existsSync(file)?read(file):{profiles:[],friends:[],messages:[],requests:[]}
 const pair=v=>[v.from,v.to].includes(user)
 const other=v=>pair(v)&&[v.from,v.to].includes(a.to)
 if(post){
 if(a.action==='profile'){
 const p=db.profiles.find(v=>v.name===user)||{name:user}
 Object.assign(p,{bio:trim(a.bio,360),public:!!a.public})
 if(!db.profiles.includes(p))db.profiles.push(p)
 }else{
 must(a.to!==user&&db.profiles.some(p=>p.name===a.to&&(p.public||db.friends.some(other)||db.requests.some(other))),'Perfil indisponível')
 const req=db.requests.find(other)
 if(a.action==='friend'&&!req&&!db.friends.some(other))db.requests.push({from:user,to:a.to})
 else if(a.action==='accept'&&req?.to===user){db.friends.push(req);db.requests=db.requests.filter(v=>v!==req)}
 else if(a.action==='remove'){db.friends=db.friends.filter(v=>!other(v));db.requests=db.requests.filter(v=>!other(v))}
 else if(a.action==='message'&&db.friends.some(other)&&trim(a.text)){
 db.messages.push({from:user,to:a.to,text:trim(a.text,1000),time:Date.now()})
 db.messages=db.messages.slice(-4000)
 }else throw Error('Contato ou mensagem inválida')
 }
 write(file,db)
 }
 const friends=db.friends.filter(pair).map(f=>f.to===user?f.from:f.to)
 return {user,profiles:db.profiles.filter(p=>p.name===user||p.public||friends.includes(p.name)),friends,requests:db.requests.filter(pair),messages:db.messages.filter(pair).slice(-150)}
}
module.exports={act,visible,community,adjust}
