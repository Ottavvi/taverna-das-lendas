const assert=require('node:assert/strict'),fs=require('node:fs')
const {roll,math,fresh}=require('./rolling')
const geometry=Function(fs.readFileSync('dice.js','utf8').split('let animation')[0]+';return geometry')()
const {play}=require('./roll-server.cjs')
for(const n of [4,6,8,10,12,20,100]){
 const g=geometry(n)
 assert.equal(g.faces.length,n===100?10:n)
 for(let i=1;i<=n;i++)assert.equal(math(roll('d'+n,()=>i)),i+' = '+i)
}
const values=[4,5,6,3,2,1]
const r=roll('4d6kh3-2d4+3',()=>values.shift())
assert.equal(math(r),'(4 + 5 + 6) − (2 + 1) + 3 = 15')
assert.equal(r.terms[0].faces[3].used,false)
for(const op of ['kh1','dl1','kl1','dh1']){
 let k=0
 assert.equal(roll('2d20'+op,()=>++k).total,['kh1','dl1'].includes(op)?2:1)
}
assert.throws(()=>roll('50d6+1d4'))
const s={log:[]}
for(const damageFactor of [0,.5,1,2]){
 play(s,{action:'roll',formula:'2d8+3',damageFactor},'Lua')
 const info=s.log.at(-1)[5]
 assert.equal(info.effect.amount,Math.floor(info.total*damageFactor))
}
assert.throws(()=>play(s,{action:'roll',formula:'d4',damageFactor:3},'Lua'))
const copy=JSON.parse(JSON.stringify(s.log))
assert.deepEqual(fresh(copy.slice(0,1),[...s.log,['mensagem']]),copy.slice(1))
assert.deepEqual(fresh(copy,s.log),[])
for(const row of copy)assert.equal(math(row[5]),math(s.log.find(x=>x[4]===row[4])[5]))
assert.deepEqual(s.log,copy)
console.log('OK · 7 dados, faces, descartes, sinais, ajustes, histórico e fila')
