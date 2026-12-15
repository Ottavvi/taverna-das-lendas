'use strict'
// Taverna das Lendas · Grimório no combate (magias e armas da ficha) e chefes lendários.
;(()=>{
const L=()=>state?.lendas||{}
const send=data=>sync({id:'',...data})
const metres=cells=>(cells*1.5).toLocaleString('pt-BR')+' m'
const sign=n=>n>=0?'+'+n:String(n)
let srd=null,spells=null,equipment=null,spellMap=null,weaponMap=null,brewed=null
async function load(){
 srd??=await (await fetch('/acervo/Spells.json')).json()
 equipment??=await (await fetch('/acervo/Equipment.json')).json()
 // Magias próprias da campanha entram no mesmo grimório.
 const own=L().homebrew?.spells||[]
 if(own!==brewed||!spells){brewed=own;spells=[...srd,...own];spellMap=Grimorio.catalog(spells)}
 weaponMap??=Grimorio.catalog(equipment,Grimorio.WEAPON_EXTRA)
}
const auto=t=>t.fields?.auto==='on'&&t.fields.edition===state.edition
// Mesmo cálculo do servidor, para mostrar antes de conjurar.
function caster(t,p){
 if(!auto(t))return null
 try{
 const r=Rules.calc(t.fields,t.role),cl=r.casters.find(x=>p.classes.includes(x.job))||r.casters[0]
 if(!cl)return {r,none:true}
 const m=Rules.mod(r.stats[cl.attr]),legacy=state.edition==='3.5'
 return {r,job:cl.job,mod:m,dc:legacy?10+p.level+m:8+r.prof+m,attack:legacy?r.bab+Rules.mod(r.stats[p.attack==='melee'?0:1]):r.prof+m}
 }catch{return null}
}
function pools(t,info,slot){
 if(!info||info.none||!slot)return []
 const spent=Options.json(t.fields.poolSpent)
 return Progression.summary(t.fields,info.r).resources.filter(r=>r.spell&&Grimorio.poolLevel(r,info.r.pact)===slot)
 .map(r=>({key:r.key,name:r.name,left:Math.max(0,r.max-Number(spent[r.key]||0)),max:r.max}))
}
// Tempo de conjuração e duração do acervo, em português.
function pt(v){
 return String(v||'').replace(/^Up to /i,'até ').replace(/Instantaneous/i,'instantânea').replace(/Until dispelled( or triggered)?/i,'até ser dissipada').replace(/Special/i,'especial')
 .replace(/(\d+) bonus action/i,'$1 ação bônus').replace(/(\d+) reaction/i,'$1 reação').replace(/(\d+) actions?/i,'$1 ação')
 .replace(/(\d+) rounds?/i,(m,n)=>n+(n==='1'?' rodada':' rodadas')).replace(/(\d+) minutes?/i,(m,n)=>n+(n==='1'?' minuto':' minutos')).replace(/(\d+) hours?/i,(m,n)=>n+(n==='1'?' hora':' horas')).replace(/(\d+) days?/i,(m,n)=>n+(n==='1'?' dia':' dias'))
}
const KIND={attack:'Ataque de magia',save:'Salvaguarda',heal:'Cura',damage:'Dano automático',effect:'Efeito'}
function summary(p){
 return [KIND[p.kind],p.rangeText==='Touch'?'Toque':p.self?'Pessoal':'Alcance '+metres(p.rangeCells),
 p.area&&({sphere:'raio',cube:'cubo',cone:'cone',line:'linha'})[p.area.shape]+' de '+metres(p.area.size),
 p.save&&p.save.label+(p.save.success==='half'?' (metade no sucesso)':p.save.success==='none'?' (anula)':''),
 p.formula&&(p.heal?'cura ':'dano ')+p.formula+(p.damageType?' '+p.damageType.toLowerCase():''),
 p.condition&&p.condition.label.split(' · ').pop()+(p.condition.effect?'':' (registro)'),
 p.concentration&&'concentração',pt(p.castingTime),pt(p.duration)].filter(Boolean).join(' · ')
}

// ───────────── Grimório ─────────────
async function grimoire(){
 await load()
 const {d,body}=box('Grimório')
 const me=state.party.filter(t=>t.edit)
 pendingList(body)
 if(!me.length){ui.desc(body,'Crie um personagem ou use um da sua área.');return}
 const who=ui.select(ui.cols(body),'Personagem',me.map(t=>[t.id,t.name]),me.some(t=>t.id===selected)?selected:me[0].id)
 const out=ui.el(body,'div',null,'grimBody')
 who.onchange=draw;draw()
 function draw(){
 out.replaceChildren()
 const t=me.find(x=>x.id===who.value)
 const own=Grimorio.fromSheet(t.fields,spellMap)
 const magic=detailsBox(out,'Magias da ficha · '+own.found.length,true)
 if(!own.found.length)ui.desc(magic,'Nenhuma magia do acervo encontrada em Truques, Magias conhecidas ou Magias preparadas. Use Compêndio → Magias → Adicionar ao grimório, ou escreva os nomes um por linha.')
 for(const level of [...new Set(own.found.map(r=>r.spell.level))].sort((a,b)=>a-b)){
 const row=ui.el(magic,'div',null,'grimRow')
 ui.el(row,'b',level?level+'º círculo':'Truques')
 for(const {spell} of own.found.filter(r=>r.spell.level===level)){
 const b=button(row,Grimorio.ptName(spell),()=>{d.close();castDialog(t,spell)})
 b.title=summary(Grimorio.profile(spell,{edition:state.edition,level:t.fields?.level}))
 }
 }
 if(own.missing.length)ui.desc(magic,'Sem correspondência no acervo SRD: '+own.missing.slice(0,8).join(', ')+(own.missing.length>8?'…':'')+'. Use o Combate para essas.')
 if(state.gm){
 const any=detailsBox(out,'Qualquer magia do acervo (mestre)')
 const q=ui.input(any,'Buscar pelo nome em português ou inglês',''),list=ui.el(any,'div',null,'grimRow')
 q.oninput=()=>{
 list.replaceChildren();const n=Grimorio.norm(q.value);if(n.length<2)return
 for(const x of spells.filter(x=>Grimorio.norm(Grimorio.label(x)).includes(n)).slice(0,12))button(list,Grimorio.ptName(x)+' · '+(x.level?x.level+'º':'truque'),()=>{d.close();castDialog(t,x)})
 }
 }
 const arms=Grimorio.weapons(t.fields?.gear,weaponMap)
 const wbox=detailsBox(out,'Armas da mochila · '+arms.length,!own.found.length)
 if(!arms.length)ui.desc(wbox,'Nenhuma arma do acervo na mochila. Adicione em Mochila → Equipamentos 2014 → Adicionar à mochila.')
 const wrow=ui.el(wbox,'div',null,'grimRow')
 for(const w of arms)if(w.dice){const b=button(wrow,w.name,()=>{d.close();weaponDialog(t,w)});b.title=w.dice.count+'d'+w.dice.sides+' '+w.type.toLowerCase()+(w.ranged?' · '+metres(w.normal)+'/'+metres(w.long):w.reach?' · alcance 3 m':'')}
 }
}
function pendingList(body){
 const list=L().casts||[]
 if(!list.length)return
 const box2=detailsBox(body,(state.gm?'Resultados para aplicar · ':'Aguardando o mestre · ')+list.length,true)
 for(const c of list){
 const row=ui.row(box2)
 ui.el(row,'span',c.caster+' · '+c.spell+(c.results?' · '+c.results.map(r=>r.name+' '+(r.heal?'+':'−')+r.value+(r.condition?' ('+r.condition.label.split(' · ').pop()+')':'')).join(', '):'')).style.flex=1
 if(state.gm){
 button(row,'Aplicar',async()=>{if(await send({action:'lendasCastApply',cast:c.id}))reopen()})
 button(row,'Descartar',async()=>{if(await send({action:'lendasCastApply',cast:c.id,discard:true}))reopen()})
 }
 }
}
const reopen=()=>{document.querySelector('dialog.studio[open]')?.close();grimoire()}

// Escolha dos alvos: área no mapa ou criaturas ao alcance.
let picking=null
function previewCells(cells){
 board.querySelectorAll('.areaPreview').forEach(el=>el.remove())
 for(const i of cells){const el=ui.el(board,'span',null,'areaPreview');positionGrid(el,i%18,Math.floor(i/18),state.ext)}
}
document.addEventListener('click',ev=>{
 if(!picking||!board.contains(ev.target))return
 ev.stopImmediatePropagation();ev.preventDefault()
 const p=coords(ev),done=picking;picking=null;modeBar.textContent=''
 done(p)
},true)
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&picking){picking=null;modeBar.textContent='';previewCells([])}})

