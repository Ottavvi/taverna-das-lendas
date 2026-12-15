'use strict'
const Prestige=(()=>{
 const db={
 'Arqueiro Arcano':[8,1,'FR',null,4,10],
 'Trapaceiro Arcano':[4,.5,'RV',null,4,10,'arc'],
 'Arquimago':[4,.5,'V',null,2,5,'arc'],
 'Assassino':[6,.75,'R',3,4,10],
 'Algoz':[10,1,'F',4,2,10],
 'Discípulo do Dragão':[12,.75,'FV',null,2,10],
 'Duelista':[10,1,'R',null,4,10],
 'Anão Defensor':[12,1,'FV',null,2,10],
 'Cavaleiro Arcano':[6,1,'F',null,2,10,'arc'],
 'Hierofante':[8,.5,'FV',null,2,5],
 'Guardião do Conhecimento':[4,.5,'V',null,4,10,'any'],
 'Teurgista Místico':[4,.5,'V',null,2,10,'both'],
 'Dançarino das Sombras':[8,.75,'R',null,6,10],
 'Taumaturgista':[4,.5,'V',null,2,5,'any']}
 const tables={Assassino:'-0 -1 -20 -31 -320 -331 -3320 -3331 -3332 -3333',Algoz:'-0 -1 -10 -11 -110 -111 -2110 -2111 -2211 -2221'}
 function append(f,list){
 if(f.edition!=='3.5')return
 const job=f.prestige,n=Number(f.prestigeLevel||0)
 if(!job||!n)return
 if(!Object.hasOwn(db,job)||!Number.isInteger(n)||n<1||n>db[job][5])throw Error('Confira a classe de prestígio e seu limite de níveis.')
 list.push({job,n,prestige:true})
 }
 function resolve(f,classes,stats){
 const entry=classes.find(x=>x.prestige),state={spells:{},ac:0,touch:0,init:0,saves:[0,0,0],sneak:0,resources:[],lines:[]}
 if(!entry)return state
 const {job,n}=entry,mode=db[job][6],amount=n-Number(job==='Cavaleiro Arcano')
 const line=s=>state.lines.push(job+' '+n+' · '+s)
 function add(key,name,max){if(max>0)state.resources.push({key:'prest'+key,name,max,short:0})}
 const advance=(type,selected)=>{
 const available=classes.filter(x=>!x.prestige&&((type!=='div'&&['Bardo','Mago','Feiticeiro'].includes(x.job))||(type!=='arc'&&['Clérigo','Druida','Paladino','Patrulheiro'].includes(x.job))))
 const target=available.find(x=>x.job===selected)||available[0]
 if(target){state.spells[target.job]=amount;line(target.job+' · espaços como nível '+(target.n+amount))}
 else line('Escolha uma classe conjuradora compatível para avançar.')
 }
 if(mode==='arc'||mode==='both'||mode==='any')advance(mode==='both'?'arc':mode,f.arcJob)
 if(mode==='both')advance('div',f.divJob)
 const mod=i=>Math.floor((stats[i]-10)/2)
 switch(job){
 case 'Arqueiro Arcano':
 line('Bônus em flechas elegíveis +'+Math.ceil(n/2))
 if(n>=4)add('seek','Flecha perseguidora',1)
 if(n>=6)add('phase','Flecha de fase',1)
 if(n>=8)add('hail','Chuva de flechas',1)
 break
 case 'Trapaceiro Arcano':
 state.sneak=Math.floor(n/2);add('hand','Prestidigitação à distância',Math.ceil(n/4));add('imp','Ataque furtivo improvisado',n>=7?2:n>=3?1:0);break
 case 'Arquimago':line(n+' escolhas de alta magia · registre os espaços sacrificados');break
 case 'Assassino':state.sneak=Math.ceil(n/2);line('Ataque mortal CD '+(10+n+mod(3))+' · contra veneno +'+Math.floor(n/2));break
 case 'Algoz':
 if(n>=2)state.saves.fill(Math.max(0,mod(5)))
 state.sneak=Math.floor((n-1)/3)
 add('smite','Destruir o bem',n>=10?3:n>=5?2:n>=2?1:0)
 if(n>=3)add('undead','Comandar mortos-vivos',3+mod(5))
 break
 case 'Discípulo do Dragão':{
 state.ac=1+Math.floor((n-1)/3)
 const boosts=[n>=10?8:n>=4?4:n>=2?2:0,0,n>=6?2:0,n>=8?2:0,0,n>=10?2:0]
 boosts.forEach((v,i)=>stats[i]+=v)
 line('Armadura natural +'+state.ac+' · atributos efetivos '+stats.join(' / ')+' · espaços bônus a distribuir '+[1,2,2,3,4,5,5,6,7,7][n-1])
 if(n>=3)add('breath','Sopro · '+(n>=10?6:n>=7?4:2)+'d8 · CD '+(10+n+mod(2)),1)
 break}
 case 'Duelista':
 state.init=n>=8?4:n>=2?2:0
 if(Number(f.armorBase||10)===10&&!Number(f.shieldBonus)&&f.duelReady==='sim'){
 state.touch=state.ac=Math.min(n,Math.max(0,mod(3)))
 if(n>=4)state.saves[1]=2
 }
 line('Iniciativa +'+state.init+' · ataque preciso '+Math.floor(n/5)+'d6');break
 case 'Anão Defensor':
 state.touch=state.ac=Math.ceil(n/3);add('stance','Postura defensiva',Math.ceil(n/2));line('Esquiva +'+state.ac+' · redução de dano '+(n>=10?6:n>=6?3:0));break
 case 'Cavaleiro Arcano':line('Um talento bônus de guerreiro');break
 case 'Hierofante':line(n+' habilidades especiais · nível de conjurador divino +'+n+' sem novos espaços');break
 case 'Guardião do Conhecimento':line(Math.ceil(n/2)+' segredos · conhecimento +'+(n+mod(3)));break
 case 'Dançarino das Sombras':
 if(n>=3)add('illusion','Ilusão sombria',1)
 if(n>=4)add('jump','Salto pelas sombras · pés',20*2**Math.floor((n-4)/2))
 if(n>=5)add('roll','Rolamento defensivo',1)
 break
 case 'Taumaturgista':line(['Aliado aprimorado','Aumentar invocação','Invocação estendida','Conjuração contingente','Companheiro planar'].slice(0,n).join(' · '));break
 }
 return state
 }
 return {db,tables,append,resolve}
})()
if(typeof module!=='undefined')module.exports=Prestige
