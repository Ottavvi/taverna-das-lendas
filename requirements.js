'use strict'
const Requirements=(()=>{
 const opts=typeof module!=='undefined'?require('./options'):Options
 const needs={
 'Foco em Magia Maior':'Foco em Magia','Penetração de Magia Maior':'Penetração de Magia','Aumentar Invocação':'Foco em Magia',
 'Duro de Matar':'Tolerância','Tiro Longo':'Tiro Certeiro','Tiro Preciso':'Tiro Certeiro','Tiro em Movimento':'Esquiva|Mobilidade|Tiro Certeiro','Ataque Giratório':'Especialização em Combate|Esquiva|Mobilidade|Ataque em Movimento',
 'Defender com Duas Armas':'Combater com Duas Armas','Usar Armadura Média':'Usar Armadura Leve','Usar Armadura Pesada':'Usar Armadura Média','Usar Escudo de Corpo':'Usar Escudo','Ataque com Escudo Aprimorado':'Usar Escudo',
 'Agarrar Aprimorado':'Ataque Desarmado Aprimorado','Desviar Flechas':'Ataque Desarmado Aprimorado','Apanhar Flechas':'Desviar Flechas','Punho Atordoante':'Ataque Desarmado Aprimorado',
 'Investida Montada':'Combate Montado','Investida Implacável':'Investida Montada','Arqueirismo Montado':'Combate Montado','Atropelar Montado':'Combate Montado',
 'Especialização em Arma':'Foco em Arma','Foco em Arma Maior':'Foco em Arma','Especialização em Arma Maior':'Foco em Arma Maior|Especialização em Arma'}
 const bab={'Usar Arma Exótica':1,'Acuidade com Arma':1,'Tiro em Movimento':4,'Ataque Giratório':4,'Punho Atordoante':8}
 const crafts={'Preparar Poção':3,'Criar Armas e Armaduras Mágicas':5,'Criar Bastão':9,'Criar Cajado':12,'Criar Varinha':5,'Criar Item Maravilhoso':3,'Forjar Anel':12,'Escrever Pergaminho':1}
 const fixed={'Foco em Arma Maior':8,'Especialização em Arma':4,'Especialização em Arma Maior':12}
 const flags=['Armadura leve','Armadura média','Armadura pesada','Escudo','Conjuração','Forma selvagem','Expulsar mortos-vivos','Familiar','Armas marciais','Estilo de luta']
 function grants(f,r){
 const old=f.edition==='3.5',rev=f.edition==='2024',jobs=r.classes,lv=k=>jobs.find(t=>t.job===k)?.n||0
 const out=new Set(opts.split(f.training))
 const any=names=>names.split('|').some(k=>lv(k))
 const heavy=any('Guerreiro|Paladino')||old&&any('Clérigo|Algoz|Anão Defensor')||!old&&!rev&&['Vida','Natureza','Guerra','Tempestade'].includes(opts.path(f,'Clérigo',lv('Clérigo'),r.first))
 if(heavy)out.add('Armadura pesada')
 if(heavy||any('Bárbaro|Patrulheiro|Clérigo|Druida')||opts.path(f,'Bardo',lv('Bardo'),r.first)==='Valor'){out.add('Armadura média');out.add('Escudo')}
 if(out.has('Armadura média')||any('Bardo|Ladino|Bruxo|Assassino'))out.add('Armadura leve')
 if(any('Guerreiro|Paladino|Bárbaro|Patrulheiro'))out.add('Armas marciais')
 if(lv('Guerreiro')||lv('Paladino')>=2||lv('Patrulheiro')>=2)out.add('Estilo de luta')
 if(lv('Druida')>=(old?5:2))out.add('Forma selvagem')
 if(lv('Clérigo')||lv('Paladino')>=4||lv('Algoz')>=3)out.add('Expulsar mortos-vivos')
 if(lv('Mago')||lv('Feiticeiro'))out.add('Familiar')
 if(r.casters.some(x=>!old||x.daily.some(Boolean)))out.add('Conjuração')
 if(old&&lv('Monge'))out.add('Ataque Desarmado Aprimorado')
 for(const key of ['Leve','Média','Pesada'])if(out.has('Armadura '+key.toLowerCase()))out.add('Usar Armadura '+key)
 if(out.has('Escudo'))out.add('Usar Escudo')
 return out
 }
 function check(f,key,r,basic,seen=new Set()){
 if(seen.has(key))return 'Dependência circular'
 const trail=new Set(seen);trail.add(key)
 const old=f.edition==='3.5',rev=f.edition==='2024',given=grants(f,r)
 const level=k=>r.classes.find(x=>x.job===k)?.n||0
 const stats=r.stats||Array.from({length:6},(_,i)=>Number(f['a'+i]||10))
 const own=opts.json(f.featScores)[key]
 const stat=i=>stats[i]-(Array.isArray(own)?Number(own[i]||0):0)
 const has=k=>given.has(k)||opts.active(f).some(x=>opts.base(x)===k)&&!check(f,k,r,basic,trail)
 const reason=basic(f,key,r,has)
 if(reason&&!(reason==='Conjuração'&&given.has(reason))&&!(reason==='Estilo de luta'&&given.has(reason)))return reason
 if(old){
 for(const pre of opts.split(needs[key]))if(!has(pre))return pre
 if(bab[key]>r.bab)return 'BBA +'+bab[key]
 if(fixed[key]>level('Guerreiro'))return 'Guerreiro '+fixed[key]
 if(crafts[key]){
 const caster=Math.max(0,...r.casters.map(c=>{
 const n=level(c.job)+(r.prestige?.spells?.[c.job]||0)
 return ['Paladino','Patrulheiro'].includes(c.job)?Math.floor(n/2):n
 }))
 if(caster<crafts[key])return 'Nível de conjurador '+crafts[key]
 }
 if(key==='Liderança'&&r.n<6)return 'Nível 6'
 if(key==='Domínio de Magia'&&!level('Mago'))return 'Mago 1'
 if(key==='Combate Montado'&&Number(opts.json(f.ranks35).Cavalgar?.[1]||0)<1)return 'Cavalgar · 1 graduação'
 const needed={'Magia Natural':'Forma selvagem','Familiar Aprimorado':'Familiar','Expulsão Adicional':'Expulsar mortos-vivos','Expulsão Aprimorada':'Expulsar mortos-vivos'}[key]
 if(needed&&!given.has(needed))return needed
 const dex={'Defender com Duas Armas':15,'Agarrar Aprimorado':13,'Desviar Flechas':13,'Apanhar Flechas':15,'Punho Atordoante':13,'Tiro em Movimento':13,'Ataque Giratório':13}[key]
 if(dex&&stat(1)<dex)return 'DES '+dex
 if(key==='Punho Atordoante'&&stat(4)<13)return 'SAB 13'
 }else{
 const armor={'Perito em Armaduras Médias':'leve','Perito em Armaduras Pesadas':'média','Mestre de Armaduras Médias':'média','Mestre de Armaduras Pesadas':'pesada'}[key]
 if(armor&&!given.has('Armadura '+armor)&&!has('Perito em Armaduras '+({leve:'Leves','média':'Médias',pesada:'Pesadas'}[armor])))return 'Treinamento em armadura '+armor
 if(key==='Duelista Defensivo'&&stat(1)<13)return 'DES 13'
 if(key==='Furtivo'&&stat(1)<13)return 'DES 13'
 if(!rev&&key==='Imobilizador'&&stat(0)<13)return 'FOR 13'
 if(!rev&&key==='Líder Inspirador'&&stat(5)<13)return 'CAR 13'
 if(key==='Conjurador Ritual'&&Math.max(stat(3),stat(4),rev?stat(5):0)<13)return rev?'INT, SAB ou CAR 13':'INT ou SAB 13'
 if(rev){
 if(['Mestre de Armas Grandes','Mestre de Escudos'].includes(key)&&stat(0)<13)return 'FOR 13'
 if(['Atirador Aguçado','Especialista em Bestas'].includes(key)&&stat(1)<13)return 'DES 13'
 if(['Atleta','Versátil em Duas Armas','Imobilizador','Mestre de Armas de Haste'].includes(key)&&Math.max(stat(0),stat(1))<13)return 'FOR ou DES 13'
 if(key==='Líder Inspirador'&&Math.max(stat(4),stat(5))<13)return 'SAB ou CAR 13'
 if(key==='Mente Afiada'&&stat(3)<13)return 'INT 13'
 if(key==='Ator'&&stat(5)<13)return 'CAR 13'
 if(key==='Observador'&&Math.max(stat(3),stat(4))<13)return 'INT ou SAB 13'
 }
 }
 return ''
 }
 return {check,flags}
})()
if(typeof module!=='undefined')module.exports=Requirements
