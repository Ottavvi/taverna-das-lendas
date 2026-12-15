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
 // Recipientes do SRD (capacidade em libras). A Bolsa Devoradora pesa sempre 15 lb, com o que tiver dentro.
 const CONTAINERS=[[/bag of holding|bolsa (devoradora|sem fundo|de carga)/,500,true],[/backpack|mochila/,30],[/chest|\bbau\b/,300],[/basket|\bcest[oa]\b/,40],[/sack|\bsaco\b/,30],[/pouch|\bbolsa\b/,6]]
 function containerFor(name){
 const n=norm(name)
 for(const [re,cap,fixed] of CONTAINERS)if(re.test(n))return {cap,fixed:!!fixed}
 return null
 }
 // Mochila em árvore: cada item pode estar dentro de um recipiente (campo "in" com o id dele).
 // Devolve o peso total carregado e as linhas na ordem de exibição, com a profundidade e o conteúdo de cada recipiente.
 function pack(items){
 const byId=new Map(items.filter(i=>i.id).map(i=>[i.id,i]))
 const parent=i=>i.in&&i.in!==i.id&&byId.get(i.in)?.cap>0?byId.get(i.in):null
 // Um item cujo recipiente leva de volta a ele mesmo (ciclo) fica solto.
 const loose=i=>{for(let p=parent(i),n=0;p;p=parent(p),n++){if(p===i||n>items.length)return true}return false}
 const children=new Map()
 for(const i of items){const p=!loose(i)&&parent(i);const k=p?p.id:'';if(!children.has(k))children.set(k,[]);children.get(k).push(i)}
 const rows=[]
 function walk(i,depth){
 const row={item:i,depth,inner:0,total:0,over:false};rows.push(row)
 for(const c of children.get(i.id)||[])row.inner+=walk(c,depth+1)
 row.total=i.weight*i.qty+(i.fixed?0:row.inner)
 row.over=i.cap>0&&row.inner>i.cap
 return row.total
 }
 let total=0
 for(const i of children.get('')||[])total+=walk(i,0)
 return {total,rows}
 }
 // Pode guardar o item "id" dentro de "target"? Não dentro de si mesmo nem de algo que está dentro dele.
 function canMove(items,id,target){
 if(!target)return true
 const byId=new Map(items.map(i=>[i.id,i])),t=byId.get(target)
 if(!t||!(t.cap>0)||target===id)return false
 for(let p=t,n=0;p&&n<=items.length;p=byId.get(p.in),n++)if(p.id===id)return false
 return true
 }
 return {SIZES,calc,heavy35,sizeOf,speedMetres,lbs,containerFor,pack,canMove}
})()
if(typeof module!=='undefined')module.exports=Encumbrance
