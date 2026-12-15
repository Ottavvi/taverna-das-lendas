'use strict'
const Situational=(()=>{
 const db=typeof module!=='undefined'?require('./options'):Options
 function effects(f,r){
 const ed=f.edition,rev=ed==='2024',old=ed==='3.5'
 const feats=r.activeFeats,has=k=>feats.includes(k)
 const lv=job=>r.classes.find(x=>x.job===job)?.n||0
 const path=job=>db.path(f,job,lv(job),r.first)
 const result=[]
 const add=(name,hit=0,damage=0,dice='',flags={})=>result.push({name,hit,damage,dice,...flags})
 const rogue=lv('Ladino'),sneak=Math.ceil(rogue/2)+r.prestige.sneak
 if(sneak)add('Ataque furtivo',0,0,sneak+'d6')
 if(old){
 if(has('Tiro Certeiro'))add('Tiro Certeiro',1,1)
 const variants=db.json(f.variants)
 const norm=s=>String(s||'').trim().toLocaleLowerCase('pt-BR')
 const requires={'Foco em Arma Maior':['Foco em Arma'],'Especialização em Arma':['Foco em Arma'],'Especialização em Arma Maior':['Especialização em Arma','Foco em Arma Maior']}
 for(const k of feats){
 const key=db.base(k),tag=norm(variants[k])
 const values={'Foco em Arma':[1,0],'Foco em Arma Maior':[1,0],'Especialização em Arma':[0,2],'Especialização em Arma Maior':[0,2],'Crítico Aprimorado':[0,0]}
 if(!Object.hasOwn(values,key))continue
 if(!tag&&(k!==key||feats.some(x=>x!==k&&db.base(x)===key)))continue
 if(!(requires[key]||[]).every(pre=>feats.some(x=>db.base(x)===pre&&norm(variants[x])===tag)))continue
 add(key+(tag?' · '+variants[k]:''),...values[key], '',{variant:tag,group:key,doubleThreat:key==='Crítico Aprimorado'})
 }
 if(has('Ataque Poderoso')&&r.stats[0]>=13&&r.bab)add('Ataque Poderoso',0,0,'',{power:r.bab})
 if(lv('Duelista')>=5)add('Ataque preciso',0,0,Math.floor(lv('Duelista')/5)+'d6')
 if(lv('Arqueiro Arcano')){const v=Math.ceil(lv('Arqueiro Arcano')/2);add('Flecha aprimorada',v,v)}
 if(lv('Algoz')>=2)add('Destruir o bem',Math.max(0,Math.floor((r.stats[5]-10)/2)),lv('Algoz'),'',{cost:'prestsmite',attempt:true})
 }else{
 if(path('Ladino')==='Assassino'&&rev)add('Assassinar · primeira rodada',0,rogue)
 if(path('Patrulheiro')==='Caçador'&&r.benefits.groups.some(g=>g.key==='prey'&&g.selected.includes('Matador de Colossos')))add('Matador de Colossos',0,0,'1d8')
 if(path('Patrulheiro')==='Andarilho Feérico')add('Dano feérico',0,0,lv('Patrulheiro')>=11?'1d6':'1d4')
 if(path('Paladino')==='Devoção')add('Arma sagrada',Math.max(1,Math.floor((r.stats[5]-10)/2)))
 const barb=lv('Bárbaro'),rage=barb>=16?4:barb>=9?3:2
 if(barb)add('Fúria',0,rage)
 if(path('Bárbaro')==='Berserker'&&rev)add('Frenesi',0,0,rage+'d6')
 if(path('Bárbaro')==='Zelote')add('Dano divino',0,Math.floor(barb/2),'1d6')
 if(path('Guerreiro')==='Mestre de Batalha'&&r.benefits.groups.some(g=>g.key==='moves'&&g.selected.some(x=>x.startsWith('Ataque ')&&x!=='Ataque de precisão'||x==='Contra-ataque'||x==='Finta'))){
 const l=lv('Guerreiro');add('Manobra com dano',0,0,'1d'+(l>=18?12:l>=10?10:8),{cost:'superiority'})
 }
 if(r.benefits.affinity)add('Afinidade · '+r.benefits.affinity,0,Math.floor((r.stats[5]-10)/2))
 if(has('Mestre de Armas Grandes')&&(!rev||r.n>=4))add('Mestre de Armas Grandes',rev?0:-5,rev?r.prof:10)
 if(has('Atirador Aguçado')&&!rev)add('Atirador Aguçado',-5,10)
 if(has('Investida')&&(!rev||r.n>=4))add('Investida',0,rev?0:5,rev?'1d8':'')
 if(has('Duelismo'))add('Duelismo',0,2)
 if(has('Combate com Armas de Arremesso'))add('Arremesso',0,2)
 }
 return result
 }
 function resolve(f,r,request){
 const chosen=new Set(request.effects||[]),all=effects(f,r)
 let hit=0,damage=0,doubleThreat=false
 const dice=[],lines=[],costs=[],groups=new Set(),variants=new Set()
 for(const e of all)if(chosen.delete(e.name)){
 if(e.variant)variants.add(e.variant)
 if(e.group&&groups.has(e.group)||variants.size>1)throw Error('Escolha efeitos de uma única especialidade.')
 if(e.group)groups.add(e.group)
 let atk=e.hit,dmg=e.damage
 if(e.power){
 const penalty=Number(request.penalty)
 if(!Number.isInteger(penalty)||penalty<1||penalty>e.power)throw Error('Confira o limite do Ataque Poderoso.')
 atk-=penalty;dmg+=penalty*(request.twoHanded?2:1)
 }
 if(e.cost)costs.push(e)
 if(e.doubleThreat)doubleThreat=true
 if(e.dice)dice.push(e.dice)
 hit+=atk;damage+=dmg
 lines.push([e.name,atk?'ataque '+atk:'',dmg?'dano '+dmg:'',e.dice].filter(Boolean).join(' '))
 }
 if(chosen.size)throw Error('Efeito não disponível nesta ficha.')
 return {hit,damage,doubleThreat,dice,lines,costs}
 }
 function formula(count,sides,extra,applied,mult,old){
 const fixed=(extra+applied.damage)*(old?mult:1)
 const dice=applied.dice.map(x=>x.replace(/^\d+/,v=>Number(v)*(old?1:mult)))
 return [count*mult+'d'+sides,...dice].join('+')+(fixed>0?'+'+fixed:fixed||'')
 }
 function spend(f,resources,costs,hit){
 const used=db.json(f.poolSpent)
 const notes=[]
 for(const e of costs){
 const item=resources.find(x=>x.key===e.cost)
 const spent=Number(used[e.cost]||0)
 if(!item||!Number.isInteger(spent)||spent<0||spent>=item.max)throw Error('Sem usos disponíveis · '+e.name)
 if(hit||e.attempt){
 used[e.cost]=spent+1
 notes.push(e.name+' · restam '+(item.max-spent-1)+' de '+item.max)
 }
 }
 f.poolSpent=JSON.stringify(used)
 return notes
 }
 return {effects,resolve,formula,spend}
})()
if(typeof module!=='undefined')module.exports=Situational
