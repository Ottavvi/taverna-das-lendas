'use strict'
// Chefes e criaturas lendárias: ações lendárias por rodada, Resistência lendária,
// ações de covil na contagem 20 da iniciativa e fases do chefe por porcentagem de PV.
const crypto=require('node:crypto'),turns=require('./rounds.cjs')
const trim=(v,n=80)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n)
const text=(v,n=400)=>String(v??'').trim().slice(0,n)
function must(ok,msg='Ação reservada ao mestre'){if(!ok)throw Error(msg)}
function int(v,min,max){const n=Number(v);must(Number.isInteger(n)&&n>=min&&n<=max,'Valor fora dos limites');return n}
const ABILITY={str:0,dex:1,con:2,int:3,wis:4,cha:5}
const DAMAGE=require('./grimorio.js').DAMAGE
const initiative=t=>t.initiative??t.init??0
const secret=(s,who,line)=>s.log.push([who,line,undefined,undefined,crypto.randomUUID(),{speech:true,audience:[s.gm]}])

// Uma ação (lendária ou de covil) já limpa. Salvaguarda e dano são opcionais.
function entry(v,lair=false){
 const out={name:trim(v?.name,60),desc:text(v?.desc,500),cost:lair?1:int(v?.cost??1,1,3)}
 must(out.name,'Dê um nome a cada ação.')
 const save=v?.save===''||v?.save==null?null:int(v.save,0,5)
 if(save!=null){out.save=save;out.dc=int(v.dc,1,40);out.half=!!v.half}
 const formula=String(v?.formula??'').replace(/\s/g,'')
 if(formula){
 require('./rolling.js').roll(formula,()=>1)
 out.formula=formula.slice(0,40);out.type=Object.values(DAMAGE).includes(v.type)?v.type:''
 }
 return out
}
// Lê as ações lendárias e a Resistência lendária do bestiário SRD.
function fromBestiary(m){
 const actions=(m.legendary_actions||[]).slice(0,8).map(a=>{
 const cost=Number(String(a.name).match(/Costs (\d) Actions/i)?.[1]||1)
 const out={name:trim(String(a.name).replace(/\s*\(Costs \d Actions\)/i,''),60),desc:text(a.desc,500),cost:Math.min(3,cost)}
 if(a.dc?.dc_type){out.save=ABILITY[a.dc.dc_type.index];out.dc=a.dc.dc_value;out.half=a.dc.success_type==='half'}
 const d=a.damage?.find(x=>x.damage_dice)
 if(d){out.formula=String(d.damage_dice).replace(/\s/g,'');out.type=DAMAGE[d.damage_type?.index]||''}
 return out
 })
 const lr=(m.special_abilities||[]).find(a=>/^Legendary Resistance/i.test(a.name))
 return {actions,perRound:actions.length?3:0,resist:lr?.usage?.times||0}
}
function config(l,id){return l.legend[id]}
function maxHp(t,cfg){return cfg.maxHp||Number(t.fields?.bio4)||t.hp||1}

