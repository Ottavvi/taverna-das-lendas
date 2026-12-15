'use strict'
// Regras dos livros na mesa (5.5e e 5e): exaustão por níveis, Inspiração Heroica para rolar de novo
// e Metamagia do feiticeiro gastando pontos de feitiçaria. Textos de regra resumidos em origens.js.
const crypto=require('node:crypto')
const Origens=require('./origens.js')
const {roll}=require('./rolling.js')
function must(ok,msg='Ação reservada ao mestre'){if(!ok)throw Error(msg)}
const draw=n=>crypto.randomInt(1,n+1)
const json=v=>{try{const o=JSON.parse(v||'{}');return o&&typeof o==='object'?o:{}}catch{return {}}}

// Penalidade de exaustão para um teste de d20 da ficha que rola (só 5.5e muda o número).
function penalty(s,c){
 if(!c||s.edition!=='2024')return 0
 return Origens.exhaustion('2024',c.exhaustion).penalty
}
const isD20=a=>a.action==='roll'&&(Number(a.d)===20||/^\s*[12]?d20/i.test(String(a.formula||'')))

function sorcery(c,ed){
 const f=c.fields||{}
 if(f.auto!=='on'||f.edition!==ed)return null
 const Rules=require('./rules.js'),Progression=require('./progression.js')
 const r=Rules.calc(f,c.role),item=Progression.summary(f,r).resources.find(x=>x.key==='sorcery')
 if(!item)return null
 const level=r.classes.find(x=>x.job==='Feiticeiro')?.n||0
 return {max:item.max,used:Number(json(f.poolSpent).sorcery||0),level}
}

function act(s,a,c,gm,user){
 const tok=id=>s.party.find(t=>t.id===id)
 switch(a.action){
 case 'lendasExaustao':{
  const t=tok(a.target)
  must(t,'Escolha uma ficha.')
  must(gm||t.owner===user,'Só o mestre ou o dono da ficha muda a exaustão.')
  const before=Number(t.exhaustion||0)
  const next=a.level!=null?Number(a.level):before+Number(a.delta||0)
  must(Number.isInteger(next)&&next>=0&&next<=6,'A exaustão vai de 0 a 6.')
  if(next)t.exhaustion=next;else delete t.exhaustion
  const info=Origens.exhaustion(s.edition==='2024'?'2024':'5e',next)
  s.log.push([t.name,next>before?'Exaustão sobe para '+next+' · '+info.text:next<before?(a.rest?'Descanso longo · ':'')+'Exaustão desce para '+next+(next?' · '+info.text:''):'Exaustão '+next])
  return true}
 case 'lendasRelancar':{
  // Inspiração Heroica (5.5e): gasta a inspiração e rola de novo o último d20 da ficha; vale o novo.
  must(c&&c.owner===user||gm&&c,'Escolha a sua ficha.')
  must(c.inspired,'Esta ficha não tem Inspiração Heroica.')
  const last=[...s.log].reverse().find(x=>x[5]?.actor===c.id&&x[5]?.formula&&!x[5].rerolled)
  must(last&&Date.now()-(last[5].rolledAt||0)<600000,'Role um d20 primeiro. A nova rolagem vale por 10 minutos.')
  const r=roll(last[5].formula,draw)
  last[5].rerolled=true
  delete c.inspired
  const info={actor:c.id,rolledAt:Date.now(),breakdown:'Inspiração Heroica · antes '+last[2]}
  if(last[5].dc){info.dc=last[5].dc;info.outcome=r.total>=last[5].dc?'Sucesso':'Falha'}
  s.log.push([c.name,(String(last[1]||'Rolagem').slice(0,44))+' · de novo',r.total,20,crypto.randomUUID(),{...r,...info}])
  return true}
 case 'lendasMetamagia':{
  must(c&&(c.owner===user||gm),'Escolha a sua ficha.')
  must(['2024','5e'].includes(s.edition),'Metamagia desta tela vale para 5e e 5.5e.')
  const pool=sorcery(c,s.edition)
  must(pool&&pool.level>=2,'A ficha precisa de Feiticeiro nível 2 ou mais com cálculo automático ligado.')
  const opt=Origens.METAMAGIC[s.edition].find(x=>x[0]===a.option)
  must(opt,'Escolha uma opção de Metamagia.')
  let cost=opt[1]
  if(s.edition==='5e'&&opt[0]==='Magia Gêmea'){const lv=Number(a.circle);must(Number.isInteger(lv)&&lv>=0&&lv<=9,'Informe o círculo da magia.');cost=Math.max(1,lv)}
  must(pool.max-pool.used>=cost,'Pontos de feitiçaria insuficientes ('+(pool.max-pool.used)+' de '+pool.max+').')
  const spent=json(c.fields.poolSpent);spent.sorcery=pool.used+cost;c.fields.poolSpent=JSON.stringify(spent)
  const spell=String(a.spell||'').replace(/\s+/g,' ').trim().slice(0,60)
  s.log.push([c.name,opt[0]+(spell?' em '+spell:'')+' · '+cost+' ponto'+(cost>1?'s':'')+' de feitiçaria · restam '+(pool.max-pool.used-cost)+' · '+opt[2]])
  return true}
 default:throw Error('Ação inválida')
 }
}
module.exports={act,penalty,isD20}
