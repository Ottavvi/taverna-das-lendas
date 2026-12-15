const fs=require('fs')
function patch(f,pairs){
 let s=fs.readFileSync(f,'utf8').replaceAll('\r','')
 for(const [a,b] of pairs){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(f,s)
}
patch('rounds.cjs',[
["module.exports={tick",`function track(s,c,t,a,hit){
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
module.exports={track,tick`]
])
patch('adventure.cjs',[
['if(extraEffects.costs?.length){', 'turns.track(s,c,target,a,hit)\n if(extraEffects.costs?.length){'],
["const defense=Number(target.ac)", "const defense=Number(target.ac)"],
["const info={dc:defense", "const info={dc:defense"],
["const damage=roll(situ.formula", "const damage=roll(situ.formula"],
["if(!legacy&&gm&&typeof a.damageType",`const bypass=!legacy&&a.elemental&&a.damageType&&c.fields?.auto==='on'&&require('./rules').calc(c.fields,c.role).benefits.elements?.includes(a.damageType)
 if(bypass){
 if(factor===.5)factor=1
 info.breakdown+=' · Adepto Elemental · ignora resistência'
 }
 if(!bypass&&!legacy&&gm&&typeof a.damageType`],
["const mods=turns.modifiers(c,target,a.mode,legacy?'3.5':s.edition,near)", "const mods=turns.modifiers(c,target,a.mode,legacy?'3.5':s.edition,near)"]
])
patch('studio.js',[
["const conditional=detailsBox(attack",`const elemental=third?null:ui.input(attack,'Magia elegível para Adepto Elemental','','checkbox')
 const conditional=detailsBox(attack`],
["dispatch('attack',{turnKey,", "dispatch('attack',{elemental:elemental?.checked,turnKey,"],
["const target=ui.select(top", "const target=ui.select(top"]
])
patch('test.cjs',[
["console.log('OK ·",`{
 const url='/s/'+(await gm('/rooms',{title:'Reações',edition:'2024',public:true})).id
 const source=(await gm(url,{action:'save',name:'Vento',role:'Guerreiro',hp:60,fields:{edition:'2024',level:6,auto:'on'}})).party[0]
 const defender=(await player(url,{action:'save',name:'Lua',role:'Ladino',hp:60,ac:10,fields:{edition:'2024',level:6,auto:'on',bio4:60}})).party[1]
 const init=await gm(url,{action:'begin'})
 const swing={action:'attack',id:source.id,target:defender.id,count:1,sides:4,extra:6,factor:1,apply:true,bonus:30,melee:true,turnKey:init.turnKey}
 let attack
 for(let i=0;i<10&&!attack?.pending;i++)attack=await gm(url,swing)
 assert.ok(attack.pending)
 assert.equal(attack.party[1].hp,60)
 await gm(url,{action:'next'},400)
 const input={action:'resolveReaction',id:defender.id,event:attack.pending.id,choice:'Esquiva sobrenatural'}
 const outcomes=await Promise.allSettled([player(url,input),gm(url,input)])
 assert.equal(outcomes.filter(t=>t.status==='fulfilled').length,1)
 const state=await player(url)
 assert.equal(state.party[1].hp,60-Math.floor(attack.pending.damage/2))
 assert.equal(state.party[1].reacted,true)
 await player(url,input,400)
 await gm(url,{action:'next',turnKey:init.turnKey})
 await gm(url,{action:'next',turnKey:init.turnKey},400)
}
console.log('OK ·`]
])
fs.appendFileSync('test-rounds.cjs',`
s.edition='2024'
const attack={effects:['Ataque furtivo']}
turns.track(s,rogue,enemy,attack,false)
turns.track(s,rogue,enemy,attack,true)
assert.throws(()=>turns.track(s,rogue,enemy,attack,true))
turns.next(s)
turns.track(s,rogue,enemy,attack,true)
assert.throws(()=>turns.track(s,rogue,enemy,{effects:['Assassinar · primeira rodada']},true))
console.log('Limites por turno e primeira rodada OK')
`)