function castDialog(t,spell,o={}){
 const ed=state.edition,base=Grimorio.profile(spell,{edition:ed}),info=caster(t,base)
 const {d,body,send:go}=box(Grimorio.ptName(spell)+(spell.level?' · '+spell.level+'º círculo':' · truque'))
 const g=ui.cols(body)
 const slot=ui.select(g,'Círculo',Grimorio.slots(spell,ed).map(n=>[String(n),n?n+'º':'Truque']),String(o.slot||spell.level))
 slot.disabled=!spell.level||ed==='3.5'
 const pool=ui.select(g,'Gastar',[])
 const manual=!info||info.none
 const mod=ui.input(g,'Atributo de conjuração (mod.)',o.mod??(info&&!info.none?info.mod:0),'number')
 const dc=ui.input(g,'CD da magia',o.dc??(info&&!info.none?info.dc:13),'number')
 const bonus=ui.input(g,'Ataque de magia',o.bonus??(info&&!info.none?info.attack:5),'number')
 for(const el of [mod,dc,bonus])el.disabled=!manual
 const mode=ui.select(g,'Rolagem do ataque',[['normal','Normal'],['adv','Vantagem'],['dis','Desvantagem']],o.mode||'normal')
 const apply=state.gm?ui.input(body,'Aplicar o resultado nos alvos','','checkbox'):null
 if(apply)apply.checked=o.apply??true
 const about=ui.desc(body,'')
 const targetsBox=ui.el(body,'div',null,'grimTargets')
 let p,center=o.center||null,cells=null,rows=[]
 function refresh(){
 const n=+slot.value
 p=Grimorio.profile(spell,{slot:n,level:info?.r?.n||t.fields?.level||1,mod:info&&!info.none?info.mod:+mod.value,edition:ed})
 mode.parentElement.hidden=p.kind!=='attack';bonus.parentElement.hidden=p.kind!=='attack';dc.parentElement.hidden=!p.save&&!p.condition?.repeat
 pool.replaceChildren(new Option(spell.level?'Sem gastar espaço':'Truque · sem gasto',''))
 for(const r of pools(t,info,n)){const op=new Option(r.name+' · '+r.left+' de '+r.max,r.key);op.disabled=!r.left;pool.add(op)}
 if(spell.level&&pool.options.length>1){const free=[...pool.options].find(x=>x.value&&!x.disabled);if(free)pool.value=free.value}
 pool.disabled=!spell.level||manual
 about.textContent=summary(p)+(info&&!info.none?' · CD '+info.dc+' · ataque '+sign(info.attack)+' ('+info.job+')':manual?' · ficha manual: informe CD e ataque':'')+(p.notes.length?' · '+p.notes.join(' '):'')
 targets()
 }
 function targets(){
 targetsBox.replaceChildren();rows=[]
 const directed=p.area&&(p.area.shape==='cone'||p.area.shape==='line')
 if(p.area){
 if(p.self&&!directed)center={x:t.x,y:t.y}
 if(!center){
 ui.desc(targetsBox,directed?'Clique no mapa para apontar a direção a partir de '+t.name+'.':'Clique no mapa para escolher o centro (até '+metres(p.rangeCells)+' de distância).')
 button(targetsBox,'Marcar no mapa',()=>{
 d.close();modeBar.textContent=Grimorio.ptName(spell)+' · clique no mapa · Esc cancela'
 picking=pt=>castDialog(t,spell,{...read(),center:pt})
 })
 return
 }
 cells=Cartography.area(center,p.area.size,state.ext,state.gm?[]:state.fog,p.area.shape,{x:t.x,y:t.y})
 previewCells(cells)
 if(!p.self&&!directed){
 const dist=Cartography.dist(t,center,state.ext)
 if(dist>p.rangeCells)ui.desc(targetsBox,'⚠ O centro está a '+metres(dist)+', além do alcance.')
 }
 button(targetsBox,'Marcar outro ponto',()=>{d.close();previewCells([]);picking=pt=>castDialog(t,spell,{...read(),center:pt})}).hidden=p.self&&!directed
 }else cells=null
 const pool=state.party.filter(x=>{
 if(cells)return cells.includes(x.x+18*x.y)
 if(p.self&&!p.touch)return x.id===t.id
 return x.id===t.id||Cartography.dist(t,x,state.ext)<=Math.max(1,p.rangeCells)&&!Cartography.obstructed(t,x,state.ext,false)
 })
 if(p.kind==='effect'&&!p.condition?.nosave){ui.desc(targetsBox,'Sem rolagem automática. A conjuração, o espaço e a concentração ficam registrados.');return}
 if(!pool.length){ui.desc(targetsBox,'Ninguém ao alcance.');return}
 ui.desc(targetsBox,p.darts?p.darts+' dardos para distribuir entre os alvos.':p.kind==='attack'?'Quantidade de ataques contra cada alvo (Raio Ardente e Rajada Mística podem repetir).':'Alvos dentro do alcance. Desmarque quem não deve ser afetado.')
 for(const x of pool){
 const r=ui.row(targetsBox)
 const dist=Cartography.dist(t,x,state.ext)
 const label=x.name+' · '+x.hp+' PV'+(x.id===t.id?' (você)':' · '+metres(dist))
 let pick
 if(p.kind==='attack'||p.darts){pick=ui.input(r,label,o.picked?.[x.id]??(x.npc&&!t.npc?1:0),'number');pick.min=0;pick.max=5}
 else{pick=ui.input(r,label,'','checkbox');pick.checked=o.picked&&x.id in o.picked?o.picked[x.id]>0:cells?x.id!==t.id||p.heal:false}
 const factor=p.heal?null:ui.select(r,'Dano',[['auto','Automático'],['1','Integral'],['0.5','Resistência'],['0','Imune'],['2','Vulnerável']],'auto')
 const adv=p.save&&ed!=='3.5'?ui.select(r,'Teste',[['normal','Normal'],['adv','Vantagem'],['dis','Desvantagem']]):null
 rows.push({x,pick,factor,adv})
 }
 }
 function read(){
 return {slot:+slot.value,mod:+mod.value,dc:+dc.value,bonus:+bonus.value,mode:mode.value,apply:apply?.checked,
 picked:Object.fromEntries(rows.map(r=>[r.x.id,r.pick.type==='checkbox'?+r.pick.checked:+r.pick.value]))}
 }
 slot.onchange=refresh;if(manual)mod.oninput=refresh
 refresh()
 ui.action(body,'Conjurar',async()=>{
 const ids=rows.flatMap(r=>Array(r.pick.type==='checkbox'?+r.pick.checked:Math.max(0,Math.min(p.darts||5,+r.pick.value||0))).fill(r.x.id))
 if(p.darts&&ids.length>p.darts)throw Error('São '+p.darts+' dardos neste círculo.')
 if(p.kind!=='effect'&&!ids.length&&rows.length)throw Error('Escolha pelo menos um alvo.')
 const ok=await go({action:'lendasCast',id:t.id,spell:spell.index,slot:+slot.value,pool:pool.value,x:center?.x,y:center?.y,targets:ids,
 mode:mode.value,mod:+mod.value,dc:+dc.value,bonus:+bonus.value,apply:apply?apply.checked:undefined,turnKey:state.turnKey,
 factors:Object.fromEntries(rows.filter(r=>r.factor).map(r=>[r.x.id,r.factor.value])),
 modes:Object.fromEntries(rows.filter(r=>r.adv).map(r=>[r.x.id,r.adv.value]))})
 if(ok)previewCells([])
 })
 d.addEventListener('close',()=>{if(!picking)previewCells([])})
}

