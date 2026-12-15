'use strict'
const Specialties=(()=>{
 const opts=typeof module!=='undefined'?require('./options'):Options
 const elements='Ácido|Elétrico|Fogo|Frio|Veneno'
 const maneuver='Ataque de precisão|Ataque ameaçador|Ataque de distração|Ataque de empurrão|Ataque de manobra|Ataque derrubador|Ataque desarmante|Ataque estendido|Ataque provocante|Aparar|Comandar aliado|Contra-ataque|Finta|Golpe abrangente|Jogo de pés|Reagrupar'
 const match=(f,r)=>{
 const groups=[]
 for(const {job,n} of r.classes){
 const path=opts.path(f,job,n,r.first),rev=f.edition==='2024'
 if(!path||f.edition==='3.5')continue
 function choose(level,key,label,items,max=1){
 if(n<level)return
 const id=[f.edition,job,path,key].join(':')
 const allowed=opts.split(items),raw=opts.json(f.decisions)[id]
 const selected=[...new Set(Array.isArray(raw)?raw:[])].filter(x=>allowed.includes(x)).slice(0,max)
 groups.push({id,job,path,key,label,allowed,max,selected})
 }
 if(job==='Patrulheiro'&&path==='Caçador'){
 choose(3,'prey','Presa','Matador de Colossos|Destruidor de Hordas'+(rev?'':'|Exterminador de Gigantes'))
 choose(7,'defense','Defesa','Defesa contra múltiplos ataques|Escapar da horda'+(rev?'':'|Vontade de aço'))
 if(!rev){choose(11,'volley','Ataques múltiplos','Saraivada|Ataque giratório');choose(15,'superior','Defesa superior','Evasão|Esquiva sobrenatural|Contra a maré')}
 }
 if(job==='Guerreiro'&&path==='Mestre de Batalha')choose(3,'moves','Manobras',maneuver+(rev?'|Emboscada|Presença imponente|Avaliação tática|Troca de posição':''),3+2*[7,10,15].filter(l=>n>=l).length)
 if(job==='Bárbaro'&&path==='Guerreiro Totêmico')for(const level of [3,6,14])choose(level,'animal'+level,'Totem · nível '+level,'Urso|Águia|Lobo')
 if(path==='Coração Selvagem'){choose(3,'rage','Animal da fúria','Urso|Águia|Lobo');choose(6,'aspect','Aspecto','Coruja|Pantera|Salmão');choose(14,'power','Poder','Falcão|Leão|Carneiro')}
 if(job==='Feiticeiro'&&path.includes('Dracônica'))choose(rev?6:1,'element','Afinidade elemental',elements)
 if(job==='Bruxo'&&path==='Corruptor')choose(10,'resist','Resistência',elements+'|Átrofico|Radiante|Trovejante|Psíquico|Cortante|Perfurante|Contundente'+(rev?'':'|Força'))
 if(job==='Druida'&&path==='Terra')choose(3,'land','Terreno',rev?'Árido|Polar|Temperado|Tropical':'Ártico|Costa|Deserto|Floresta|Montanha|Pântano|Planície|Subterrâneo')
 if(path==='Mestre das Feras'&&rev)choose(3,'beast','Companheiro','Terra|Mar|Céu')
 if(path==='Estrelas')choose(3,'stars','Constelação','Arqueiro|Cálice|Dragão')
 if(path==='Transmutação')choose(6,'stone','Pedra','Visão no escuro|Deslocamento|Salvaguarda de Constituição|Ácido|Elétrico|Fogo|Frio|Trovejante')
 if(path==='Quatro Elementos')choose(3,'discipline','Disciplinas','Punho do ar|Chicote de água|Punhos de fogo|Onda trovejante|Moldar gelo'+(n>=6?'|Rajada de vento|Estilhaçar':'')+(n>=11?'|Voo|Bola de fogo|Forma gasosa':'')+(n>=17?'|Muralha de pedra|Muralha de fogo|Cone de frio':''),[3,6,11,17].filter(l=>n>=l).length)
 }
 return groups
 }
 const rows=['Atletismo','Acrobacia|Furtividade|Prestidigitação','','Arcanismo|História|Investigação|Natureza|Religião','Adestrar animais|Intuição|Medicina|Percepção|Sobrevivência','Atuação|Enganação|Intimidação|Persuasão']
 const skillNames=rows.flatMap(opts.split)
 function apply(f,r,b,active){
 b.skillRanks={}
 const data=opts.json(f.decisions),rev=f.edition==='2024'
 function choice(job,key,label,allowed,max=1){
 const id=[f.edition,job,key].join(':')
 const selected=[...new Set(Array.isArray(data[id])?data[id]:[])].filter(x=>allowed.includes(x)).slice(0,max)
 b.groups.push({job,key,label,id,allowed,max,selected})
 return selected
 }
 function skill(job,key,label,n,kind='grant',allowed=skillNames){
 const eligible=kind==='expert'?allowed.filter(x=>b.skillRanks[x]===1):allowed
 for(const s of choice(job,key,label,eligible,n)){
 const base=b.skillRanks[s]||0
 b.skillRanks[s]=kind==='grant'?Math.max(base,1):kind==='expert'?2:Math.min(2,base+1)
 }
 }
 
 b.groups=match(f,r);b.resistances=[]
 for(const g of b.groups){
 const txt=g.selected.join(', ')
 b.lines.push(g.label+' · '+(txt||'escolha pendente')+(g.max>1?' ('+g.selected.length+'/'+g.max+')':''))
 if(!txt)continue
 if(g.key==='resist'||g.key==='stone'&&['Ácido','Elétrico','Fogo','Frio','Trovejante'].includes(txt))b.resistances.push(txt)
 if(g.key==='stone'&&txt==='Salvaguarda de Constituição')b.stoneSave=2
 if(g.key==='element'){
 const n=r.classes.find(t=>t.job===g.job).n
 if(n>=6){b.affinity=txt;if(f.edition==='2024')b.resistances.push(txt)}
 }
 if(g.key==='beast'){
 const n=r.classes.find(t=>t.job===g.job).n
 b.lines.push('Companheiro · '+txt+' · '+(txt==='Céu'?4:5)*(n+1)+' PV · CA '+(13+r.prof))
 }
 }
 if(f.edition==='3.5'){
 const schools=[]
 for(const key of active.filter(x=>opts.base(x)==='Foco em Magia')){
 const school=choice(key,'school','Escola',opts.list('3.5','Mago').filter(x=>!schools.includes(x)))[0]
 if(school)schools.push(school)
 }
 const greater=[]
 for(const key of active.filter(x=>opts.base(x)==='Foco em Magia Maior')){
 const name=choice(key,'school','Escola aprimorada',schools.filter(x=>!greater.includes(x)))[0]
 if(name)greater.push(name)
 }
 for(const school of schools)b.lines.push(school+' · CD +'+(greater.includes(school)?2:1))
 const skills35=Object.keys(opts.json(f.ranks35))
 const chosen=[f.focusSkill]
 for(const key of active.filter(x=>opts.base(x)==='Foco em Perícia'&&x!=='Foco em Perícia')){
 const name=choice(key,'skill','Perícia cadastrada',skills35.filter(x=>!chosen.includes(x)))[0]
 if(name){chosen.push(name);b.skills[name]=(b.skills[name]||0)+3}
 }
 if(active.includes('Penetração de Magia'))b.lines.push('Contra resistência à magia · +'+(active.includes('Penetração de Magia Maior')?4:2))
 if(active.includes('Liderança'))b.lines.push('Liderança base · '+(r.n+Math.floor((r.stats[5]-10)/2)))
 if(active.some(k=>opts.base(k)==='Expulsão Adicional'))b.resources.push({key:'turnBonus',name:'Expulsão adicional',max:4*active.filter(k=>opts.base(k)==='Expulsão Adicional').length,short:0})
 if(active.includes('Aumentar Invocação'))b.lines.push('Criaturas invocadas · FOR +4 e CON +4')
 if(active.includes('Domínio de Magia'))b.lines.push('Magias dominadas · '+Math.max(0,Math.floor((r.stats[3]-10)/2)))
 return
 }
 rows.forEach((s,i)=>opts.split(s).forEach((name,j)=>b.skillRanks[name]=Number(f['p'+i+j]||0)))
 const lv=job=>r.classes.find(x=>x.job===job)?.n||0
 const trained=[]
 for(const key of active.filter(x=>opts.base(x)==='Habilidoso')){
 const available=skillNames.filter(name=>!trained.includes(name)&&!b.skillRanks[name])
 skill(key,'trained','Perícias',3,'grant',available)
 trained.push(...b.groups.at(-1).selected)
 }
 const sources=[]
 for(const key of active.filter(x=>opts.base(x)==='Iniciado em Magia')){
 const name=choice(key,'list','Lista de magia',(rev?['Clérigo','Druida','Mago']:['Bardo','Bruxo','Clérigo','Druida','Feiticeiro','Mago']).filter(x=>!sources.includes(x)))[0]
 if(name)sources.push(name)
 }
 if(active.includes('Especialista em Perícias'))skill('Especialista em Perícias','trained','Proficiência',1)
 if(opts.path(f,'Bardo',lv('Bardo'),r.first)==='Conhecimento')skill('Bardo','lore','Conhecimento',3)
 if(active.includes('Mente Afiada')&&rev)skill('Mente Afiada','keen','Estudo',1,'upgrade',opts.split(rows[3]))
 if(active.includes('Observador')&&rev)skill('Observador','watch','Sentidos',1,'upgrade',['Percepção','Intuição','Investigação'])
 if(active.includes('Perícia')&&rev)for(const x of skillNames)b.skillRanks[x]=Math.max(1,b.skillRanks[x])
 if(active.includes('Especialista em Perícias'))skill('Especialista em Perícias','expert','Especialização',1,'expert')
 if(lv('Ladino'))skill('Ladino','expert','Especialização',lv('Ladino')>=6?4:2,'expert')
 if(lv('Bardo')>=(rev?2:3))skill('Bardo','expert','Especialização',lv('Bardo')>=(rev?9:10)?4:2,'expert')
 if(rev&&lv('Patrulheiro')>=2)skill('Patrulheiro','expert','Especialização',lv('Patrulheiro')>=9?3:1,'expert')
 if(rev&&lv('Mago')>=2)skill('Mago','expert','Erudito',1,'expert',opts.split(rows[3]).concat('Medicina'))
 if(rev&&active.includes('Perícia'))skill('Perícia','expert','Especialização',1,'expert')
 b.elements=[]
 for(const key of active.filter(x=>opts.base(x)==='Adepto Elemental')){
 const chosen=choice(key,'energy','Tipo de dano',['Ácido','Elétrico','Fogo','Frio','Trovejante'].filter(x=>!b.elements.includes(x)))[0]
 if(chosen)b.elements.push(chosen)
 }
 if(active.includes('Resistência à Energia'))b.resistances.push(...choice('Resistência à Energia','energy','Resistências',['Ácido','Elétrico','Fogo','Frio','Veneno','Trovejante','Átrofico','Radiante','Psíquico','Força'],2))
 if(active.includes('Combate às Cegas'))b.lines.push('Percepção às cegas · 3 m')
 if(active.includes('Velocidade'))b.lines.push('Deslocamento adicional · 9 m')
 if(active.includes('Mobilidade')||active.includes('Veloz'))b.lines.push('Deslocamento adicional · 3 m')
 if(active.includes('Mestre de Armaduras Médias')&&Number(f.dexCap)===2&&r.stats[1]>=16)b.ac++
 if(active.includes('Visão Verdadeira'))b.lines.push('Visão verdadeira · 18 m')
 }
 function defense(f,r,type,manual){
 if(!type||f.edition==='3.5')return manual
 const resist=r.benefits.resistances.includes(type)
 if(!resist||manual===0)return manual
 return manual===2?1:.5
 }
 return {apply,match,defense,rows}
})()
if(typeof module!=='undefined')module.exports=Specialties
