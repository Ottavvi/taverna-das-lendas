'use strict'
const Rules=(()=>{
 const prestigeLib=typeof module!=='undefined'?require('./prestige'):Prestige
 const options=typeof module!=='undefined'?require('./options'):Options
 const effects=typeof module!=='undefined'?require('./benefits'):Benefits
 const modern={
 'Bárbaro':[12,0,2],'Bardo':[8,1,5,5],'Bruxo':[8,4,5,5],'Clérigo':[8,4,5,4],'Druida':[8,3,4,4],'Feiticeiro':[6,2,5,5],'Guerreiro':[10,0,2],'Ladino':[8,1,3],'Mago':[6,3,4,3],'Monge':[8,0,1],'Paladino':[10,4,5,5],'Patrulheiro':[10,0,1,4]}
 // 3.5: dado, fração do BBA, resistências boas, atributo de magia, pontos de perícia.
 const old={'Bárbaro':[12,1,'F',null,4],'Bardo':[6,.75,'RV',5,6],'Clérigo':[8,.75,'FV',4,2],'Druida':[8,.75,'FV',4,4],'Feiticeiro':[4,.5,'V',5,2],'Guerreiro':[10,1,'F',null,2],'Ladino':[6,.75,'R',null,8],'Mago':[4,.5,'V',3,2],'Monge':[8,.75,'FRV',null,4],'Paladino':[10,1,'F',4,2],'Patrulheiro':[8,1,'FR',4,6]}
 const slots='2 3 42 43 432 433 4331 4332 43331 43332 433321 433321 4333211 4333211 43332111 43332111 433321111 433331111 433332111 433332211'.split(' ')
 const tables={
 Bardo:'2 30 31 320 331 332 3320 3331 3332 33320 33331 33332 333320 433331 443332 4443320 4444331 4444432 4444443 4444444',
 Mago:'31 42 421 432 4321 4332 44321 44332 444321 444332 4444321 4444332 44444321 44444332 444444321 444444332 4444444321 4444444332 4444444433 4444444444',
 Feiticeiro:'63 64 65 663 664 6653 6664 66653 66664 666653 666664 6666653 6666664 66666653 66666664 666666653 666666664 6666666653 6666666664 6666666666',
 Druida:'31 42 421 532 5321 5332 64321 64332 644321 644332 6544321 6544332 65544321 65544332 655544321 655544332 6555544321 6555544332 6555554433 6555554444',
 Paladino:'- - - -0 -0 -1 -1 -10 -10 -11 -110 -111 -111 -2110 -2111 -2211 -2221 -3221 -3332 -3333'}
 tables['Clérigo']=tables.Druida;tables.Patrulheiro=tables.Paladino
 const mod=n=>Math.floor((n-10)/2)
 const sign=x=>x>=0?'+'+x:String(x)
 const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
 const races35={anao:[0,0,2,0,0,-2],elfo:[0,2,-2,0,0,0],gnomo:[-2,0,2,0,0,0],halfling:[-2,2,0,0,0,0],'meio-orc':[2,0,0,-2,0,-2]}
 const races14={humano:[1,1,1,1,1,1],anao:[0,0,2,0,0,0],elfo:[0,2,0,0,0,0],gnomo:[0,0,0,2,0,0],halfling:[0,2,0,0,0,0],tiefling:[0,0,0,1,0,2],draconato:[2,0,0,0,0,1],'meio-orc':[2,0,1,0,0,0],'meio-elfo':[0,0,0,0,0,2]}
 function parse(f,role){
 const lib=f.edition==='3.5'?old:modern
 const find=v=>Object.keys(lib).find(k=>norm(v)===norm(k))
 const first=find(f.baseJob||role)
 if(!first)throw Error('Selecione uma classe base compatível na aba Regras.')
 const n=Number(f.level||1),list=[]
 for(const line of String(f.otherJob||'').split(/[;,\n]+/).filter(v=>v.trim())){
 const m=line.trim().match(/^(.+?)\s*:?\s+(\d+)$/),k=m&&find(m[1])
 if(!k||+m[2]<1||list.some(x=>x.job===k)||k===first)throw Error('Use classes diferentes com nível. Exemplo: Mago 2; Ladino 1.')
 list.push({job:k,n:+m[2]})
 }
 prestigeLib.append(f,list)
 const base=n-list.reduce((n,t)=>n+t.n,0)
 if(!Number.isInteger(n)||base<1||n>20)throw Error('O nível total deve incluir pelo menos um nível na classe base e ser no máximo 20.')
 return [{job:first,n:base},...list]
 }
 function threshold(edition,n){
 return edition==='3.5'?500*n*(n-1):[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000][n-1]
 }
 const customTargets={ac:'CA',hp:'PV máximos',init:'Iniciativa',attack:'Ataques',range:'Ataques à distância'}
 function customList(raw){
 if(!raw||raw==='0')return []
 if(typeof raw!=='string'||raw.length>3900)throw Error('Pacote acima de 3900 caracteres.')
 const rows=JSON.parse(raw)
 if(!Array.isArray(rows)||rows.length>24)throw Error('Use até 24 efeitos por ficha.')
 return rows.map(({name,edition,key,value,from,until,step,enabled,job})=>{
 if(!['2024','5e','3.5'].includes(edition)||!Object.hasOwn(customTargets,key)||
 typeof name!=='string'||!name.trim()||name.length>45||typeof enabled!=='boolean'||
 typeof job!=='string'||job&&!Object.hasOwn(edition==='3.5'?old:modern,job)||
 ![value,from,until,step].every(Number.isInteger)||!value||Math.abs(value)>50||
 from<1||until>20||until<from||step<0||step>20)throw Error('Confira nome, edição, classe, ajuste e níveis do efeito.')
 return {name:name.trim(),edition,key,value,from,until,step,enabled,job}
 })
 }
 function calc(f,role){
 const third=f.edition==='3.5',rev=f.edition==='2024',lib=third?old:modern
 const classes=parse(f,role),first=classes[0].job,n=Number(f.level||1)
 const stats=Array.from({length:6},(_,i)=>Number(f['a'+i]||10))
 if(!stats.every(v=>Number.isInteger(v)&&v>=1&&v<=30))throw Error('Use atributos inteiros de 1 a 30.')
 const prestige=prestigeLib.resolve(f,classes,stats)
 const [str,dex,con,int,wis,cha]=stats.map(mod)
 let activeFeats=options.active(f)
 const feat=key=>activeFeats.includes(key)
 const race=norm(f.bio0),small=third&&['halfling','gnomo'].includes(race)
 const warnings=[],casters=[],dice=[],saves=[0,0,0],prof=third?0:2+Math.floor((n-1)/4)
 let arcane=0,hp=0,bab=0,skill=0,casterLevel=0,half=0,pact='',cast=[],spellNotes=[]
 // Origem de cada valor: lista de [descrição, parcela] cuja soma é o resultado.
 const origin={hp:[],ac:[],init:[],melee:[],range:[],saves:[[],[],[]]}
 const add=(k,label,v,keep=false)=>{if(v||keep)(Array.isArray(k)?k:origin[k]).push([label,v])}
 for(const [j,{job,n:lv}] of classes.entries()){
 const def=lib[job]||prestigeLib.db[job],hd=def[0]
 dice.push(lv+'d'+hd)
 hp+=j===0?Math.max(1,hd+con):0
 if(j===0)add('hp',job+', 1º nível: d'+hd+' cheio ('+hd+') '+sign(con)+' CON',Math.max(1,hd+con),true)
 const extra=lv-(j===0?1:0)
 hp+=extra*Math.max(1,hd/2+1+con)
 if(extra)add('hp',job+', '+extra+(extra>1?' níveis':' nível')+' × ('+(hd/2+1)+' da média do d'+hd+' '+sign(con)+' CON)',extra*Math.max(1,hd/2+1+con))
 if(third){
 bab+=Math.floor(def[1]*lv)
 for(const [i,k] of [...'FRV'].entries()){const v=def[2].includes(k)?2+Math.floor(lv/2):Math.floor(lv/3);saves[i]+=v;add(origin.saves[i],job+' '+lv+' · progressão '+(def[2].includes(k)?'boa':'fraca'),v,true)}
 skill+=(lv+(j===0?3:0))*(Math.max(1,def[4]+int)+(race==='humano'?1:0))
 if(def[3]!=null){
 const stat=stats[def[3]],bonus=mod(stat)
 const row=(tables[job]||prestigeLib.tables[job]).split(' ')[lv-1+(prestige.spells[job]||0)]
 const daily=[...row].map((v,i)=>v==='-'?0:stat<10+i?0:Number(v)+(i&&bonus>=i?1+Math.floor((bonus-i)/4):0))
 spellNotes.push(job+' · CD '+(10+bonus)+' + círculo · '+daily.map((v,i)=>i+'º: '+v).join(' / ')+(job==='Clérigo'?' · domínio separado (+1 por círculo disponível, exceto 0)':''))
 casters.push({job,daily,attr:def[3]})
 }
 }else{
 if(classes.length>1){
 const required={'Bárbaro':[[0]],Bardo:[[5]],Bruxo:[[5]],'Clérigo':[[4]],Druida:[[4]],Feiticeiro:[[5]],Guerreiro:[[0,1]],Ladino:[[1]],Mago:[[3]],Monge:[[1],[4]],Paladino:[[0],[5]],Patrulheiro:[[1],[4]]}[job]
 if(!required.every(group=>group.some(i=>stats[i]>=13)))warnings.push(job+': reveja o requisito de atributo 13 para multiclasse.')
 }
 if(['Cavaleiro Arcano','Trapaceiro Arcano'].includes(options.path(f,job,lv,first))){
 arcane+=lv;casters.push({job,attr:3})
 }
 if(job==='Bruxo'){pact=(lv>=17?4:lv>=11?3:lv===1?1:2)+' espaços de pacto · círculo '+Math.min(5,Math.ceil(lv/2))}
 else if(def[3]!=null){
 if(['Patrulheiro','Paladino'].includes(job)){if(rev||lv>=2)half+=lv}
 else casterLevel+=lv
 }
 if(def[3]!=null&&(rev||lv>=2||!['Paladino','Patrulheiro'].includes(job)))casters.push({job,attr:def[3]})
 }
 }
 const armor=Number(f.armorBase||10),cap=f.dexCap===''||f.dexCap==null?99:+f.dexCap
 const acBonus=(third?Number(f.deflection||0):0)+Number(f.acBonus||0)+Number(f.shieldBonus||0)
 const dexAc=!third&&f.heavyArmor==='1'&&cap===0&&armor>=14?0:Math.min(dex,cap)
 let ac=armor+dexAc+acBonus+Number(small)
 add('ac',armor===10?'Base sem armadura':'Armadura',armor,true)
 add('ac','DES'+(cap<99?' (limite '+sign(cap)+')':''),dexAc,true)
 add('ac','Deflexão',third?Number(f.deflection||0):0)
 add('ac','Outros bônus e itens equipados',Number(f.acBonus||0))
 add('ac','Escudo',Number(f.shieldBonus||0))
 add('ac','Tamanho Pequeno',Number(small))
 if(!third&&armor===10){
 const unique=classes.find(t=>['Bárbaro','Monge'].includes(t.job))
 if(unique){const v=Math.max(0,unique.job==='Bárbaro'?con:f.shieldBonus>0?0:wis);ac+=v;add('ac','Defesa sem armadura · '+unique.job+' ('+(unique.job==='Bárbaro'?'CON':'SAB')+')',v)}
 }
 if(third&&classes.some(t=>t.job==='Monge')&&armor===10&&!Number(f.shieldBonus)){const v=Math.max(0,wis)+Math.floor(classes.find(t=>t.job==='Monge').n/5);ac+=v;add('ac','Monge · SAB e bônus por nível',v)}
 if(third){
 prestige.saves.forEach((v,i)=>saves[i]+=v)
 const grace=classes.some(t=>t.job==='Paladino'&&t.n>=2)?Math.max(0,cha):0
 prestige.saves.forEach((v,i)=>add(origin.saves[i],'Classes de prestígio',v))
 ;[con,dex,wis].forEach((v,i)=>{
 const ft=feat(['Fortitude maior','Reflexos rápidos','Vontade de ferro'][i])?2:0
 saves[i]+=v+grace+(race==='halfling'?1:0)+ft
 add(origin.saves[i],['CON','DES','SAB'][i],v,true);add(origin.saves[i],'Graça divina (CAR)',grace);add(origin.saves[i],'Halfling',race==='halfling'?1:0);add(origin.saves[i],['Fortitude maior','Reflexos rápidos','Vontade de ferro'][i],ft)
 })
 if(casters.length)cast=casters[0].daily.slice(1)
 }else{
 const combined=casters.filter(t=>t.job!=='Bruxo').length>1
 casterLevel+=(combined?Math.floor:Math.ceil)(arcane/3)
 casterLevel+=(combined&&!rev?Math.floor:Math.ceil)(half/2)
 cast=Array.from(slots[casterLevel-1]||'',Number)
 for(const c of casters)spellNotes.push(c.job+' · CD '+(8+prof+mod(stats[c.attr]))+' · ataque '+sign(prof+mod(stats[c.attr])))
 }
 const context={classes,first,n,prof,bab,stats,casters,prestige,unarmored:ac-acBonus}
 activeFeats=activeFeats.filter(k=>!effects.check(f,k,context))
 const benefits=effects.build(f,context)
 for(const effect of customList(f.customEffects)){
 const {job,from,until,step,value,key,name}=effect
 const level=job?classes.find(t=>t.job===job)?.n||0:n
 if(!effect.enabled||effect.edition!==f.edition||level<from||level>until)continue
 const total=value*(step?1+Math.floor((level-from)/step):1)
 benefits[key]+=total
 benefits.lines.push('Regra própria · '+name+' · '+customTargets[key]+' '+sign(total)+' · '+(job||'Personagem')+' '+level)
 }
 benefits.resources.push(...prestige.resources);benefits.lines.push(...prestige.lines)
 ac+=benefits.ac+prestige.ac;hp+=benefits.hp
 add('ac','Talentos, características e regras próprias',benefits.ac);add('ac','Classes de prestígio',prestige.ac)
 add('hp','Talentos, características e regras próprias',benefits.hp)
 const jack=!third&&!rev&&classes.some(t=>t.job==='Bardo'&&t.n>=2)?Math.floor(prof/2):0,alert=feat('Alerta')?(rev?prof:5):0,improved=feat('Iniciativa aprimorada')?4:0
 const init=prestige.init+benefits.init+dex+jack+Number(f.initBonus||0)+alert+improved
 add('init','DES',dex,true);add('init','Pau para toda obra (Bardo)',jack);add('init','Alerta',alert);add('init','Iniciativa aprimorada',improved)
 add('init','Talentos, características e regras próprias',benefits.init);add('init','Classes de prestígio',prestige.init);add('init','Bônus manual',Number(f.initBonus||0))
 const base=third?bab:prof,extraAtk=benefits.attack+Number(f.atkBonus||0)+Number(small)
 const atk=Array.from({length:third?Math.max(1,Math.ceil(bab/5)):1},(_,i)=>base+extraAtk-5*i)
 for(const [k,stat,label] of [['melee',str,'FOR'],['range',dex,'DES']]){
 add(k,third?'BBA':'Proficiência',base,true);add(k,label,stat,true)
 add(k,'Talentos, características e regras próprias',benefits.attack);add(k,'Bônus manual de ataque',Number(f.atkBonus||0));add(k,'Tamanho Pequeno',Number(small))
 }
 add('range','Estilo ou bônus de distância',benefits.range)
 const hardy=feat('Robusto')?n*2:third?3*activeFeats.filter(k=>options.base(k)==='Vitalidade').length:0,dwarf=!third&&((rev&&race==='anao')||(!rev&&race==='anao da colina'))?n:0
 const fort=hardy+dwarf
 add('hp',third?'Vitalidade':'Robusto',hardy);add('hp','Resistência anã',dwarf);add('hp','Ajuste manual dos PV',Number(f.lifeBonus||0))
 const raw=hp+fort+Number(f.lifeBonus||0)
 hp=Math.max(1,raw)
 add('hp','Mínimo de 1 PV',hp-raw)
 if(!third&&feat('Conjurador de Guerra')&&(!casters.length||rev&&n<4))warnings.push('Conjurador de Guerra exige conjuração e, em 2024, nível 4.')
 if(third&&feat('Ataque Poderoso')&&stats[0]<13)warnings.push('Ataque Poderoso exige Força 13.')
 if(third)warnings.push('PV sugeridos usam o dado máximo no primeiro nível e média arredondada para cima nos demais. Ajuste para os dados da mesa.')
 return {origin,activeFeats,prestige,benefits,n,first,classes,stats,hp,ac,prof,init,dice:dice.join(' + '),saves,bab,skill,melee:atk.map(x=>sign(x+str)).join('/'),range:atk.map(x=>sign(x+dex+benefits.range)).join('/'),cast,pact,spellNotes,casters,warnings,
 xp:threshold(f.edition,n),next:n<20?threshold(f.edition,n+1):null}
 }
 function trainedSaves(result){
 const trained=new Set(modern[result.first]?.slice(1,3)||[])
 for(const i of [result.benefits.save,result.benefits.stoneSave])if(Number.isInteger(i)&&i>=0)trained.add(i)
 return [...trained]
 }
 function saveBonus(t,edition,index){
 const f=t.fields
 if(!f||f.auto!=='on'||f.edition!==edition)return null
 const result=calc(f,t.role)
 if(edition==='3.5')return result.saves[index]
 const trained=trainedSaves(result).includes(index)||Number(f['res'+index])===1
 return mod(result.stats[index])+(trained?result.prof:0)
 }
 return {customList,customTargets,trainedSaves,saveBonus,threshold,modern,old,races14,races35,calc,sign,norm,mod}
})()
if(typeof module!=='undefined')module.exports=Rules