function act(s,a,c,gm,user,l,g){
 l.legend??={}
 const t=s.party.find(x=>x.id===a.target)
 switch(a.action){
 case 'lendasLegend':{
 must(gm);must(t,'Escolha uma criatura da mesa.')
 if(a.remove){delete l.legend[t.id];break}
 const old=l.legend[t.id]||{}
 let base={actions:(Array.isArray(a.actions)?a.actions:[]).slice(0,8).map(v=>entry(v)),perRound:int(a.perRound??3,0,5),resist:int(a.resist??0,0,5)}
 if(a.import){
 const m=g.monster(t.fields?.sourceId)
 must(m,'Esta peça não veio do bestiário SRD 2014. Preencha as ações à mão.')
 base=fromBestiary(m)
 must(base.actions.length||base.resist,m.name+' não tem ações lendárias no SRD. Preencha à mão.')
 }
 const phases=a.import?old.phases||[]:(Array.isArray(a.phases)?a.phases:[]).slice(0,5).map(p=>({below:int(p.below,1,99),label:trim(p.label,60),note:text(p.note,300),reached:!!old.phases?.find(o=>o.below===+p.below&&o.reached)})).filter(p=>p.label)
 const lairList=a.import?old.lair?.actions||[]:(Array.isArray(a.lair)?a.lair:[]).slice(0,6).map(v=>entry(v,true))
 l.legend[t.id]={perRound:base.perRound,spent:Math.min(old.spent||0,base.perRound),actions:base.actions,
 resist:{max:base.resist,used:Math.min(old.resist?.used||0,base.resist)},phases:phases.sort((x,y)=>y.below-x.below),
 lair:{active:a.import?!!old.lair?.active:!!a.lairActive,actions:lairList,last:old.lair?.last??-1,round:old.lair?.round||0},
 maxHp:int(a.maxHp??old.maxHp??maxHp(t,{}),1,9999)}
 break}
 case 'lendasLegendUse':{
 must(gm);must(t,'Criatura não encontrada.')
 const cfg=config(l,t.id);must(cfg,'Configure as ações lendárias desta criatura.')
 must(s.round,'As ações lendárias acontecem durante o combate.')
 must(s.turn!==t.id,'A criatura usa ações lendárias no fim do turno de outra criatura, não no próprio.')
 must(t.hp>0&&!turns.held(t),'A criatura está incapacitada.')
 const x=cfg.actions[int(a.index,0,7)];must(x,'Ação não encontrada.')
 must(cfg.spent+x.cost<=cfg.perRound,'Restam '+(cfg.perRound-cfg.spent)+' ação(ões) lendária(s) nesta rodada.')
 cfg.spent+=x.cost
 s.log.push([t.name,'Ação lendária · '+x.name+(x.cost>1?' (custa '+x.cost+')':'')+' · restam '+(cfg.perRound-cfg.spent)+' de '+cfg.perRound+(x.desc?' · '+x.desc.slice(0,220):'')])
 effect(s,t,x,a,g,l)
 break}
 case 'lendasLegendResist':{
 must(gm);must(t,'Criatura não encontrada.')
 const cfg=config(l,t.id);must(cfg&&cfg.resist.max,'Esta criatura não tem Resistência lendária.')
 must(cfg.resist.used<cfg.resist.max,'As Resistências lendárias de hoje acabaram.')
 cfg.resist.used++
 const last=cfg.last&&cfg.last.turnKey===s.turnKey?cfg.last:null
 let note=''
 if(last){
 if(last.diff)require('./adventure.cjs').adjust(t,last.diff)
 if(last.cond)t.conditions=(t.conditions||[]).filter(x=>x.id!==last.cond)
 note=' · passa na salvaguarda de '+last.spell+(last.diff?' · recupera '+last.diff+' PV':'')+(last.cond?' · condição anulada':'')
 }
 delete cfg.last
 s.log.push([t.name,'Resistência lendária ('+cfg.resist.used+' de '+cfg.resist.max+')'+(note||' · escolhe passar na salvaguarda que falhou')])
 break}
 case 'lendasLair':{
 must(gm);must(t,'Criatura não encontrada.')
 const cfg=config(l,t.id);must(cfg?.lair?.actions.length,'Cadastre as ações de covil desta criatura.')
 must(s.round,'As ações de covil acontecem durante o combate.')
 must(cfg.lair.round!==s.round,'O covil já agiu nesta rodada.')
 const i=int(a.index,0,5),x=cfg.lair.actions[i];must(x,'Ação não encontrada.')
 must(i!==cfg.lair.last||cfg.lair.actions.length===1,'A mesma ação de covil não pode se repetir em rodadas seguidas.')
 cfg.lair.last=i;cfg.lair.round=s.round
 if(l.lairDue?.round===s.round)delete l.lairDue
 s.log.push([t.name+' · covil','Iniciativa 20 · '+x.name+(x.desc?' · '+x.desc.slice(0,220):'')])
 effect(s,t,x,a,g,l)
 break}
 case 'lendasLegendReset':{
 must(gm);must(t,'Criatura não encontrada.')
 const cfg=config(l,t.id);must(cfg,'Criatura sem configuração.')
 if(a.what==='resist')cfg.resist.used=0
 else if(a.what==='phases')for(const p of cfg.phases)p.reached=false
 else cfg.spent=0
 break}
 case 'lendasVariant':{
 // Variantes e elites: ajuste de PV e CA guardando os valores originais para desfazer.
 must(gm);must(t,'Escolha uma criatura da mesa.')
 l.variants??={}
 const old=l.variants[t.id],f=t.fields??={}
 if(old){
 t.hp=Math.min(Number(old.bio4)||old.hp,Math.max(t.hp?1:0,Math.round(t.hp*(Number(old.bio4)||old.hp)/Math.max(1,Number(f.bio4)||1))));t.ac=old.ac;t.role=old.role;f.bio4=old.bio4
 if(l.legend?.[t.id])l.legend[t.id].maxHp=Number(old.bio4)||old.hp
 delete l.variants[t.id]
 }
 if(a.remove){secret(s,t.name,'Variante retirada · '+t.hp+' PV · CA '+t.ac);break}
 const label=trim(a.label,30);must(label,'Dê um nome à variante.')
 const pct=int(a.hpPct??100,10,400),ac=int(a.ac??0,-5,5)
 const base=Number(f.bio4)||t.hp||1
 l.variants[t.id]={hp:t.hp,bio4:f.bio4??String(base),ac:t.ac,role:t.role||'',label}
 const max=a.minion?1:Math.max(1,Math.round(base*pct/100))
 t.hp=t.hp?Math.max(1,Math.min(max,Math.round(t.hp*max/base))):0;f.bio4=String(max);t.ac=Math.max(0,t.ac+ac)
 t.role=(t.role?t.role+' · ':'')+label
 if(l.legend?.[t.id])l.legend[t.id].maxHp=max
 secret(s,t.name,'Variante '+label+' · '+t.hp+' de '+max+' PV · CA '+t.ac+(a.note?' · '+trim(a.note,120):''))
 break}
 case 'lendasLoot':{
 // Divide o tesouro em PO entre as fichas escolhidas; o resto vai para o tesouro do grupo.
 must(gm)
 const amount=int(a.amount,1,1000000)
 const heroes=(Array.isArray(a.targets)?a.targets:[]).map(id=>s.party.find(x=>x.id===id&&!x.npc)).filter(Boolean)
 must(heroes.length,'Escolha quem recebe.')
 const ext=s.ext??={},wallet=ext.wallet??={},share=a.chest?0:Math.floor(amount/heroes.length),rest=amount-share*heroes.length
 for(const h of heroes)wallet[h.id]=(wallet[h.id]||0)+share
 if(rest){wallet.chest=(wallet.chest||0)+rest;ext.chest=wallet.chest}
 s.log.push(['Tesouro',amount+' PO'+(trim(a.source,60)?' de '+trim(a.source,60):'')+(share?' · '+share+' PO para '+heroes.map(h=>h.name).join(', '):'')+(rest?' · '+rest+' PO no tesouro do grupo':'')])
 break}
 default:return require('./mapas.cjs').act(s,a,c,gm,user,l)
 }
 return true
}
// Efeito com salvaguarda e dano da ação, nos alvos escolhidos pelo mestre.
function effect(s,source,x,a,g,l){
 if(!x.formula&&x.save==null)return
 const ids=Array.isArray(a.targets)?a.targets.slice(0,12):[]
 const targets=ids.map(id=>s.party.find(p=>p.id===id)).filter(Boolean)
 if(!targets.length)return
 const legacy=s.edition==='3.5',to35=require('./grimorio.js').to35
 const e={name:x.name,formula:x.formula||'',fixed:!!x.formula&&!/d/.test(x.formula),type:x.type||'',
 save:x.save!=null?{index:legacy?to35(x.save):x.save,success:x.half?'half':'none'}:null,dc:x.dc||0}
 const {results}=g.resolve(s,source,targets,e,{show:g.show,factors:a.factors})
 for(const line of g.apply(s,results,e,e.dc,l.legend))s.log.push(line)
}

