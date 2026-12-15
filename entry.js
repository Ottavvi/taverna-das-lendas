'use strict'
const EntryReview=(()=>{
 const options=typeof module!=='undefined'?require('./options'):Options
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const arc='Conhecimento (arcano)',rel='Conhecimento (religião)'
 const checks={
 'Arqueiro Arcano':[6,'Tiro Certeiro|Tiro Preciso|Foco em Arma',{},1,0,'Foco compatível com o arco'],
 'Trapaceiro Arcano':[0,'',{[arc]:4,'Operar Mecanismo':7,'Arte da Fuga':7},3,0,'Tendência não leal, mão mágica e ataque furtivo de 2d6'],
 'Arquimago':[0,'Foco em Perícia|Foco em Magia',{[arc]:15,'Identificar Magia':15},7,0,'Focos em duas escolas, perícia Identificar Magia e cinco escolas com magias de 5º círculo ou superior'],
 'Assassino':[0,'',{Disfarces:4,'Esconder-se':8,Furtividade:8},0,0,'Tendência maligna e condição narrativa de ingresso'],
 'Algoz':[6,'Trespassar|Separar Aprimorado|Ataque Poderoso',{'Esconder-se':5,[rel]:2},0,0,'Tendência maligna e encontro exigido pela classe'],
 'Discípulo do Dragão':[0,'',{[arc]:8},0,0,'Linhagem elegível, idioma dracônico e magia arcana espontânea'],
 'Duelista':[6,'Esquiva|Mobilidade|Acuidade com Arma',{'Atuação':3,Acrobacia:5}],
 'Anão Defensor':[7,'Esquiva|Tolerância|Vitalidade',{},0,0,'Tendência leal'],
 'Cavaleiro Arcano':[0,'',{},3,0,'Treinamento em todas as armas marciais'],
 'Hierofante':[0,'',{[rel]:15},0,7],
 'Guardião do Conhecimento':[0,'Foco em Perícia',{},0,0,'Dois conhecimentos com 10 graduações, foco em conhecimento e sete adivinhações, uma de 3º círculo ou superior'],
 'Teurgista Místico':[0,'',{[arc]:6,[rel]:6},2,2],
 'Dançarino das Sombras':[0,'Reflexos de Combate|Esquiva|Mobilidade',{Furtividade:8,'Esconder-se':10,'Atuação':5},0,0,'Atuação em dança'],
 'Taumaturgista':[0,'Foco em Magia',{},0,0,'Escola de conjuração e acesso a aliado planar menor']}
 function review(f,r){
 if(f.edition!=='3.5'||!Object.hasOwn(checks,f.prestige))return []
 const [bab,feats,skills,arcane,divine,manual]=checks[f.prestige],missing=[]
 if(r.bab<bab)missing.push('BBA +'+bab)
 const ranks=options.json(f.ranks35)
 for(const [key,min] of Object.entries(skills))if(!(Number(ranks[key]?.[1])>=min))missing.push(key+' '+min)
 for(const feat of options.split(feats))if(!r.activeFeats.includes(feat))missing.push(feat)
 function cast(names,level,label){
 if(level&&!r.casters.some(x=>names.includes(x.job)&&x.daily.some((amount,i)=>i>=level&&amount>0)))missing.push(label+' de '+level+'º círculo')
 }
 cast(['Mago','Feiticeiro','Bardo'],arcane,'Magia arcana')
 cast(['Clérigo','Druida','Paladino','Patrulheiro'],divine,'Magia divina')
 if(f.prestige==='Anão Defensor'&&!norm(f.bio0).includes('anao'))missing.push('Anão')
 if(f.prestige==='Arqueiro Arcano'&&!norm(f.bio0).includes('elfo'))missing.push('Elfo ou meio-elfo')
 const meta=options.split(options.categories['3.5'].Metamagia),craft=options.split(options.categories['3.5']['Criar item'])
 if(f.prestige==='Hierofante'&&!r.activeFeats.some(k=>meta.includes(k)))missing.push('Um talento de metamagia')
 if(f.prestige==='Guardião do Conhecimento'&&r.activeFeats.filter(k=>meta.includes(k)||craft.includes(k)).length<3)missing.push('Três talentos de metamagia ou criação de itens')
 return [missing.length?'Pendências antes do ingresso · '+missing.join(', '):'Requisitos calculáveis atendidos',manual?'Confirme com o mestre · '+manual:''].filter(Boolean)
 }
 return {review}
})()
if(typeof module!=='undefined')module.exports=EntryReview
