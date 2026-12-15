'use strict'
// Enigmas interativos, investigação (pistas, depoimentos e hipóteses) e viagem com acampamento.
const crypto=require('node:crypto')
const trim=(v,n=80)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n)
const text=(v,n=600)=>String(v??'').trim().slice(0,n)
function must(ok,msg='Ação reservada ao mestre'){if(!ok)throw Error(msg)}
function int(v,min,max){const n=Number(v);must(Number.isInteger(n)&&n>=min&&n<=max,'Valor fora dos limites');return n}
const norm=v=>String(v??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()

const PACES={lento:29,normal:39,rapido:48}
const TERRAIN={estrada:{factor:1,dc:19},planicie:{factor:1,dc:18},floresta:{factor:.5,dc:16},colina:{factor:.5,dc:17},montanha:{factor:.5,dc:15},pantano:{factor:.5,dc:15},deserto:{factor:.75,dc:17},neve:{factor:.5,dc:16},subterraneo:{factor:.5,dc:14},mar:{factor:1,dc:18}}

function data(l){
 l.puzzles??=[];l.clues??=[];l.hypotheses??={}
 l.travel??={supplies:{},watch:[],days:0,km:0}
 return l
}
function act(s,a,c,gm,user,l){
 data(l)
 const who=c?.name||(gm?'Mestre':user)
 switch(a.action){
 // ── Enigmas ──
 case 'lendasPuzzle':{
 must(gm)
 const KINDS=['Palavra','Combinação','Sequência de runas']
 must(KINDS.includes(a.kind),'Tipo inválido.')
 const entry={title:trim(a.title,80),prompt:text(a.prompt,800),kind:a.kind,answer:norm(a.answer).slice(0,80),reward:text(a.reward,800),hint:text(a.hint,300),
 limit:int(a.limit??0,0,20),door:a.door===''||a.door==null?null:int(a.door,0,require('./geometry.js').size(s.ext)-1)}
 must(entry.title&&entry.answer,'Dê um título e uma resposta.')
 const old=a.puzzle&&l.puzzles.find(p=>p.id===a.puzzle)
 if(old)Object.assign(old,entry)
 else{must(l.puzzles.length<40,'Limite de 40 enigmas.');l.puzzles.push({id:crypto.randomUUID(),...entry,tries:[],hintShown:false,solved:null,at:Date.now()})}
 break}
 case 'lendasPuzzleHint':{must(gm);const p=l.puzzles.find(x=>x.id===a.puzzle);must(p,'Enigma não encontrado.');p.hintShown=true;s.log.push(['Enigma',p.title+' · dica: '+p.hint]);break}
 case 'lendasPuzzleDelete':must(gm);l.puzzles=l.puzzles.filter(p=>p.id!==a.puzzle);break
 case 'lendasPuzzleTry':{
 const p=l.puzzles.find(x=>x.id===a.puzzle)
 must(p,'Enigma não encontrado.');must(!p.solved,'Este enigma já foi resolvido.')
 must(!p.limit||p.tries.length<p.limit,'As tentativas acabaram.')
 const guess=trim(a.answer,80);must(guess,'Escreva uma resposta.')
 const ok=norm(guess)===p.answer
 p.tries.push({who,guess,ok,at:Date.now()})
 if(p.tries.length>60)p.tries.shift()
 if(!ok){s.log.push(['Enigma',who+' tentou "'+guess+'" em '+p.title+' · nada acontece'+(p.limit?' · '+(p.limit-p.tries.length)+' tentativa(s) restante(s)':'')]);break}
 p.solved={who,at:Date.now()}
 let opened=''
 if(p.door!=null){
 s.ext??={};s.ext.blocks??=[]
 const b=s.ext.blocks.find(x=>x.cell===p.door)
 if(b&&b.type!=='open'){b.type='open';opened=' · uma passagem se abre'}
 }
 s.log.push(['Enigma',who+' resolveu '+p.title+'!'+opened])
 break}
 // ── Investigação ──
 case 'lendasClue':{
 must(gm)
 const KINDS=['Pista','Evidência','Depoimento','Documento']
 must(KINDS.includes(a.kind),'Tipo inválido.')
 const entry={kind:a.kind,title:trim(a.title,80),text:text(a.text,800),source:trim(a.source,60),when:trim(a.when,40),order:a.order===''||a.order==null?null:int(a.order,-9999,9999),truth:['?','verdadeira','falsa'].includes(a.truth)?a.truth:'?',revealed:!!a.revealed}
 must(entry.title,'Dê um título.')
 const old=a.clue&&l.clues.find(x=>x.id===a.clue)
 if(old){const was=old.revealed;Object.assign(old,entry);if(!was&&old.revealed)s.log.push(['Investigação','Nova '+old.kind.toLowerCase()+': '+old.title])}
 else{
 must(l.clues.length<150,'Limite de 150 pistas.')
 l.clues.push({id:crypto.randomUUID(),...entry,at:Date.now()})
 if(entry.revealed)s.log.push(['Investigação','Nova '+entry.kind.toLowerCase()+': '+entry.title])
 }
 break}
 case 'lendasClueDelete':must(gm);l.clues=l.clues.filter(x=>x.id!==a.clue);break
 case 'lendasHypothesis':{
 // Hipóteses são pessoais: só quem escreveu vê.
 const mine=l.hypotheses[user]??=[]
 if(a.remove){l.hypotheses[user]=mine.filter(h=>h.id!==a.hypothesis);break}
 const visible=new Set(l.clues.filter(x=>x.revealed||gm).map(x=>x.id))
 const entry={text:text(a.text,500),clues:(Array.isArray(a.clues)?a.clues:[]).filter(id=>visible.has(id)).slice(0,12),confidence:int(a.confidence??2,1,3)}
 must(entry.text,'Escreva a hipótese.')
 const old=a.hypothesis&&mine.find(h=>h.id===a.hypothesis)
 if(old)Object.assign(old,entry);else{must(mine.length<40,'Limite de 40 hipóteses.');mine.push({id:crypto.randomUUID(),...entry,at:Date.now()})}
 break}
 // ── Viagem e acampamento ──
 case 'lendasSupplies':{
 must(c&&(gm||c.owner===user),'Escolha um personagem seu.')
 l.travel.supplies[c.id]={food:int(a.food,0,365),water:int(a.water,0,365),hungry:l.travel.supplies[c.id]?.hungry||0,thirsty:l.travel.supplies[c.id]?.thirsty||0}
 break}
 case 'lendasTravelDay':{
 must(gm)
 must(PACES[a.pace]&&TERRAIN[a.terrain],'Ritmo ou terreno inválido.')
 const hours=int(a.hours??8,1,16),t=TERRAIN[a.terrain]
 const km=Math.round(PACES[a.pace]*t.factor*hours/8)
 l.travel.days++;l.travel.km+=km
 const travellers=s.party.filter(x=>!x.npc&&x.hp>0)
 const short=[]
 for(const p of travellers){
 const sup=l.travel.supplies[p.id]??={food:0,water:0,hungry:0,thirsty:0}
 if(sup.food>0){sup.food--;sup.hungry=0}else{sup.hungry++;short.push(p.name+' sem comida há '+sup.hungry+' dia(s)')}
 if(sup.water>0){sup.water--;sup.thirsty=0}else{sup.thirsty++;short.push(p.name+' sem água')}
 }
 const roll=crypto.randomInt(1,21),encounter=roll>=t.dc
 const names={estrada:'estrada',planicie:'planície',floresta:'floresta',colina:'colinas',montanha:'montanhas',pantano:'pântano',deserto:'deserto',neve:'neve',subterraneo:'subterrâneo',mar:'mar'}
 s.log.push(['Viagem','Dia '+l.travel.days+' · '+km+' km por '+names[a.terrain]+' em ritmo '+(a.pace==='rapido'?'rápido':a.pace)+(hours>8?' · marcha forçada de '+hours+' h: teste de CON a cada hora extra (CD 10 + horas extras) ou exaustão':'')+(a.pace==='rapido'?' · −5 na Percepção passiva':a.pace==='lento'?' · dá para avançar furtivamente':'')+(short.length?' · '+short.join(', '):'')])
 // O teste de encontro só aparece para o mestre.
 s.log.push(['Viagem','Teste de encontro: d20 = '+roll+' contra '+t.dc+(encounter?' · ENCONTRO!':' · nada acontece'),roll,20,crypto.randomUUID(),{audience:[s.gm]}])
 break}
 case 'lendasTravelReset':must(gm);l.travel.days=0;l.travel.km=0;break
 case 'lendasWatch':{
 must(gm)
 const shifts=(Array.isArray(a.shifts)?a.shifts:[]).slice(0,4).map(x=>trim(x,120))
 l.travel.watch=shifts
 if(shifts.some(Boolean))s.log.push(['Acampamento','Turnos de vigília: '+shifts.map((x,i)=>(i+1)+'º '+(x||'ninguém')).join(' · ')])
 break}
 default:return require('./grimorio.cjs').act(s,a,c,gm,user,l)
 }
 return true
}
function view(l,gm,user){
 data(l)
 return {
 puzzles:l.puzzles.map(p=>({id:p.id,title:p.title,prompt:p.prompt,kind:p.kind,limit:p.limit,left:p.limit?Math.max(0,p.limit-p.tries.length):null,
 tries:p.tries.slice(-8),solved:p.solved,hint:p.hintShown||gm?p.hint:'',hintShown:p.hintShown,reward:p.solved||gm?p.reward:'',
 answer:gm?p.answer:undefined,door:gm?p.door:undefined})),
 clues:l.clues.filter(x=>gm||x.revealed).map(x=>gm?x:{...x,truth:undefined}),
 hypotheses:l.hypotheses[user]||[],
 travel:{days:l.travel.days,km:l.travel.km,watch:l.travel.watch,supplies:l.travel.supplies}
 }
}
module.exports={act,view,PACES,TERRAIN,norm}
