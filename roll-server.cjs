const crypto=require('node:crypto')
const {roll,d20}=require('./rolling.js')
const draw=n=>crypto.randomInt(1,n+1)
function enqueue(s,name,label,r,info={}){
 const first=r.terms.find(t=>t.faces)
 s.log.push([name,label||'Rolagem',r.total,first.sides,crypto.randomUUID(),{...r,...info,rolledAt:Date.now()}])
}
function play(s,a,name,penalty=0){
 const isCmd=a.action==='chat'&&/^\/(?:r|roll)(?=\s|\d|d|$)/i.test(String(a.msg).trim())
 if(!isCmd&&a.action!=='roll')return false
 const mod=Number(a.mod||0)
 if(!Number.isInteger(mod)||Math.abs(mod)>999)throw Error('Confira o modificador')
 let expr=isCmd?String(a.msg).trim().replace(/^\/(?:roll|r)/i,''):a.formula||(a.d===20?d20(a.mode,mod-penalty):'1d'+a.d+(mod>0?'+'+mod:mod||''))
 if(penalty&&a.formula)expr=String(a.formula)+'-'+penalty
 const r=roll(expr,draw)
 const info={}
 if(a.launch&&[a.launch.x,a.launch.y].every(x=>Number.isFinite(x)&&Math.abs(x)<=1))info.launch={x:a.launch.x,y:a.launch.y}
 if(a.dc!=null&&a.dc!==''){
 const dc=Number(a.dc)
 if(!Number.isInteger(dc)||dc<1||dc>999)throw Error('CD deve ser de 1 a 999.')
 info.dc=dc;info.outcome=r.total>=dc?'Sucesso':'Falha'
 }
 if(a.breakdown&&typeof a.breakdown==='string')info.breakdown=a.breakdown.slice(0,180)
 const first=r.terms[0]
 const details=[info.breakdown,penalty?'Exaustão −'+penalty:'',first.part==='2d20kh1'?'Vantagem':first.part==='2d20kl1'?'Desvantagem':'',!info.breakdown&&mod&&!a.formula&&!isCmd?'Modificador '+(mod>0?'+':'')+mod:''].filter(Boolean)
 if(details.length)info.breakdown=details.join(' · ')
 if(a.damageFactor!=null&&!isCmd){
 const factor=Number(a.damageFactor)
 if(![0,.5,1,2].includes(factor))throw Error('Ajuste inválido')
 info.effect={factor,amount:Math.max(0,Math.floor(r.total*factor))}
 }
 enqueue(s,name,String(a.label||'').slice(0,60),r,info)
 return true
}
module.exports={play,enqueue,draw}