// Ataque com arma da mochila: preenche o ataque do Combate com os dados do acervo.
function weaponDialog(t,w){
 const {body,send:go}=box(w.name)
 const legacy=state.edition==='3.5'
 let r=null;try{if(auto(t))r=Rules.calc(t.fields,t.role)}catch{}
 const str=Rules.mod(r?r.stats[0]:t.fields?.a0||10),dex=Rules.mod(r?r.stats[1]:t.fields?.a1||10)
 const g=ui.cols(body)
 const style=ui.select(g,'Uso',[['melee','Corpo a corpo'+(w.reach?' (alcance 3 m)':'')],...(w.thrown?[['thrown','Arremesso']]:[]),...(w.ranged?[['ranged','Distância']]:[])].filter((x,i,a)=>!w.ranged||x[0]==='ranged'),w.ranged?'ranged':'melee')
 const target=ui.select(g,'Alvo',state.party.filter(x=>x.id!==t.id).map(x=>[x.id,x.name+' · '+x.hp+' PV']))
 const mode=ui.select(g,'Rolagem',[['normal','Normal'],['adv','Vantagem'],['dis','Desvantagem']])
 const two=w.versatile?ui.input(body,'Duas mãos ('+w.versatile+')','','checkbox'):null
 const bonus=ui.input(g,'Bônus de ataque',0,'number'),extra=ui.input(g,'Bônus de dano',0,'number')
 const apply=state.gm?ui.input(body,'Aplicar dano no alvo','','checkbox'):null
 if(apply)apply.checked=true
 const about=ui.desc(body,'')
 function refresh(){
 const how=style.value,ranged=how!=='melee'
 const attr=w.finesse?Math.max(str,dex):ranged&&!w.thrown?dex:how==='thrown'&&!w.finesse?str:ranged?dex:str
 const base=r?(legacy?r.bab:r.prof)+(r.benefits?.attack||0)+Number(t.fields?.atkBonus||0):2
 bonus.value=base+attr;extra.value=attr
 const from=state.party.find(x=>x.id===t.id),to=state.party.find(x=>x.id===target.value)
 const normal=how==='thrown'?w.throwNormal:how==='ranged'?w.normal:w.reach?2:1,long=how==='thrown'?w.throwLong:how==='ranged'?w.long:normal
 const dist=from&&to?Cartography.dist(from,to,state.ext):0
 if(ranged&&dist>normal&&dist<=long&&!legacy)mode.value='dis'
 about.textContent=(two?.checked?w.versatile:w.dice.count+'d'+w.dice.sides)+' '+w.type.toLowerCase()+' · '+(r?'ficha automática, com proficiência: confira se o personagem é proficiente':'ficha manual: confira os bônus')+' · distância '+metres(dist)+(ranged?' · normal '+metres(normal)+', longa '+metres(long)+(dist>normal&&dist<=long?' · desvantagem por distância longa':dist>long?' · fora de alcance':''):'')+(w.finesse?' · acuidade: usa o maior entre FOR e DES':'')
 return {normal,long}
 }
 for(const el of [style,target,two].filter(Boolean))el.onchange=refresh
 refresh()
 ui.action(body,'Atacar',async()=>{
 const {long}=refresh(),how=style.value,dice=two?.checked?w.versatile.split('d').map(Number):[w.dice.count,w.dice.sides]
 const near=how==='melee'&&!w.reach
 await go({action:'attack',id:t.id,target:target.value,mode:mode.value,bonus:+bonus.value,count:dice[0],sides:dice[1],extra:+extra.value,factor:1,
 damageType:legacy?undefined:w.type,melee:how==='melee',reach:w.reach&&how==='melee',rangeCells:String(Math.max(1,long)),
 source:w.name+' · ataque '+sign(+bonus.value),apply:apply?.checked,turnKey:state.turnKey})
 })
}