// Começo do turno de cada criatura renova as ações lendárias. A contagem 20 lembra o covil.
function afterTurn(s,before){
 const l=s.lendas
 if(!l?.legend||!s.turn||s.turn===before||!s.round)return
 const now=s.party.find(t=>t.id===s.turn)
 if(now&&l.legend[now.id])l.legend[now.id].spent=0
 const lairs=Object.entries(l.legend).filter(([id,cfg])=>cfg.lair?.active&&cfg.lair.actions.length&&s.party.some(t=>t.id===id&&t.hp>0))
 if(!lairs.length)return
 const order=[...s.party].sort((x,y)=>initiative(y)-initiative(x))
 const prev=s.party.find(t=>t.id===before)
 const p=prev?initiative(prev):Infinity,n=now?initiative(now):0
 const wrapped=!prev||order.indexOf(now)<=order.indexOf(prev)
 // Empates na contagem 20 perdem para o covil: ele age depois de quem tirou 20.
 const due=wrapped?(n<20||p>=20):(p>=20&&n<20)
 if(!due)return
 if(l.lairDue?.round===s.round)return
 l.lairDue={round:s.round,at:Date.now()}
 for(const [id,cfg] of lairs){
 const t=s.party.find(x=>x.id===id)
 secret(s,t.name+' · covil','Iniciativa 20: escolha uma ação de covil · '+cfg.lair.actions.map((x,i)=>(i+1)+') '+x.name+(i===cfg.lair.last?' (usada na rodada anterior)':'')).join(' · '))
 }
}
// Fases do chefe pela porcentagem de PV.
function phases(s){
 const l=s.lendas
 if(!l?.legend)return
 for(const [id,cfg] of Object.entries(l.legend)){
 const t=s.party.find(x=>x.id===id)
 if(!t||!cfg.phases?.length)continue
 const pct=t.hp/maxHp(t,cfg)*100
 for(const p of cfg.phases){
 if(p.reached||pct>p.below)continue
 p.reached=true
 s.log.push([t.name,'Nova fase · '+p.label])
 if(p.note)secret(s,t.name,'Fase "'+p.label+'" (abaixo de '+p.below+'% dos PV): '+p.note)
 }
 }
}
function view(l,gm){
 if(!gm)return {}
 return {legend:l.legend||{},lairDue:l.lairDue||null,variants:l.variants||{}}
}
module.exports={act,afterTurn,phases,view,fromBestiary,entry}
