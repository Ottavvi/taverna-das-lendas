const assert=require('node:assert/strict')
const Rules=require('./rules')
for(const edition of ['2024','5e','3.5']){
 const effect={name:'Vigília',edition,key:'init',value:2,from:3,until:8,step:2,enabled:true,job:'Mago'}
 for(let level=1;level<=20;level++){
 const f={edition,level:String(level)}
 const calc=(e,job='Mago')=>Rules.calc({...f,customEffects:JSON.stringify(e)},job)
 const base=calc([])
 const boost=level>=3&&level<=8?2*(1+Math.floor((level-3)/2)):0
 assert.equal(calc([effect]).init,base.init+boost)
 assert.equal(calc([{...effect,enabled:false}]).init,base.init)
 assert.equal(calc([effect],'Guerreiro').init,calc([],'Guerreiro').init)
 assert.equal(calc([{...effect,edition:edition==='3.5'?'5e':'3.5'}]).init,base.init)
 for(const key of ['hp','ac'])assert.equal(calc([{...effect,key}])[key],base[key]+boost)
 assert.equal(parseInt(calc([{...effect,key:'range'}]).range),parseInt(base.range)+boost)
 assert.equal(parseInt(calc([{...effect,key:'attack'}]).melee),parseInt(base.melee)+boost)
 }
 for(const key of ['__proto__','constructor','invalid'])assert.throws(()=>Rules.customList(JSON.stringify([{...effect,key}])))
 for(const invalid of [{value:51},{step:-1},{from:0},{until:25},{job:'xyz'}])assert.throws(()=>Rules.customList(JSON.stringify([{...effect,...invalid}])))
}
console.log('Efeitos próprios · 3 edições × 20 níveis')