// ───────────── Chefes e lendários (mestre) ─────────────
const ABILITIES=[['','Sem salvaguarda'],['0','FOR'],['1','DES'],['2','CON'],['3','INT'],['4','SAB'],['5','CAR']]
const TYPES=[['','Sem tipo'],...Object.values(Grimorio.DAMAGE)]
function actionRows(parent,list,lair){
 const holder=ui.el(parent,'div',null,'grimRows'),rows=[]
 function add(v={}){
 const box3=ui.el(holder,'div',null,'grimAction'),g=ui.cols(box3)
 const row={name:ui.input(g,'Nome',v.name||''),cost:lair?null:ui.input(g,'Custo',v.cost||1,'number'),save:ui.select(g,'Salvaguarda',ABILITIES,v.save!=null?String(v.save):''),
 dc:ui.input(g,'CD',v.dc||'','number'),formula:ui.input(g,'Dano (ex.: 2d6+8)',v.formula||''),type:ui.select(g,'Tipo',TYPES,v.type||''),half:ui.input(g,'Metade no sucesso','','checkbox'),
 desc:ui.input(box3,'Descrição',v.desc||'','area')}
 row.half.checked=!!v.half;row.desc.rows=2
 button(box3,'Retirar',()=>{box3.remove();rows.splice(rows.indexOf(row),1)})
 rows.push(row)
 }
 for(const v of list)add(v)
 button(parent,lair?'+ Ação de covil':'+ Ação lendária',()=>add())
 return ()=>rows.filter(r=>r.name.value.trim()).map(r=>({name:r.name.value,cost:r.cost?+r.cost.value:1,save:r.save.value,dc:r.dc.value?+r.dc.value:undefined,formula:r.formula.value,type:r.type.value,half:r.half.checked,desc:r.desc.value}))
}
function targetPicker(parent,x){
 if(!x.formula&&x.save==null)return ()=>[]
 const wrap=detailsBox(parent,'Alvos de '+x.name)
 const boxes=state.party.map(t=>{const c=ui.input(wrap,t.name+' · '+t.hp+' PV','','checkbox');return [t.id,c]})
 return ()=>boxes.filter(([,c])=>c.checked).map(([id])=>id)
}
function legendPanel(){
 const {d,body}=box('Chefes e lendários')
 const npcs=state.party.filter(t=>t.npc)
 if(!npcs.length){ui.desc(body,'Adicione uma criatura à mesa (Compêndio ou Escudo → Encontro rápido).');return}
 const legend=L().legend||{}
 const g=ui.cols(body)
 const who=ui.select(g,'Criatura',npcs.map(t=>[t.id,t.name+(legend[t.id]?' ★':'')]),npcs.some(t=>t.id===legendPanel.last)?legendPanel.last:(npcs.find(t=>legend[t.id])||npcs[0]).id)
 const out=ui.el(body,'div')
 const act=async data=>{if(await send(data)){d.close();legendPanel()}}
 who.onchange=draw;draw()
 function draw(){
 legendPanel.last=who.value
 out.replaceChildren()
 const t=npcs.find(x=>x.id===who.value),cfg=legend[t.id]
 if(cfg){
 const live=detailsBox(out,'Na rodada',true)
 ui.el(live,'p','Ações lendárias: '+'●'.repeat(cfg.perRound-cfg.spent)+'○'.repeat(cfg.spent)+' ('+(cfg.perRound-cfg.spent)+' de '+cfg.perRound+')'+(cfg.resist.max?' · Resistência lendária: '+(cfg.resist.max-cfg.resist.used)+' de '+cfg.resist.max+' hoje':''),'grimPool')
 if(!state.round)ui.desc(live,'Comece o combate para usar as ações. Elas voltam no começo do turno da criatura.')
 else if(state.turn===t.id)ui.desc(live,'É o turno desta criatura: as ações lendárias ficam para o fim do turno dos outros.')
 for(const [i,x] of cfg.actions.entries()){
 const r=ui.el(live,'div',null,'grimAction')
 ui.el(r,'b',x.name+(x.cost>1?' · custa '+x.cost:''))
 if(x.desc)ui.el(r,'p',x.desc,'muted')
 const pick=targetPicker(r,x)
 const b=button(r,'Usar',()=>act({action:'lendasLegendUse',target:t.id,index:i,targets:pick()}))
 b.disabled=!state.round||state.turn===t.id||cfg.spent+x.cost>cfg.perRound
 }
 if(cfg.resist.max){
 const b=button(live,'Resistência lendária',()=>act({action:'lendasLegendResist',target:t.id}))
 b.disabled=cfg.resist.used>=cfg.resist.max
 b.title=cfg.last?'Desfaz a falha em '+cfg.last.spell+' deste turno':'Usa e registra no diário'
 if(cfg.last)ui.desc(live,'Falhou em '+cfg.last.spell+' neste turno. A Resistência lendária devolve os PV da diferença e anula a condição.')
 }
 if(cfg.lair.actions.length){
 const lair=detailsBox(out,'Covil · iniciativa 20'+(L().lairDue?.round===state.round&&cfg.lair.round!==state.round?' · AGORA':''),cfg.lair.active&&!!state.round)
 if(!cfg.lair.active)ui.desc(lair,'Covil desligado. Ative abaixo quando o combate for no covil.')
 for(const [i,x] of cfg.lair.actions.entries()){
 const r=ui.el(lair,'div',null,'grimAction')
 ui.el(r,'b',x.name+(i===cfg.lair.last?' · usada na última vez':''))
 if(x.desc)ui.el(r,'p',x.desc,'muted')
 const pick=targetPicker(r,x)
 const b=button(r,'Usar no covil',()=>act({action:'lendasLair',target:t.id,index:i,targets:pick()}))
 b.disabled=!state.round||!cfg.lair.active||cfg.lair.round===state.round||i===cfg.lair.last&&cfg.lair.actions.length>1
 }
 }
 if(cfg.phases.length)ui.desc(out,'Fases: '+cfg.phases.map(p=>(p.reached?'✓ ':'')+p.label+' (≤ '+p.below+'%)').join(' · ')+' · PV '+t.hp+' de '+cfg.maxHp)
 const tools=ui.row(out)
 button(tools,'Renovar ações',()=>act({action:'lendasLegendReset',target:t.id}))
 if(cfg.resist.max)button(tools,'Novo dia: resistências',()=>act({action:'lendasLegendReset',target:t.id,what:'resist'}))
 if(cfg.phases.length)button(tools,'Recomeçar fases',()=>act({action:'lendasLegendReset',target:t.id,what:'phases'}))
 }
 const edit=detailsBox(out,cfg?'Editar':'Transformar em chefe',!cfg)
 if(t.fields?.sourceId)button(edit,'Importar do bestiário SRD',()=>act({action:'lendasLegend',target:t.id,import:true}))
 const eg=ui.cols(edit)
 const per=ui.input(eg,'Ações lendárias por rodada',cfg?.perRound??3,'number'),res=ui.input(eg,'Resistências lendárias por dia',cfg?.resist.max??0,'number'),max=ui.input(eg,'PV máximos (para as fases)',cfg?.maxHp||t.fields?.bio4||t.hp,'number')
 ui.el(edit,'h3','Ações lendárias')
 const acts=actionRows(edit,cfg?.actions||[],false)
 ui.el(edit,'h3','Fases do chefe')
 ui.desc(edit,'Quando os PV caem abaixo da porcentagem, o diário anuncia a fase. A anotação aparece só para você.')
 const phaseRows=[0,1,2].map(i=>{const r=ui.cols(edit),p=cfg?.phases[i];return [ui.input(r,'Abaixo de (%)',p?.below||[50,25,10][i],'number'),ui.input(r,'Nome da fase',p?.label||''),ui.input(r,'Anotação privada',p?.note||'')]})
 ui.el(edit,'h3','Covil')
 const lairOn=ui.input(edit,'A luta acontece no covil (ação na iniciativa 20)','','checkbox');lairOn.checked=!!cfg?.lair.active
 const lairs=actionRows(edit,cfg?.lair.actions||[],true)
 const save=ui.row(edit)
 ui.action(save,'Salvar',()=>act({action:'lendasLegend',target:t.id,perRound:+per.value,resist:+res.value,maxHp:+max.value,actions:acts(),lair:lairs(),lairActive:lairOn.checked,
 phases:phaseRows.map(([b,l,n])=>({below:+b.value,label:l.value,note:n.value})).filter(p=>p.label.trim())}))
 if(cfg)button(save,'Deixar de ser chefe',()=>{if(confirm('Apagar a configuração lendária desta criatura?'))act({action:'lendasLegend',target:t.id,remove:true})})
 // Variantes e elites
 const v=(L().variants||{})[t.id]
 const vb=detailsBox(out,v?'Variante · '+v.label:'Variante ou elite')
 ui.desc(vb,'Ajusta os PV máximos (proporcionalmente aos atuais) e a CA, e guarda os valores originais para voltar. As sugestões são da mesa, não regras oficiais. Ataques e dano das criaturas ficam nas anotações: ajuste à mão.')
 const vg=ui.cols(vb)
 const vl=ui.input(vg,'Nome',v?.label||'Elite'),vp=ui.input(vg,'PV (%)',150,'number'),va=ui.input(vg,'CA',2,'number'),vm=ui.input(vb,'Lacaio: cai com 1 de dano (1 PV)','','checkbox')
 const presets=ui.row(vb)
 for(const [n,p2,a2,m] of [['Elite',150,2,false],['Chefe solo',200,2,false],['Enfraquecida',75,-1,false],['Lacaio',100,0,true]])button(presets,n,()=>{vl.value=n;vp.value=p2;va.value=a2;vm.checked=m})
 const vr=ui.row(vb)
 ui.action(vr,v?'Trocar a variante':'Aplicar variante',()=>act({action:'lendasVariant',target:t.id,label:vl.value,hpPct:+vp.value,ac:+va.value,minion:vm.checked}))
 if(v)button(vr,'Voltar ao original',()=>act({action:'lendasVariant',target:t.id,remove:true}))
 // Tesouro do encontro
 const tb=detailsBox(out,'Tesouro do encontro')
 const tg=ui.cols(tb),gold=ui.input(tg,'Peças de ouro',100,'number'),src=ui.input(tg,'Origem',t.name)
 const heroes=state.party.filter(x=>!x.npc).map(x=>{const c=ui.input(tb,x.name,'','checkbox');c.checked=true;return [x.id,c]})
 const chest=ui.input(tb,'Tudo para o tesouro do grupo','','checkbox')
 ui.action(tb,'Dividir',()=>act({action:'lendasLoot',amount:+gold.value,source:src.value,chest:chest.checked,targets:heroes.filter(([,c])=>c.checked).map(([id])=>id)}))
 }
}

const gb=launch('Grimório',grimoire),lb=launch('Lendários',legendPanel)
gb.dataset.group='Jogo';lb.dataset.group='Mestre';lb.hidden=true
document.querySelector('#toolGroups button.active')?.click()
const baseRender=render
render=function(){
 baseRender()
 lb.hidden=!state.gm
 const due=state.gm&&L().lairDue?.round===state.round&&state.round
 lb.textContent=due?'Lendários · covil!':'Lendários'
 const waiting=(L().casts||[]).length
 gb.textContent=waiting?'Grimório · '+waiting:'Grimório'
}
})()
