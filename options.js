'use strict'
const Options=(()=>{
 const names=['Bárbaro','Bardo','Bruxo','Clérigo','Druida','Feiticeiro','Guerreiro','Ladino','Mago','Monge','Paladino','Patrulheiro']
 const paths={
 '5e':['Berserker|Guerreiro Totêmico','Conhecimento|Valor','Arquifada|Corruptor|Grande Antigo','Conhecimento|Enganação|Guerra|Luz|Natureza|Tempestade|Vida','Terra|Lua','Linhagem Dracônica|Magia Selvagem','Campeão|Mestre de Batalha|Cavaleiro Arcano','Assassino|Ladrão|Trapaceiro Arcano','Abjuração|Adivinhação|Conjuração|Encantamento|Evocação|Ilusão|Necromancia|Transmutação','Mão Aberta|Sombras|Quatro Elementos','Anciões|Devoção|Vingança','Caçador|Mestre das Feras'],
 '2024':['Berserker|Coração Selvagem|Árvore do Mundo|Zelote','Dança|Conhecimento|Glamour|Valor','Arquifada|Celestial|Corruptor|Grande Antigo','Guerra|Luz|Vida|Enganação','Terra|Lua|Mar|Estrelas','Aberrante|Mecânica|Dracônica|Magia Selvagem','Campeão|Mestre de Batalha|Cavaleiro Arcano|Guerreiro Psíquico','Assassino|Ladrão|Trapaceiro Arcano|Alma de Lâmina','Abjuração|Adivinhação|Evocação|Ilusão','Mão Aberta|Sombra|Elementos|Misericórdia','Anciões|Devoção|Glória|Vingança','Caçador|Mestre das Feras|Andarilho Feérico|Perseguidor das Sombras']}
 const schools='Abjuração|Adivinhação|Conjuração|Encantamento|Evocação|Ilusão|Necromancia|Transmutação'
 const prestige='Arqueiro Arcano|Trapaceiro Arcano|Arquimago|Assassino|Algoz|Discípulo do Dragão|Duelista|Anão Defensor|Cavaleiro Arcano|Hierofante|Guardião do Conhecimento|Teurgista Místico|Dançarino das Sombras|Taumaturgista'.split('|')
 const split=s=>s?s.split('|'):[]
 const categories={
 '5e':{'Talento':'Alerta|Ator|Atleta|Atacante Selvagem|Atirador Aguçado|Atirador Mágico|Afortunado|Brigão de Taverna|Combatente Montado|Conjurador de Guerra|Conjurador Ritual|Curandeiro|Duelista Defensivo|Durável|Especialista em Bestas|Habilidoso|Explorador de Masmorras|Furtivo|Imobilizador|Iniciado em Magia|Líder Inspirador|Linguista|Matador de Magos|Mente Afiada|Mestre de Armas|Mestre de Armas de Haste|Mestre de Armas Grandes|Mestre de Armaduras Médias|Mestre de Armaduras Pesadas|Mestre de Escudos|Mobilidade|Observador|Perito em Armaduras Leves|Perito em Armaduras Médias|Perito em Armaduras Pesadas|Resiliente|Robusto|Sentinela|Versátil em Duas Armas|Adepto Elemental|Adepto Marcial|Investida'},
 '2024':{
 'Origem':'Alerta|Artesão|Curandeiro|Afortunado|Iniciado em Magia|Músico|Atacante Selvagem|Habilidoso|Brigão de Taverna|Robusto',
 'Geral':'Aprimoramento de Atributo|Ator|Atleta|Investida|Chef|Especialista em Bestas|Esmagador|Duelista Defensivo|Versátil em Duas Armas|Durável|Adepto Elemental|Tocado pelas Fadas|Imobilizador|Mestre de Armas Grandes|Perito em Armaduras Pesadas|Mestre de Armaduras Pesadas|Líder Inspirador|Mente Afiada|Perito em Armaduras Leves|Matador de Magos|Treinamento Marcial|Mestre de Armaduras Médias|Perito em Armaduras Médias|Combatente Montado|Observador|Perfurador|Envenenador|Mestre de Armas de Haste|Resiliente|Conjurador Ritual|Sentinela|Tocado pelas Sombras|Atirador Aguçado|Mestre de Escudos|Especialista em Perícias|Furtivo|Cortador|Veloz|Atirador Mágico|Telecinético|Telepático|Conjurador de Guerra|Mestre de Armas',
 'Estilo':'Arquearia|Combate às Cegas|Defesa|Duelismo|Combate com Armas Grandes|Interceptação|Proteção|Combate com Armas de Arremesso|Combate com Duas Armas|Combate Desarmado',
 'Épico':'Precisão em Combate|Viagem Dimensional|Resistência à Energia|Destino|Fortitude|Ofensa Irresistível|Firmamento Noturno|Recuperação|Perícia|Velocidade|Recordação de Magia|Visão Verdadeira'},
 '3.5':{
 'Geral':'Acrobático|Ágil|Prontidão|Afinidade com Animais|Atlético|Lutar às Cegas|Especialização em Combate|Desarme Aprimorado|Finta Aprimorada|Imobilização Aprimorada|Ataque Giratório|Conjuração em Combate|Reflexos de Combate|Dissimulado|Mãos Hábeis|Diligente|Esquiva|Mobilidade|Ataque em Movimento|Tolerância|Duro de Matar|Usar Arma Exótica|Expulsão Adicional|Fortitude maior|Foco em Magia|Foco em Magia Maior|Penetração de Magia|Penetração de Magia Maior|Crítico Aprimorado|Iniciativa aprimorada|Contramágica Aprimorada|Familiar Aprimorado|Ataque Desarmado Aprimorado|Agarrar Aprimorado|Desviar Flechas|Apanhar Flechas|Punho Atordoante|Investigador|Vontade de ferro|Reflexos rápidos|Dedos Lépidos|Negociador|Furtivo|Persuasivo|Rastrear|Autossuficiente|Foco em Perícia|Vitalidade|Liderança|Saque Rápido|Recarga Rápida|Usar Armadura Leve|Usar Armadura Média|Usar Armadura Pesada|Usar Escudo|Usar Escudo de Corpo|Usar Arma Comum|Usar Arma Simples|Combate Montado|Atropelar Montado|Investida Montada|Investida Implacável|Arqueirismo Montado|Tiro Certeiro|Tiro Longo|Tiro Preciso|Tiro Preciso Aprimorado|Tiro Rápido|Tiro Múltiplo|Tiro em Movimento|Ataque Poderoso|Trespassar|Trespassar Maior|Encontrão Aprimorado|Atropelar Aprimorado|Separar Aprimorado|Combater com Duas Armas|Combater com Duas Armas Aprimorado|Combater com Duas Armas Maior|Defender com Duas Armas|Acuidade com Arma|Foco em Arma|Foco em Arma Maior|Especialização em Arma|Especialização em Arma Maior|Magia Natural|Aumentar Invocação|Dispensar Componentes|Ataque com Escudo Aprimorado|Expulsão Aprimorada|Aptidão Mágica|Domínio de Magia|Correr',
 'Criar item':'Preparar Poção|Criar Armas e Armaduras Mágicas|Criar Bastão|Criar Cajado|Criar Varinha|Criar Item Maravilhoso|Forjar Anel|Escrever Pergaminho',
 'Metamagia':'Potencializar Magia|Ampliar Magia|Estender Magia|Elevar Magia|Maximizar Magia|Acelerar Magia|Magia Silenciosa|Magia sem Gestos|Alargar Magia'}}
 function list(ed,job){return split(ed==='3.5'?(job==='Mago'?schools:''):paths[ed]?.[names.indexOf(job)])}
 function min(ed,job){return ed==='2024'?3:ed==='3.5'||['Bruxo','Clérigo','Feiticeiro'].includes(job)?1:['Druida','Mago'].includes(job)?2:3}
 function json(raw){try{const v=JSON.parse(raw);return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}}
 function path(f,job,n,first){
 const value=job===first?f.subclass:json(f.paths)[job]
 return n>=min(f.edition,job)&&list(f.edition,job).includes(value)?value:''
 }
 function base(key){return key.replace(/ · #\d+$/,'')}
 function repeatable(ed,key){
 const name=base(key)
 if(ed==='2024')return ['Aprimoramento de Atributo','Adepto Elemental','Iniciado em Magia','Habilidoso'].includes(name)
 if(ed==='5e')return name==='Adepto Elemental'
 return ed==='3.5'&&['Vitalidade','Expulsão Adicional','Foco em Perícia','Foco em Magia','Foco em Magia Maior','Foco em Arma','Foco em Arma Maior','Especialização em Arma','Especialização em Arma Maior','Crítico Aprimorado','Recarga Rápida','Usar Arma Exótica','Usar Arma Comum','Domínio de Magia'].includes(name)
 }
 function variant(k){return ['Foco em Arma','Foco em Arma Maior','Especialização em Arma','Especialização em Arma Maior','Crítico Aprimorado','Recarga Rápida','Usar Arma Exótica','Usar Arma Comum','Domínio de Magia'].includes(base(k))}
 function nextCopy(items,key){
 const name=base(key)
 if(!items.includes(name))return name
 let n=2
 while(items.includes(name+' · #'+n))n++
 return name+' · #'+n
 }
 function abilities(ed,key){
 key=base(key)
 if(ed==='3.5')return ''
 const shared={Ator:'5',Atleta:'01','Mente Afiada':'3','Durável':'2','Resiliente':'012345','Mestre de Armaduras Pesadas':'0','Observador':'34'}
 if(ed==='5e')return shared[key]||({'Linguista':'3','Brigão de Taverna':'02','Perito em Armaduras Leves':'01','Perito em Armaduras Médias':'01','Perito em Armaduras Pesadas':'0','Mestre de Armas':'01'})[key]||''
 if(split(categories[ed]['Épico']).includes(key))return '012345'
 if(!split(categories[ed].Geral).includes(key))return ''
 return ({'Conjurador de Guerra':'345','Furtivo':'1','Mestre de Armaduras Pesadas':'02','Atirador Aguçado':'1','Mestre de Armas Grandes':'0','Mestre de Escudos':'0','Duelista Defensivo':'1','Veloz':'12','Perfurador':'01','Chef':'24','Especialista em Bestas':'1','Esmagador':'02','Mestre de Armaduras Médias':'01','Especialista em Perícias':'012345','Tocado pelas Fadas':'345','Tocado pelas Sombras':'345','Adepto Elemental':'345','Líder Inspirador':'45','Atirador Mágico':'345','Conjurador Ritual':'345','Telecinético':'345','Telepático':'345','Aprimoramento de Atributo':'012345','Envenenador':'13','Combatente Montado':'014','Perito em Armaduras Pesadas':'02'})[key]||shared[key]||'01'
 }
 function apply(scores,old,values,cap){
 const next=scores.map((v,i)=>v-(old?.[i]||0)+(values?.[i]||0))
 if(next.some((v,i)=>!Number.isInteger(v)||v<1||v>30||values?.[i]&&v>cap))throw Error('Ajuste os atributos. Limite deste talento · '+cap+'.')
 return next
 }
 function acquired(f,key){
 const custom=Number(json(f.featLevels)[key]);key=base(key)
 const min=f.edition==='2024'?split(categories['2024']['Épico']).includes(key)?19:split(categories['2024'].Geral).includes(key)?4:1:1
 return Number.isInteger(custom)&&custom>=min&&custom<=20?custom:min
 }
 function active(f){return split(f.ruleFeats).filter(k=>Number(f.level||1)>=acquired(f,k))}
 function suspend(f){
 const previous=split(f.sleeping),next=[],changes=[0,0,0,0,0,0],scores=json(f.featScores)
 for(const key of split(f.ruleFeats)){
 const off=Number(f.level||1)<acquired(f,key)
 if(off)next.push(key)
 if(off===previous.includes(key)||!Array.isArray(scores[key]))continue
 scores[key].slice(0,6).forEach((v,i)=>{if(v===1||v===2)changes[i]+=(off?-v:v)})
 }
 return {next:next.join('|'),changes}
 }
 return {variant,base,repeatable,nextCopy,active,acquired,suspend,abilities,apply,categories,prestige,split,list,min,path,json}
})()
if(typeof module!=='undefined')module.exports=Options
