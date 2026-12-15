'use strict'
// Carga e tamanho nas três edições. Os pesos dos itens estão em libras, como no SRD.
const Encumbrance=(()=>{
 const SIZES=['Minúsculo','Diminuto','Miúdo','Pequeno','Médio','Grande','Enorme','Imenso','Colossal']
 const MODERN={'Minúsculo':.5,'Diminuto':.5,'Miúdo':.5,'Pequeno':1,'Médio':1,'Grande':2,'Enorme':4,'Imenso':8,'Colossal':8}
 const BIPED=[1/8,1/4,1/2,3/4,1,2,4,8,16],QUAD=[1/4,1/2,3/4,1,1.5,3,6,12,24]
 // Carga pesada máxima da 3.5 para Força 1 a 29 (SRD).
 const HEAVY=[0,10,20,30,40,50,60,70,80,90,100,115,130,150,175,200,230,260,300,350,400,460,520,600,700,800,920,1040,1200,1400]
 const norm=v=>String(v||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()
 const kg=lb=>(Math.round(lb*0.4536*10)/10).toLocaleString('pt-BR')
 const lbs=lb=>(Math.round(lb*10)/10).toLocaleString('pt-BR')+' lb ('+kg(lb)+' kg)'
 const metres=m=>(Math.round(m*10)/10).toLocaleString('pt-BR')+' m'
 function heavy35(str){
 if(str<=0)return 0
 if(str<30)return HEAVY[str]
 return heavy35(str-10)*4
 }
 // "Pequeno" para halflings e gnomos quando o tamanho não foi escolhido.
 function sizeOf(size,species){
 if(SIZES.includes(size))return size
 return ['halfling','gnomo','pequenino','kobold','goblin'].some(k=>norm(species).includes(k))?'Pequeno':'Médio'
 }
 function speedMetres(text){
 const s=String(text||'').replace(',','.'),n=parseFloat(s)
 if(!Number.isFinite(n)||n<=0)return 9
 return /ft|p[eé]s/i.test(s)?n*0.3:n
 }
 // Deslocamento reduzido da 3.5 (20→15, 30→20, 40→30, 60→40 pés): dois terços, arredondado para cima em 5 pés.
 const reduced35=m=>{const ft=Math.round(m/0.3/5)*5;return 5*Math.ceil(ft*2/3/5)*0.3}
 function calc({edition,str,size,species,quadruped,variant,weight,speed}){
 str=Math.max(0,Math.floor(Number(str)||0));weight=Math.max(0,Number(weight)||0)
 const s=sizeOf(size,species),idx=SIZES.indexOf(s),base=speedMetres(speed)
 const out={size:s,weight,lines:[],level:'ok'}
 if(edition==='3.5'){
 const factor=(quadruped?QUAD:BIPED)[idx]
 const hv=Math.floor(heavy35(str)*factor),light=Math.floor(hv/3),medium=Math.floor(hv*2/3)
 Object.assign(out,{light,medium,heavy:hv,capacity:hv,push:hv*5})
 out.lines.push('Leve até '+lbs(light)+' · média até '+lbs(medium)+' · pesada até '+lbs(hv))
 out.lines.push('Erguer acima da cabeça '+lbs(hv)+' · tirar do chão '+lbs(hv*2)+' · empurrar ou arrastar '+lbs(hv*5))
 if(weight<=light){out.status='Carga leve';out.lines.push('Sem penalidades.')}
 else if(weight<=hv){
 const med=weight<=medium
 Object.assign(out,{status:med?'Carga média':'Carga pesada',level:'warn',maxDex:med?3:1,check:med?-3:-6,speed:reduced35(base),run:med?4:3})
 out.lines.push('DES máxima na CA +'+out.maxDex+' · penalidade de '+out.check+' em testes · deslocamento '+metres(out.speed)+' · corrida ×'+out.run)
 }else if(weight<=hv*2){Object.assign(out,{status:'Acima da carga pesada',level:'bad',speed:1.5});out.lines.push('Só consegue cambalear: 1,5 m por rodada, perde a DES na CA.')}
 else if(weight<=hv*5){Object.assign(out,{status:'Só arrastando',level:'bad',speed:0});out.lines.push('Dá para empurrar ou arrastar, não carregar.')}
 else{Object.assign(out,{status:'Pesado demais',level:'bad',speed:0});out.lines.push('Nem empurrando ou arrastando.')}
 return out
 }
 const factor=MODERN[s]
 const capacity=str*15*factor,push=capacity*2
 Object.assign(out,{capacity,push})
 out.lines.push('Capacidade '+lbs(capacity)+' · empurrar, arrastar ou erguer '+lbs(push)+(s!=='Médio'?' · tamanho '+s:''))
 if(variant&&edition==='5e'){
 const enc=str*5*factor,hv=str*10*factor
 Object.assign(out,{encumbered:enc,heavilyEncumbered:hv})
 out.lines.push('Regra variante: sobrecarregado acima de '+lbs(enc)+', muito sobrecarregado acima de '+lbs(hv))
 if(weight>capacity){Object.assign(out,{status:'Acima da capacidade',level:'bad',speed:weight<=push?1.5:0});out.lines.push(weight<=push?'Só empurrando ou arrastando: 1,5 m por rodada.':'Pesado demais para mover.')}
 else if(weight>hv){Object.assign(out,{status:'Muito sobrecarregado',level:'bad',speed:Math.max(0,base-6)});out.lines.push('Deslocamento −6 m ('+metres(out.speed)+'). Desvantagem em testes de FOR, DES e CON, ataques e salvaguardas.')}
 else if(weight>enc){Object.assign(out,{status:'Sobrecarregado',level:'warn',speed:Math.max(0,base-3)});out.lines.push('Deslocamento −3 m ('+metres(out.speed)+').')}
 else out.status='Dentro da carga'
 return out
 }
 if(weight<=capacity)out.status='Dentro da capacidade'
 else if(weight<=push){Object.assign(out,{status:'Acima da capacidade',level:'bad',speed:1.5});out.lines.push('Só empurrando ou arrastando: deslocamento de 1,5 m.')}
 else{Object.assign(out,{status:'Pesado demais',level:'bad',speed:0});out.lines.push('Acima do limite de empurrar ou arrastar.')}
 return out
 }
 return {SIZES,calc,heavy35,sizeOf,speedMetres,lbs}
})()
if(typeof module!=='undefined')module.exports=Encumbrance
