'use strict'
// Taverna das Lendas · regras de origem e de mesa da 5.5e (2024) e da 5e.
// Fonte das regras: SRD 5.2.1 (CC BY 4.0, veja Compêndio → Fontes e licenças). Os nomes em
// português seguem os termos do Livro do Jogador em português; os resumos são textos próprios.
// Antecedentes e espécies fora do SRD continuam livres na ficha (digite o nome e ajuste à mão).
const Origens=(()=>{
 // Perícias da ficha: campo 'p' + atributo + posição (veja a lista skills no index.html).
 const SKILL={'Atletismo':'p00','Acrobacia':'p10','Furtividade':'p11','Prestidigitação':'p12','Arcanismo':'p30','História':'p31','Investigação':'p32','Natureza':'p33','Religião':'p34','Adestrar animais':'p40','Intuição':'p41','Medicina':'p42','Percepção':'p43','Sobrevivência':'p44','Atuação':'p50','Enganação':'p51','Intimidação':'p52','Persuasão':'p53'}
 const ATTR=['FOR','DES','CON','INT','SAB','CAR']
 // Antecedentes da 5.5e: [atributos que podem subir, talento de origem, perícias, ferramenta, pacote A, PO do pacote A]
 const BACKGROUNDS={
  'Acólito':[[3,4,5],'Iniciado em Magia','Clérigo',['Intuição','Religião'],'Suprimentos de caligrafia','Suprimentos de caligrafia, livro de orações, símbolo sagrado, 10 folhas de pergaminho, túnica',8],
  'Criminoso':[[1,2,3],'Alerta','',['Prestidigitação','Furtividade'],'Ferramentas de ladrão','2 adagas, ferramentas de ladrão, pé de cabra, 2 bolsas, roupas de viajante',16],
  'Sábio':[[2,3,4],'Iniciado em Magia','Mago',['Arcanismo','História'],'Suprimentos de caligrafia','Bordão, suprimentos de caligrafia, livro de história, 8 folhas de pergaminho, túnica',8],
  'Soldado':[[0,1,2],'Atacante Selvagem','',['Atletismo','Intimidação'],'Um tipo de jogo','Lança, arco curto, 20 flechas, jogo (o mesmo da proficiência), kit de curandeiro, aljava, roupas de viajante',14]
 }
 // Espécies da 5.5e: [tamanho, deslocamento em metros, visão no escuro em metros, traços resumidos]
 const SPECIES={
  'Draconato':['Médio',9,18,['Ancestralidade dracônica: escolha o dragão; define o tipo de dano do sopro e a resistência','Arma de sopro: troca um ataque por cone de 4,5 m ou linha de 9 m; salvaguarda de DES (CD 8 + CON + proficiência); 1d10, sobe para 2d10, 3d10 e 4d10 nos níveis 5, 11 e 17; usos iguais à proficiência por descanso longo','Resistência ao dano da ancestralidade','Voo dracônico (nível 5): asas por 10 minutos como ação bônus, 1 vez por descanso longo']],
  'Anão':['Médio',9,36,['Resiliência anã: resistência a veneno e vantagem contra a condição Envenenado','Robustez anã: +1 PV máximo por nível','Conhecimento de pedras: sentido sísmico de 18 m por 10 minutos sobre pedra, como ação bônus, usos iguais à proficiência']],
  'Elfo':['Médio',9,18,['Linhagem élfica: drow (visão no escuro 36 m e Globos de Luz), alto elfo (Prestidigitação, troca no descanso longo) ou elfo da floresta (deslocamento 10,5 m e Arte Druídica); ganha uma magia nos níveis 3 e 5','Ancestralidade feérica: vantagem contra a condição Enfeitiçado','Sentidos aguçados: proficiência em Intuição, Percepção ou Sobrevivência','Transe: não dorme; descanso longo em 4 horas de meditação']],
  'Gnomo':['Pequeno',9,18,['Astúcia gnômica: vantagem nas salvaguardas de INT, SAB e CAR','Linhagem: gnomo da floresta (Ilusão Menor e Falar com Animais) ou gnomo das rochas (Consertar, Prestidigitação e pequenos mecanismos)']],
  'Golias':['Médio',10.5,0,['Ancestralidade gigante: escolha um dom (teleporte curto, dano de fogo ou frio extra, derrubar, reduzir dano ou trovão em quem o fere); usos iguais à proficiência','Forma grande (nível 5): fica Grande por 10 minutos, vantagem em testes de FOR e +3 m de deslocamento, 1 vez por descanso longo','Constituição poderosa: vantagem para escapar de agarrão e carga como uma categoria maior']],
  'Pequenino':['Pequeno',9,0,['Corajoso: vantagem contra a condição Amedrontado','Agilidade pequenina: atravessa o espaço de criaturas maiores','Sorte: ao tirar 1 no d20 de um teste, rola de novo e usa o novo resultado','Furtividade natural: pode se esconder atrás de uma criatura maior']],
  'Humano':['Médio ou Pequeno',9,0,['Engenhoso: recebe Inspiração Heroica ao terminar um descanso longo','Habilidoso: proficiência em uma perícia à escolha','Versátil: um talento de origem à escolha (Habilidoso é o sugerido)']],
  'Orc':['Médio',9,36,['Pico de adrenalina: Disparada como ação bônus e PV temporários iguais à proficiência; usos iguais à proficiência por descanso curto ou longo','Resistência implacável: ao cair a 0 PV sem morrer, fica com 1 PV, 1 vez por descanso longo']],
  'Tiferino':['Médio ou Pequeno',9,18,['Legado infernal: abissal (resistência a veneno), ctônico (necrótico) ou infernal (fogo), com um truque e magias nos níveis 3 e 5','Presença sobrenatural: conhece Taumaturgia']]
 }
 // Equipamento inicial de cada classe na 5.5e: [opção A, PO da opção A, PO da opção B]
 const KITS={
  'Bárbaro':['Machado grande, 4 machadinhas, kit de aventureiro',15,75],
  'Bardo':['Armadura de couro, 2 adagas, instrumento musical, kit de artista',19,90],
  'Bruxo':['Armadura de couro, foice curta, 2 adagas, foco arcano (orbe), livro de ocultismo, kit de erudito',15,100],
  'Clérigo':['Camisão de malha, escudo, maça, símbolo sagrado, kit de sacerdote',7,110],
  'Druida':['Armadura de couro, escudo, foice curta, foco druídico (bordão), kit de aventureiro, kit de herbalismo',9,50],
  'Feiticeiro':['Lança, 2 adagas, foco arcano (cristal), kit de explorador de masmorras',28,50],
  'Guerreiro':['Cota de malha, espada grande, mangual, 8 azagaias, kit de explorador de masmorras',4,155],
  'Ladino':['Armadura de couro, 2 adagas, espada curta, arco curto, 20 flechas, aljava, ferramentas de ladrão, kit de assaltante',8,100],
  'Mago':['2 adagas, foco arcano (bordão), túnica, grimório, kit de erudito',5,55],
  'Monge':['Lança, 5 adagas, ferramenta de artesão ou instrumento musical, kit de aventureiro',11,50],
  'Paladino':['Cota de malha, escudo, espada longa, 6 azagaias, símbolo sagrado, kit de sacerdote',9,150],
  'Patrulheiro':['Armadura de couro batido, cimitarra, espada curta, arco longo, 20 flechas, aljava, foco druídico (visco), kit de aventureiro',7,150]
 }
 // Metamagia: [nome, custo em pontos de feitiçaria, resumo]. Truques contam como círculo 1 na Gêmea da 5e.
 const METAMAGIC={
  '2024':[['Magia Acelerada',2,'Conjura como ação bônus uma magia de 1 ação (não vale se já conjurou magia de 1º círculo ou maior no turno)'],['Magia Agravada',2,'Um alvo tem desvantagem nas salvaguardas contra a magia'],['Magia Buscadora',1,'Rola de novo o d20 de um ataque mágico que errou'],['Magia Cautelosa',1,'Até CAR aliados passam automaticamente na salvaguarda e não sofrem meio dano'],['Magia Distante',1,'Dobra o alcance; toque vira 9 m'],['Magia Duplicada',1,'Sobe o círculo efetivo em 1 para alcançar mais um alvo'],['Magia Persistente',1,'Dobra a duração (até 24 h) e dá vantagem para manter a concentração'],['Magia Potencializada',1,'Rola de novo até CAR dados de dano'],['Magia Sutil',1,'Conjura sem componentes verbais, somáticos e materiais sem custo'],['Magia Transmutada',1,'Troca o dano entre ácido, elétrico, frio, fogo, trovão e veneno']],
  '5e':[['Magia Acelerada',2,'Conjura como ação bônus uma magia de 1 ação'],['Magia Cuidadosa',1,'Até CAR criaturas passam automaticamente na salvaguarda'],['Magia Distante',1,'Dobra o alcance; toque vira 9 m'],['Magia Elevada',3,'Um alvo tem desvantagem na primeira salvaguarda'],['Magia Estendida',1,'Dobra a duração (até 24 h)'],['Magia Gêmea',1,'Mira um segundo alvo; custa o círculo da magia (1 para truques)'],['Magia Potencializada',1,'Rola de novo até CAR dados de dano'],['Magia Sutil',1,'Conjura sem componentes verbais e somáticos']]
 }
 // Quantas opções de Metamagia o feiticeiro conhece por nível.
 const metamagicKnown=(ed,n)=>n<2?0:ed==='2024'?2+(n>=10?2:0)+(n>=17?2:0):2+(n>=10?1:0)+(n>=17?1:0)
 // Exaustão: na 5.5e cada nível tira 2 dos testes de d20 e 1,5 m do deslocamento; na 5e vale a tabela.
 const EXHAUSTION_5E=['','Desvantagem em testes de atributo','Deslocamento pela metade','Desvantagem em ataques e salvaguardas','PV máximos pela metade','Deslocamento 0','Morte']
 function exhaustion(ed,level){
  level=Math.max(0,Math.min(6,Number(level)||0))
  if(!level)return {level,penalty:0,text:'Sem exaustão'}
  if(level>=6)return {level,penalty:0,text:'Morte por exaustão'}
  if(ed==='2024')return {level,penalty:2*level,text:'−'+2*level+' em testes de d20 · deslocamento −'+String(1.5*level).replace('.',',')+' m'}
  return {level,penalty:0,text:EXHAUSTION_5E.slice(1,level+1).join(' · ')}
 }
 const norm=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')
 const find=(db,name)=>Object.keys(db).find(k=>norm(k)===norm(name))
 // Aplica antecedente, espécie e pacote inicial (5.5e) aos campos de uma ficha nova.
 function apply(f,{background,species,job,bonus,bgKit,classKit}){
  const notes=[]
  const bg=BACKGROUNDS[find(BACKGROUNDS,background)]
  if(bg){
   const [attrs,feat,variant,skills,tool,pack,gold]=bg
   if(Array.isArray(bonus)&&bonus.length===6){
    if(!bonus.every((v,i)=>[0,1,2].includes(v)&&(!v||attrs.includes(i)))||bonus.reduce((a,b)=>a+b,0)!==3)throw Error('Distribua +2 e +1 ou três +1 entre '+attrs.map(i=>ATTR[i]).join(', ')+'.')
    bonus.forEach((v,i)=>{if(v)f['a'+i]=Math.min(20,Number(f['a'+i])+v)})
    f.originApplied=bonus.join(',')
   }
   const feats=String(f.ruleFeats||'').split('|').filter(Boolean)
   if(!feats.includes(feat))feats.push(feat)
   f.ruleFeats=feats.join('|')
   for(const s of skills)f[SKILL[s]]='1'
   notes.push('Antecedente: '+feat+(variant?' ('+variant+')':'')+' · '+skills.join(' e ')+' · '+tool)
   if(bgKit==='A'){f.coinPO=Number(f.coinPO||0)+gold;notes.push('Equipamento do antecedente: '+pack)}
   else if(bgKit==='B')f.coinPO=Number(f.coinPO||0)+50
  }
  const spKey=find(SPECIES,species),sp=SPECIES[spKey]
  if(sp)notes.push(spKey+': '+sp[0]+' · '+String(sp[1]).replace('.',',')+' m'+(sp[2]?' · visão no escuro '+sp[2]+' m':'')+'\n'+sp[3].map(x=>'· '+x).join('\n'))
  const k=KITS[job]
  if(k&&classKit==='A'){f.coinPO=Number(f.coinPO||0)+k[1];notes.push('Equipamento de '+job+': '+k[0])}
  else if(k&&classKit==='B')f.coinPO=Number(f.coinPO||0)+k[2]
  return notes
 }
 return {BACKGROUNDS,SPECIES,KITS,METAMAGIC,SKILL,ATTR,metamagicKnown,exhaustion,apply,find}
})()
if(typeof module!=='undefined')module.exports=Origens
