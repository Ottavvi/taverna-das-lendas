'use strict'
const PathEffects=(()=>{
 const levels={
 'Bárbaro':[3,6,10,14],Bardo:[3,6,14],Bruxo:[1,6,10,14],'Clérigo':[1,2,6,8,17],Druida:[2,6,10,14],Feiticeiro:[1,6,14,18],Guerreiro:[3,7,10,15,18],Ladino:[3,9,13,17],Mago:[2,6,10,14],Monge:[3,6,11,17],Paladino:[3,7,15,20],Patrulheiro:[3,7,11,15]}
 function run(f,r,job,n,path,b,add){
 const rev=f.edition==='2024'
 if(f.edition==='3.5')return
 const mod=i=>Math.floor((r.stats[i]-10)/2),cha=mod(5),wis=mod(4),int=mod(3)
 const dc=i=>8+r.prof+mod(i),radius=n>=18?30:10
 const marks=rev&&job==='Clérigo'?[3,6,17]:levels[job].map(x=>rev?Math.max(3,x):x)
 const next=marks.find(x=>x>n)
 const out=['Marcos · '+marks.filter(x=>x<=n).join(', ')+(next?' · próximo '+next:'')]
 const note=(min,s)=>{if(n>=min)out.push(s)}
 const pool=(min,name,amount=1,short=0)=>{if(n>=min)add('path'+job+name,name,Math.max(1,amount),short)}
 
 const die=n>=15?12:n>=10?10:n>=5?8:6
 const inspiration='d'+die
 const martial='d'+(rev?(n>=17?12:n>=11?10:n>=5?8:6):(n>=17?10:n>=11?8:n>=5?6:4))
 const rage=n>=16?4:n>=9?3:2
 switch(job){
 case 'Bárbaro':
 if(path==='Berserker'){
 note(3,rev?'Frenesi elegível · '+rage+'d6':'Frenesi · ataque adicional enquanto ativo')
 note(6,'Fúria ativa · imunidade a medo e encanto')
 if(rev)pool(14,'Presença intimidadora')
 note(rev?14:10,'Intimidação CD '+dc(rev?0:5))
 }
 if(path==='Guerreiro Totêmico'||path==='Coração Selvagem'){note(3,'Escolha o animal ao aplicar os benefícios de fúria');note(6,'Aspecto animal');note(10,'Comunhão com a natureza');note(14,'Poder animal superior')}
 if(path==='Árvore do Mundo'){note(3,'Ao entrar em fúria · '+n+' PV temporários para si e '+rage+'d6 para aliado no início do turno');note(6,'Galhos · CD '+dc(0));note(10,'Alcance elegível +10 pés')}
 if(path==='Zelote'){note(3,'Dano divino · 1d6 + '+Math.floor(n/2));pool(3,'Vitalidade · d12',n>=17?7:n>=12?6:n>=6?5:4);pool(10,'Presença zelosa')}
 break
 case 'Bardo':
 if(path==='Conhecimento'){note(3,'Palavras de corte · −1'+inspiration);note(6,'Duas escolhas de magia');note(14,'Inspiração pessoal · 1'+inspiration)}
 if(path==='Valor'){note(3,'Inspiração de combate · 1'+inspiration);note(14,'Magia de batalha · ataque condicional')}
 if(path==='Dança'){note(3,'Golpe de dança · 1'+inspiration+' + DES');note(6,'Iniciativa em grupo · +1'+inspiration);note(14,'Evasão em grupo')}
 if(path==='Glamour'){note(3,'Manto · até '+Math.max(1,cha)+' alvos, '+(rev?'2 × resultado de 1'+inspiration:'inspiração'));pool(6,'Manto da majestade');pool(14,'Majestade inquebrável')}
 break
 case 'Bruxo':
 if(path==='Arquifada'){
 if(rev)pool(3,'Passos feéricos',cha)
 else pool(1,'Presença feérica',1,1)
 note(1,'Efeito feérico CD '+dc(5));if(!rev)pool(6,'Fuga nebulosa',1,1);note(10,'Imune a encanto')
 }
 if(path==='Corruptor'){pool(6,'Sorte do corruptor · d10',rev?cha:1,rev?0:1);note(10,'Escolha resistência ao terminar o descanso');pool(14,'Travessia infernal')}
 if(path==='Grande Antigo'){note(1,'Telepatia · '+(rev?30*n:30)+' pés');pool(6,'Proteção entrópica',1,1);note(10,'Resistência psíquica')}
 if(path==='Celestial'){note(3,'Até '+Math.max(1,cha)+' dados de cura por ativação');note(6,'Resistência radiante');note(10,'PV temporários · '+Math.max(0,n+cha)+' pessoais e '+Math.max(0,Math.floor(n/2)+cha)+' por aliado');pool(14,'Luz vingadora')}
 break
 case 'Clérigo':
 note(1,'CD de domínio '+dc(4))
 if(path==='Vida')note(2,'Preservar vida · distribuir até '+5*n+' PV')
 if(path==='Guerra')pool(1,'Sacerdote de guerra',wis,rev?99:0)
 if(path==='Luz'){pool(1,'Clarão protetor',wis,rev&&n>=6?99:0);note(2,'Radiação · 2d10 + '+n)}
 if(path==='Tempestade')pool(1,'Ira da tempestade · 2d8',wis)
 if(path==='Conhecimento')note(2,'Conhecimento temporário · 10 minutos')
 if(path==='Natureza')note(2,'Canalizar · animais e plantas em 30 pés')
 if(path==='Enganação')note(2,'Duplicidade · até '+(n>=17&&!rev?4:1)+' ilusões')
 if(!rev&&!['Conhecimento','Luz'].includes(path))note(8,'Golpe divino elegível · '+(n>=14?2:1)+'d8')
 break
 case 'Druida':
 if(path==='Lua'){note(2,'Forma · ND máximo '+Math.max(1,Math.floor(n/3)));if(rev)note(3,'Forma · '+3*n+' PV temporários e CA alternativa '+(13+wis))}
 if(path==='Terra'){pool(rev?10:2,'Recuperação natural');note(rev?10:2,'Recuperação · até '+Math.ceil(n/2)+' círculos, máximo 5 por espaço')}
 if(path==='Mar'){note(3,'Ira do mar · '+Math.max(1,wis)+'d6 · CD '+dc(4));note(10,'Voo na emanação')}
 if(path==='Estrelas'){pool(3,'Raio guiador',wis);pool(6,'Presságio cósmico · d6',wis);note(3,'Arqueiro · '+(n>=10?2:1)+'d8 + SAB')}
 break
 case 'Feiticeiro':
 if(path==='Magia Selvagem'){pool(1,'Marés do caos');note(6,'Dobrar a sorte · 1d4 por '+(rev?1:2)+' ponto(s)')}
 if(path==='Aberrante'){note(3,'Telepatia · '+n+' minutos');note(6,'Resistência psíquica');pool(18,'Implosão')}
 if(path==='Mecânica'){pool(3,'Restaurar equilíbrio',cha);note(6,'Bastião · até 5d8');pool(14,'Transe da ordem');pool(18,'Cavalaria mecânica')}
 if(path.includes('Dracônica')){note(6,'Afinidade · ajuste de dano '+cha);if(rev)pool(14,'Asas dracônicas')}
 break
 case 'Guerreiro':
 if(path==='Mestre de Batalha')note(3,'Manobras conhecidas · '+(3+2*[7,10,15].filter(v=>n>=v).length))
 if(path==='Campeão')note(18,'Sobrevivente · recuperação condicional '+Math.max(1,5+mod(2))+' PV')
 if(path==='Cavaleiro Arcano')note(7,'Magia de guerra · combinação disponível')
 if(path==='Guerreiro Psíquico')note(3,'CD psiônica '+dc(3))
 break
 case 'Ladino':
 if(path==='Assassino'){note(3,'Ataque inicial elegível');note(17,'Golpe mortal CD '+dc(1))}
 if(path==='Ladrão'){note(3,'Escalada sem custo adicional');note(17,'Segundo turno · iniciativa −10')}
 if(path==='Trapaceiro Arcano'){note(3,'Mão mágica aprimorada');pool(17,'Ladrão de magias')}
 if(path==='Alma de Lâmina'){note(3,'Lâminas psíquicas · 1d6 / 1d4');pool(13,'Véu psíquico');pool(17,'Dilacerar mente')}
 break
 case 'Mago':
 if(path==='Abjuração')note(6,'Proteção projetada disponível')
 if(path==='Adivinhação')note(6,'Recuperação por adivinhação · máximo 5º círculo')
 if(path==='Conjuração'){note(2,'Conjuração menor');pool(6,'Transposição benigna');note(14,'Invocações · +30 PV temporários')}
 if(path==='Encantamento'){note(2,'Olhar hipnótico CD '+dc(3));note(10,'Encantamento dividido')}
 if(path==='Evocação'){note(rev?6:2,'Esculpir · 1 + círculo de alvos');note(10,'Evocação potente · ajuste '+int)}
 if(path==='Ilusão'){note(2,'Ilusão menor aprimorada');pool(10,'Eu ilusório',1,1)}
 if(path==='Necromancia'){note(2,'Colheita · cura de 2 ou 3 × círculo');note(6,'Servos · +'+n+' PV e +'+r.prof+' dano')}
 if(path==='Transmutação'){note(6,'Pedra de transmutação');pool(10,'Metamorfose',1,1)}
 break
 case 'Monge':
 note(3,'Artes marciais · '+martial+' · CD '+dc(4))
 if(path==='Mão Aberta'){pool(6,'Integridade corporal',rev?wis:1);note(6,rev?'Cura · 1'+martial+' + SAB':'Cura · '+3*n+' PV')}
 if(path==='Sombras'||path==='Sombra')note(6,'Passo sombrio · 60 pés')
 if(path==='Quatro Elementos')note(3,'Disciplinas adicionais · '+[3,6,11,17].filter(x=>n>=x).length)
 if(path==='Elementos')note(6,'Explosão elemental · 3'+martial)
 if(path==='Misericórdia'){note(3,'Cura ou dano · 1'+martial+' + SAB');pool(17,'Mão da misericórdia suprema')}
 break
 case 'Paladino':
 note(3,'Juramento · CD '+dc(5))
 note(7,'Alcance de aura quando aplicável · '+radius+' pés')
 if(path==='Devoção')note(3,'Arma sagrada · ataque +'+Math.max(1,cha))
 if(path==='Glória')note(3,'Inspiração · 2d8 + '+n+' PV temporários')
 if(path==='Anciões')pool(15,'Sentinela imortal')
 if(path==='Vingança')note(3,'Voto · vantagem contra o alvo marcado')
 pool(20,'Forma do juramento')
 break
 case 'Patrulheiro':
 if(path==='Caçador')note(3,'Se escolhido, Matador de Colossos · 1d8')
 if(path==='Mestre das Feras')note(3,rev?'Companheiro · CA '+(13+r.prof)+' · PV '+(5+5*n)+' ou '+(4+4*n):'Companheiro · PV mínimos '+4*n+' · proficiência +'+r.prof)
 if(path==='Andarilho Feérico'){note(3,'Dano psíquico · 1d'+(n>=11?6:4));pool(11,'Invocação feérica');pool(15,'Passos feéricos',wis)}
 if(path==='Perseguidor das Sombras')pool(3,'Ataque terrível · 2d'+(n>=11?8:6),wis)
 break
 }
 b.lines.push(out.join(' · '))
 }
 return {run,levels}
})()
if(typeof module!=='undefined')module.exports=PathEffects
