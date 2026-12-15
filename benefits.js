'use strict'
const Benefits=(()=>{
 const paths=typeof module!=='undefined'?require('./paths'):PathEffects
 const db=typeof module!=='undefined'?require('./options.js'):Options
 const pairs={'Acrobático':'Acrobacia|Saltar','Ágil':'Equilíbrio|Arte da Fuga','Prontidão':'Ouvir|Observar','Afinidade com Animais':'Cavalgar|Adestrar Animais','Atlético':'Escalar|Natação','Dissimulado':'Disfarces|Falsificação','Mãos Hábeis':'Prestidigitação|Usar Cordas','Diligente':'Avaliação|Decifrar Escrita','Investigador':'Obter Informação|Procurar','Aptidão Mágica':'Identificar Magia|Usar Instrumento Mágico','Negociador':'Diplomacia|Sentir Motivação','Persuasivo':'Blefar|Intimidação','Autossuficiente':'Cura|Sobrevivência','Furtivo':'Esconder-se|Furtividade','Dedos Lépidos':'Operar Mecanismo|Abrir Fechaduras'}
 const req={'Ataque Poderoso':[0,13],'Trespassar':[0,13,'Ataque Poderoso'],'Trespassar Maior':[0,13,'Trespassar',4],'Separar Aprimorado':[0,13,'Ataque Poderoso'],'Encontrão Aprimorado':[0,13,'Ataque Poderoso'],'Atropelar Aprimorado':[0,13,'Ataque Poderoso'],'Esquiva':[1,13],'Mobilidade':[1,13,'Esquiva'],'Ataque em Movimento':[1,13,'Mobilidade',4],'Especialização em Combate':[3,13],'Desarme Aprimorado':[3,13,'Especialização em Combate'],'Finta Aprimorada':[3,13,'Especialização em Combate'],'Imobilização Aprimorada':[3,13,'Especialização em Combate'],'Combater com Duas Armas':[1,15],'Combater com Duas Armas Aprimorado':[1,17,'Combater com Duas Armas',6],'Combater com Duas Armas Maior':[1,19,'Combater com Duas Armas Aprimorado',11],'Tiro Rápido':[1,13,'Tiro Certeiro'],'Tiro Múltiplo':[1,17,'Tiro Rápido',6],'Tiro Preciso Aprimorado':[1,19,'Tiro Preciso',11],'Magia Natural':[4,13],'Crítico Aprimorado':[0,0,'',8],'Foco em Arma':[0,0,'',1],'Saque Rápido':[0,0,'',1]}
 const reqs=typeof module!=='undefined'?require('./requirements'):Requirements
 const choicesEngine=typeof module!=='undefined'?require('./specialties'):Specialties
 function check(f,key,r){
 if(db.base(key)!==key&&!db.repeatable(f.edition,key))return 'Opção não repetível'
 return reqs.check(f,db.base(key),r,basic)
 }
 function basic(f,key,r,has){
 const ed=f.edition
 if(ed==='3.5'){
 const [i,n,other,bab]=req[key]||[]
 if(n&&Number(f['a'+i]||10)<n)return ['FOR','DES','CON','INT','SAB','CAR'][i]+' '+n
 if(other&&!has(other))return other
 if(bab&&r.bab<bab)return 'BBA +'+bab
 }else{
 const groups=db.categories[ed]
 if(ed==='2024'){
 if(db.split(groups.Geral).includes(key)&&r.n<4)return 'Nível 4'
 if(db.split(groups['Épico']).includes(key)&&r.n<19)return 'Nível 19'
 if(db.split(groups.Estilo).includes(key)&&!r.classes.some(t=>t.job==='Guerreiro'||['Paladino','Patrulheiro'].includes(t.job)&&t.n>=2))return 'Estilo de luta'
 }
 if(['Conjurador de Guerra','Atirador Mágico','Adepto Elemental'].includes(key)&&!r.casters.length)return 'Conjuração'
 }
 return ''
 }
 function build(f,r){
 const old=f.edition==='3.5',rev=f.edition==='2024',lines=[],resources=[],skills={},custom=db.json(f.modifiers)
 const result={ac:0,hp:0,init:0,attack:0,range:0,crit:20,passive:0,lines,resources,skills,extra:false,shield:0,save:-1}
 const add=(key,name,max,short=0)=>{if(max>0)resources.push({key,name,max,short})}
 const int=i=>Math.floor((r.stats[i]-10)/2)
 const armor=Number(f.armorBase||10)
 const choices=[]
 for(const {job,n} of r.classes){
 const path=db.path(f,job,n,r.first),selected=job===r.first?f.subclass:db.json(f.paths)[job]
 if(!selected)continue
 const label=job+' · '+selected
 if(!path){lines.push(label+' · '+(db.list(f.edition,job).includes(selected)?'libera no nível '+db.min(f.edition,job):'personalizada'));continue}
 choices.push('sub:'+job+':'+path)
 const effect=[]
 if(old&&job==='Mago')result.specialist=true
 if(old&&job==='Mago')effect.push('espaços de especialista separados por círculo')
 if(job==='Guerreiro'&&path==='Campeão'){
 result.crit=n>=15?18:19;effect.push('crítico em '+result.crit+'–20 nos ataques elegíveis')
 if(!rev&&n>=7&&!db.active(f).includes('Alerta')&&!r.classes.some(c=>c.job==='Bardo'&&c.n>=2)){result.init+=Math.ceil(r.prof/2);effect.push('iniciativa +'+result.init)}
 }
 if(path==='Cavaleiro Arcano'||path==='Trapaceiro Arcano')effect.push('conjuração por INT')
 if(job==='Feiticeiro'&&['Dracônica','Linhagem Dracônica'].includes(path)){
 result.hp+=n;effect.push('PV +'+n)
 if(armor===10){result.ac=Math.max(result.ac,(rev?int(5):3)+10+int(1)-r.unarmored);effect.push('defesa dracônica')}
 }
 if(job==='Bardo'&&path==='Dança'&&armor===10&&!Number(f.shieldBonus))result.ac=Math.max(result.ac,10+int(1)+int(5)-r.unarmored)
 if(job==='Bardo'&&path==='Valor'&&n>=6){result.extra=true;effect.push('ataque extra')}
 if(job==='Guerreiro'&&path==='Mestre de Batalha'){
 const max=n>=15?6:n>=7?5:4
 add('superiority','Superioridade · d'+(n>=18?12:n>=10?10:8),max,max);effect.push('CD '+(8+r.prof+Math.max(int(0),int(1))))
 }
 if(job==='Mago'&&path==='Abjuração'){result.shield=Math.max(0,2*n+int(3));effect.push('proteção arcana até '+result.shield+' PV')}
 if(job==='Mago'&&path==='Adivinhação'){add('portent','Presságio',n>=14?3:2);effect.push('usos de Presságio')}
 if(job==='Clérigo'&&path==='Vida')effect.push('cura elegível +2 + círculo')
 if(job==='Bruxo'&&path==='Celestial'){add('light','Luz curativa · d6',n+1);effect.push('reserva de cura')}
 if(job==='Bruxo'&&path==='Corruptor')effect.push('PV temporários ao ativar · '+Math.max(1,n+int(5)))
 if(job==='Ladino'&&path==='Assassino'&&rev)effect.push('vantagem na iniciativa · dano inicial elegível +'+n)
 if(job==='Patrulheiro'&&path==='Perseguidor das Sombras'){result.init+=int(4);effect.push('SAB na iniciativa')}
 if(job==='Guerreiro'&&path==='Guerreiro Psíquico'||job==='Ladino'&&path==='Alma de Lâmina'){
 const max=rev?2*(2+Math.floor((n-1)/4)):2*r.prof
 add('psi'+job,'Energia psíquica · d'+(n>=17?12:n>=11?10:n>=5?8:6),max,1);effect.push('energia psíquica')
 }
 lines.push(label+(effect.length?' · '+effect.join(' · '):''))
 paths.run(f,r,job,n,path,result,add)
 }
 for(const key of db.active(f)){
 const reason=check(f,key,r)
 if(reason){lines.push(key+' · exige '+reason);continue}
 choices.push(key)
 if(old){
 for(const name of db.split(pairs[key]))skills[name]=(skills[name]||0)+2
 if(key==='Reflexos de Combate')lines.push('Oportunidades adicionais · '+Math.max(0,int(1)))
 if(key==='Ataque Poderoso')lines.push('Troca por dano · até '+r.bab+' pontos de ataque')
 if(key==='Especialização em Combate')lines.push('Troca por CA · até '+Math.min(5,r.bab)+' pontos de ataque')
 if(key==='Punho Atordoante')add('stun','Punho atordoante · CD '+(10+Math.floor(r.n/2)+int(4)),Math.floor(r.n/4))
 if(key==='Conjuração em Combate')lines.push('Concentração defensiva +4')
 if(key==='Foco em Perícia'&&f.focusSkill)skills[f.focusSkill]=(skills[f.focusSkill]||0)+3
 }else{
 if(key==='Chef')add('chef','Petiscos',r.prof)
 if(key==='Líder Inspirador')lines.push('Inspiração · '+Math.max(1,r.n+(rev?Math.max(int(4),int(5)):int(5)))+' PV temporários por alvo')
 if(key==='Curandeiro')lines.push(rev?'Cura em combate · dado de vida do alvo + '+r.prof:'Cura · 1d6 + 4 + dados de vida do alvo')
 if(key==='Mestre de Armaduras Pesadas')lines.push('Redução elegível · '+(rev?r.prof:3))
 if(key==='Mestre de Armas Grandes'&&rev)lines.push('Dano adicional elegível · +'+r.prof)
 if(key==='Duelista Defensivo')lines.push('Reação elegível · CA +'+r.prof)
 if(key==='Envenenador')lines.push('Doses · '+r.prof+' · CD '+(8+r.prof+Math.max(int(1),int(3))))
 if(key==='Matador de Magos'&&rev)add('mageSlayer','Defesa mental',1,1)
 if(key==='Durável'&&rev)lines.push('Cura rápida · gastar 1 dado de vida')
 if(key==='Fortitude'&&rev)result.hp+=40
 if(key==='Recuperação'&&rev)add('recover','Recuperação heroica',1)
 if(key==='Precisão em Combate'&&rev)add('accuracy','Precisão em combate',1)
 if(key==='Afortunado')add('luck','Sorte',rev?r.prof:3)
 if(db.base(key)==='Iniciado em Magia')add('initiate'+key.slice(17),key,1)
 if(key==='Resiliente'&&/^[0-5]$/.test(f.resilient))result.save=+f.resilient
 if(!rev&&key==='Observador')result.passive=5
 if(key==='Arquearia')result.range+=2
 if(key==='Defesa'&&armor>10)result.ac++
 if(key==='Adepto Marcial')add('martial','Adepto marcial · d6',1,1)
 if(['Tocado pelas Fadas','Tocado pelas Sombras'].includes(key)){add(key+'1',key+' · 1º',1);add(key+'2',key+' · 2º',1)}
 }
 }
 for(const key of choices){
 const entry=custom[f.edition+':'+key]
 if(!entry)continue
 const source=key.startsWith('sub:')?key.split(':')[1]:entry.job
 const classLevel=source?r.classes.find(x=>x.job===source)?.n||0:r.n
 const min=Number(entry.min||1),step=Number(entry.step||0)
 if(classLevel<min){lines.push(key+' · ajuste a partir do nível '+min);continue}
 const scale=Number.isInteger(step)&&step>0?1+Math.floor((classLevel-min)/step):1
 for(const k of ['ac','hp','init','attack','range'])if(Number.isInteger(entry[k])&&Math.abs(entry[k])<=99)result[k]+=entry[k]*scale
 if(Number.isInteger(entry.uses)&&entry.uses<=99)add('custom'+key,key,entry.uses*scale,entry.short?entry.uses*scale:0)
 lines.push(key+' · ajustes da mesa × '+scale)
 }
 choicesEngine.apply(f,r,result,choices)
 return result
 }
 return {check,build,pairs}
})()
if(typeof module!=='undefined')module.exports=Benefits
