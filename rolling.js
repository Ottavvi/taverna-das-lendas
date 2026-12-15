'use strict'
const Rolling=(()=>{
 function roll(expr,draw){
 const formula=String(expr).toLowerCase().replace(/\s/g,'').replace(/−/g,'-')
 const chunks=formula.match(/[+-]?[^+-]+/g)||[]
 const bad=()=>{throw Error('Fórmula inválida. Exemplo: 2d6+1d4+3. Limite de 50 dados e 12 parcelas.')}
 if(!formula||formula.length>120||chunks.join('')!==formula||chunks.length>12)bad()
 let size=0,total=0,low=0,high=0,mean=0
 const terms=chunks.map(chunk=>{
 const sign=chunk.startsWith('-')?-1:1,part=chunk.replace(/^[+-]/,'')
 if(/^\d{1,4}$/.test(part)){
 const value=sign*Number(part);total+=value;low+=value;high+=value;mean+=value
 return {value,sign,part}
 }
 const m=part.match(/^(\d{0,2})d(4|6|8|10|12|20|100)(?:(kh|kl|dh|dl)(\d{1,2}))?$/)
 if(!m)bad()
 const count=m[1]===''?1:+m[1],sides=+m[2],mode=m[3]||'',k=+m[4]||0
 const keep=mode?(mode[0]==='d'?count-k:k):count
 size+=count
 if(size>50||count<1||keep>count||keep<1||mode&&!k)bad()
 const best=mode==='kh'||mode==='dl'
 const faces=Array.from({length:count},(_,i)=>({i,n:draw?draw(sides):1,used:false}))
 const ordered=[...faces].sort((a,b)=>best?b.n-a.n:a.n-b.n)
 for(const f of ordered.slice(0,keep))f.used=true
 const value=sign*faces.reduce((n,v)=>n+(v.used?v.n:0),0)
 total+=value;low+=sign===1?keep:-keep*sides;high+=sign===1?keep*sides:-keep
 if(count!==keep)mean=NaN
 else mean+=sign*count*(sides+1)/2
 return {sign,part,faces,value,sides,keep}
 })
 if(!size)bad()
 return {formula,total,low,high,mean:Number.isFinite(mean)?mean:null,terms}
 }
 function d20(mode,bonus){return (mode==='adv'?'2d20kh1':mode==='dis'?'2d20kl1':'1d20')+(bonus>0?'+'+bonus:bonus<0?String(bonus):'')}
 function math(r){
 return r.terms.map((t,i)=>{
 const values=t.faces?.filter(f=>f.used).map(f=>f.n)
 const part=values?values.join(' + '):t.part
 return (t.sign<0?' − ':i?' + ':'')+(values?.length>1?'('+part+')':part)
 }).join('').trim()+' = '+r.total
 }
 function fresh(before,after){
 const ids=new Set(before.map(x=>x[4]))
 return after.filter(x=>x[5]?.terms&&x[4]&&!ids.has(x[4]))
 }
 return {roll,d20,math,fresh}
})()
if(typeof module!=='undefined')module.exports=Rolling
