'use strict'
const Progression=(()=>{
 function origin(current,previous,next,edition){
 if(edition==='2024'&&(!next.every(v=>[0,1,2].includes(v))||next.reduce((a,b)=>a+b,0)!==3))throw Error('Distribua +2 e +1 ou três bônus de +1.')
 const result=current.map((v,i)=>v-(previous[i]||0)+next[i])
 if(!result.every((v,i)=>Number.isInteger(v)&&v>=1&&v<=(edition==='2024'&&next[i]?20:30)))throw Error('Confira os atributos após a aplicação dos bônus.')
 return result
 }
 function skillCost(data){
 return Object.values(data).reduce((sum,v)=>sum+(Array.isArray(v)?Number(v[1])*(v[3]?1:2):0),0)
 }
 function summary(f,r){
 const old=f.edition==='3.5',rev=f.edition==='2024',level=job=>r.classes.find(x=>x.job===job)?.n||0
 const mod=i=>Math.floor((r.stats[i]-10)/2)
 const fighter=level('Guerreiro'),rogue=level('Ladino'),monk=level('Monge'),bard=level('Bardo'),pal=level('Paladino'),barb=level('Bárbaro'),sorc=level('Feiticeiro')
 const dex=Math.min(mod(1),f.dexCap===''||f.dexCap==null?99:Number(f.dexCap))
 const monkAC=old&&monk&&Number(f.armorBase||10)===10&&!Number(f.shieldBonus)?Math.max(0,mod(4))+Math.floor(monk/5):0
 const small=old&&['gnomo','halfling'].includes(String(f.bio0||'').trim().toLowerCase())
 const touch=r.prestige.touch+10+dex+Number(small)+monkAC+Number(f.deflection||0)
 const flat=r.ac-(barb>=2||rogue>=4||level('Assassino')>=2||level('Anão Defensor')>=2||level('Dançarino das Sombras')>=2?0:Math.max(0,dex)+r.prestige.touch)
 const resources=[...r.benefits.resources]
 function add(key,name,max,short=0){if(max>0)resources.push({key,name,max,short})}
 function spell(key,name,max,short=0){if(max>0)resources.push({key,name,max,short,spell:true})}
 if(old){
 if(barb)add('rage','Fúria',1+Math.floor(barb/4))
 if(pal>=2)add('hands','Cura pelas mãos · PV',pal*Math.max(0,mod(5)))
 if(bard)add('song','Música de bardo',bard)
 if(monk>=7)add('body','Integridade corporal · PV',2*monk)
 }else{
 if(fighter){
 add('wind','Retomar o fôlego',rev?2+Number(fighter>=4)+Number(fighter>=10):1,1)
 if(fighter>=2)add('surge','Surto de ação',fighter>=17?2:1,2)
 if(fighter>=9)add('will','Indomável',1+Number(fighter>=13)+Number(fighter>=17))
 }
 if(barb&&(rev||barb<20))add('rage','Fúria',2+[3,6,12,17].filter(n=>barb>=n).length,rev?1:0)
 if(monk>=2)add('ki',rev?'Foco':'Ki',monk,monk)
 if(sorc>=2)add('sorcery','Pontos de feitiçaria',sorc)
 if(pal)add('hands','Cura pelas mãos · PV',pal*5)
 if(bard)add('inspire','Inspiração de bardo',Math.max(1,mod(5)),bard>=5?99:0)
 }
 for(const {job,n} of r.classes){
 if(!old)add('hd'+job,job+' · d'+r.dice.split(' + ')[r.classes.findIndex(c=>c.job===job)].split('d')[1],n)
 }
 if(old){
 for(const c of r.casters)c.daily.forEach((max,i)=>{
 spell(c.job+i,c.job+' · '+i+'º',max)
 if(c.job==='Mago'&&max&&r.benefits.specialist)spell('school'+i,'Especialista · '+i+'º',1)
 if(c.job==='Clérigo'&&max&&i)spell('domain'+i,'Domínio · '+i+'º',1)
 })
 }else{
 r.cast.forEach((max,i)=>spell('slots'+(i+1),'Magias · '+(i+1)+'º',max))
 if(r.pact)spell('pactSlots','Pacto · '+r.pact.split(' · ')[1],parseInt(r.pact),4)
 }
 const extra=old?Math.max(1,Math.ceil(r.bab/5)):fighter>=20?4:fighter>=11?3:Math.max(fighter,barb,monk,pal,level('Patrulheiro'))>=5?2:1
 return {resources,touch,flat,extra:r.benefits.extra?Math.max(2,extra):extra,sneak:r.prestige.sneak+Math.ceil(rogue/2),checks:bard>=2?Math.floor(r.prof/2):0}
 }
 function restore(pool,used,edition,level,short){
 const next={...used}
 let regain=edition==='5e'?Math.max(1,Math.floor(level/2)):level
 for(const item of pool){
 const n=Number(used[item.key]||0)
 if(item.key.startsWith('hd')){
 if(!short){next[item.key]=Math.max(0,n-regain);regain-=n-next[item.key]}
 }else next[item.key]=short?Math.max(0,n-item.short):0
 }
 return next
 }
 return {origin,summary,restore,skillCost}
})()
if(typeof module!=='undefined')module.exports=Progression
