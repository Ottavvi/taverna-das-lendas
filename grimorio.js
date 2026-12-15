'use strict'
// Grimório compartilhado pelo navegador e pelo servidor: lê as magias e armas do SRD
// e transforma em alcance, área, salvaguarda, ataque e dano prontos para o combate.
const Grimorio=(()=>{
 const PT={'acid-arrow':'Flecha Ácida','acid-splash':'Respingo Ácido',aid:'Auxílio',alarm:'Alarme','alter-self':'Alterar-se','animal-friendship':'Amizade Animal','animal-messenger':'Mensageiro Animal','animal-shapes':'Formas Animais','animate-dead':'Animar Mortos','animate-objects':'Animar Objetos','antilife-shell':'Concha Antivida','antimagic-field':'Campo Antimagia','antipathy-sympathy':'Antipatia/Simpatia','arcane-eye':'Olho Arcano','arcane-hand':'Mão Arcana','arcane-lock':'Tranca Arcana','arcane-sword':'Espada Arcana','arcanists-magic-aura':'Aura Mágica do Arcanista','astral-projection':'Projeção Astral',augury:'Augúrio',awaken:'Despertar',bane:'Perdição',banishment:'Banimento',barkskin:'Pele de Árvore','beacon-of-hope':'Sinal de Esperança','bestow-curse':'Rogar Maldição','black-tentacles':'Tentáculos Negros','blade-barrier':'Barreira de Lâminas',bless:'Bênção',blight:'Praga','blindness-deafness':'Cegueira/Surdez',blink:'Piscar',blur:'Nublar','branding-smite':'Golpe Marcante','burning-hands':'Mãos Flamejantes','call-lightning':'Convocar Relâmpagos','calm-emotions':'Acalmar Emoções','chain-lightning':'Relâmpago em Cadeia','charm-person':'Enfeitiçar Pessoa','chill-touch':'Toque Arrepiante','circle-of-death':'Círculo da Morte',clairvoyance:'Clarividência',clone:'Clone',cloudkill:'Névoa Mortal','color-spray':'Spray de Cores',command:'Comando',commune:'Comunhão','commune-with-nature':'Comunhão com a Natureza','comprehend-languages':'Compreender Idiomas',compulsion:'Compulsão','cone-of-cold':'Cone de Frio',confusion:'Confusão','conjure-animals':'Conjurar Animais','conjure-celestial':'Conjurar Celestial','conjure-elemental':'Conjurar Elemental','conjure-fey':'Conjurar Fada','conjure-minor-elementals':'Conjurar Elementais Menores','conjure-woodland-beings':'Conjurar Seres da Floresta','contact-other-plane':'Contato Extraplanar',contagion:'Contágio',contingency:'Contingência','continual-flame':'Chama Contínua','control-water':'Controlar a Água','control-weather':'Controlar o Clima',counterspell:'Contramágica','create-food-and-water':'Criar Alimentos e Água','create-undead':'Criar Mortos-Vivos','create-or-destroy-water':'Criar ou Destruir Água',creation:'Criação','cure-wounds':'Curar Ferimentos','dancing-lights':'Globos de Luz',darkness:'Escuridão',darkvision:'Visão no Escuro',daylight:'Luz do Dia','death-ward':'Proteção contra a Morte','delayed-blast-fireball':'Bola de Fogo Controlável',demiplane:'Semiplano','detect-evil-and-good':'Detectar o Bem e o Mal','detect-magic':'Detectar Magia','detect-poison-and-disease':'Detectar Veneno e Doença','detect-thoughts':'Detectar Pensamentos','dimension-door':'Porta Dimensional','disguise-self':'Disfarçar-se',disintegrate:'Desintegrar','dispel-evil-and-good':'Dissipar o Bem e o Mal','dispel-magic':'Dissipar Magia',divination:'Adivinhação','divine-favor':'Favor Divino','divine-word':'Palavra Divina','dominate-beast':'Dominar Besta','dominate-monster':'Dominar Monstro','dominate-person':'Dominar Pessoa',dream:'Sonho',druidcraft:'Arte Druídica',earthquake:'Terremoto','eldritch-blast':'Rajada Mística','enhance-ability':'Aprimorar Atributo','enlarge-reduce':'Aumentar/Reduzir',entangle:'Constrição',enthrall:'Fascinar',etherealness:'Forma Etérea','expeditious-retreat':'Recuo Acelerado',eyebite:'Mau-Olhado',fabricate:'Fabricar','faerie-fire':'Fogo das Fadas','faithful-hound':'Cão Fiel','false-life':'Vitalidade Falsa',fear:'Medo','feather-fall':'Queda Suave',feeblemind:'Enfraquecer o Intelecto','find-familiar':'Convocar Familiar','find-steed':'Convocar Montaria','find-traps':'Encontrar Armadilhas','find-the-path':'Encontrar o Caminho','finger-of-death':'Dedo da Morte','fire-bolt':'Raio de Fogo','fire-shield':'Escudo de Fogo','fire-storm':'Tempestade de Fogo',fireball:'Bola de Fogo','flame-blade':'Lâmina Flamejante','flame-strike':'Coluna de Chamas','flaming-sphere':'Esfera Flamejante','flesh-to-stone':'Carne para Pedra','floating-disk':'Disco Flutuante',fly:'Voo','fog-cloud':'Névoa Obscurecente',forbiddance:'Proibição',forcecage:'Jaula de Força',foresight:'Presciência','freedom-of-movement':'Liberdade de Movimento','freezing-sphere':'Esfera Congelante','gaseous-form':'Forma Gasosa',gate:'Portal',geas:'Missão','gentle-repose':'Repouso Tranquilo','giant-insect':'Inseto Gigante',glibness:'Lábia','globe-of-invulnerability':'Globo de Invulnerabilidade','glyph-of-warding':'Glifo de Proteção',goodberry:'Bom-Fruto',grease:'Área Escorregadia','greater-invisibility':'Invisibilidade Maior','greater-restoration':'Restauração Maior','guardian-of-faith':'Guardião da Fé','guards-and-wards':'Guardiões e Proteções',guidance:'Orientação','guiding-bolt':'Raio Guiador','gust-of-wind':'Lufada de Vento',hallow:'Consagrar','hallucinatory-terrain':'Terreno Alucinatório',harm:'Ferir',haste:'Velocidade',heal:'Cura Completa','healing-word':'Palavra Curativa','heat-metal':'Esquentar Metal','hellish-rebuke':'Repreensão Infernal','heroes-feast':'Banquete dos Heróis',heroism:'Heroísmo','hideous-laughter':'Riso Histérico','hold-monster':'Imobilizar Monstro','hold-person':'Imobilizar Pessoa','holy-aura':'Aura Sagrada','hunters-mark':'Marca do Caçador','hypnotic-pattern':'Padrão Hipnótico','ice-storm':'Tempestade de Gelo',identify:'Identificar','illusory-script':'Escrita Ilusória',imprisonment:'Aprisionamento','incendiary-cloud':'Nuvem Incendiária','inflict-wounds':'Infligir Ferimentos','insect-plague':'Praga de Insetos','instant-summons':'Convocação Instantânea',invisibility:'Invisibilidade','irresistible-dance':'Dança Irresistível',jump:'Salto',knock:'Arrombar','legend-lore':'Lenda e Saber','lesser-restoration':'Restauração Menor',levitate:'Levitação',light:'Luz','lightning-bolt':'Relâmpago','locate-animals-or-plants':'Localizar Animais ou Plantas','locate-creature':'Localizar Criatura','locate-object':'Localizar Objeto',longstrider:'Passos Longos','mage-armor':'Armadura Arcana','mage-hand':'Mão Mágica','magic-circle':'Círculo Mágico','magic-jar':'Recipiente Arcano','magic-missile':'Mísseis Mágicos','magic-mouth':'Boca Encantada','magic-weapon':'Arma Mágica','magnificent-mansion':'Mansão Magnífica','major-image':'Imagem Maior','mass-cure-wounds':'Curar Ferimentos em Massa','mass-heal':'Cura Completa em Massa','mass-healing-word':'Palavra Curativa em Massa','mass-suggestion':'Sugestão em Massa',maze:'Labirinto','meld-into-stone':'Fundir-se às Rochas',mending:'Consertar',message:'Mensagem','meteor-swarm':'Chuva de Meteoros','mind-blank':'Limpar a Mente','minor-illusion':'Ilusão Menor','mirage-arcane':'Miragem Arcana','mirror-image':'Imagem Espelhada',mislead:'Enganar','misty-step':'Passo Nebuloso','modify-memory':'Modificar Memória',moonbeam:'Raio Lunar','move-earth':'Mover Terra',nondetection:'Indetectável','pass-without-trace':'Passos sem Pegadas',passwall:'Atravessar Paredes','phantasmal-killer':'Assassino Fantasmagórico','phantom-steed':'Corcel Fantasma','planar-ally':'Aliado Planar','planar-binding':'Vínculo Planar','plane-shift':'Mudança de Plano','plant-growth':'Crescer Plantas','poison-spray':'Rajada de Veneno',polymorph:'Metamorfose','power-word-kill':'Palavra de Poder: Matar','power-word-stun':'Palavra de Poder: Atordoar','prayer-of-healing':'Oração de Cura',prestidigitation:'Prestidigitação','prismatic-spray':'Spray Prismático','prismatic-wall':'Muralha Prismática','private-sanctum':'Santuário Particular','produce-flame':'Criar Chamas','programmed-illusion':'Ilusão Programada','project-image':'Projetar Imagem','protection-from-energy':'Proteção contra Energia','protection-from-evil-and-good':'Proteção contra o Bem e o Mal','protection-from-poison':'Proteção contra Veneno','purify-food-and-drink':'Purificar Alimentos','raise-dead':'Reviver os Mortos','ray-of-enfeeblement':'Raio do Enfraquecimento','ray-of-frost':'Raio de Gelo',regenerate:'Regeneração',reincarnate:'Reencarnação','remove-curse':'Remover Maldição','resilient-sphere':'Esfera Resiliente',resistance:'Resistência',resurrection:'Ressurreição','reverse-gravity':'Inverter a Gravidade',revivify:'Revivificar','rope-trick':'Truque de Corda','sacred-flame':'Chama Sagrada',sanctuary:'Santuário','scorching-ray':'Raio Ardente',scrying:'Vidência','secret-chest':'Baú Secreto','see-invisibility':'Ver o Invisível',seeming:'Semelhança',sending:'Enviar Mensagem',sequester:'Isolamento',shapechange:'Alterar Forma',shatter:'Despedaçar',shield:'Escudo Arcano','shield-of-faith':'Escudo da Fé',shillelagh:'Bordão Místico','shocking-grasp':'Toque Chocante',silence:'Silêncio','silent-image':'Imagem Silenciosa',simulacrum:'Simulacro',sleep:'Sono','sleet-storm':'Nevasca',slow:'Lentidão','spare-the-dying':'Poupar os Moribundos','speak-with-animals':'Falar com Animais','speak-with-dead':'Falar com os Mortos','speak-with-plants':'Falar com Plantas','spider-climb':'Patas de Aranha','spike-growth':'Crescer Espinhos','spirit-guardians':'Guardiões Espirituais','spiritual-weapon':'Arma Espiritual','stinking-cloud':'Névoa Fétida','stone-shape':'Moldar Rochas',stoneskin:'Pele de Pedra','storm-of-vengeance':'Tempestade da Vingança',suggestion:'Sugestão',sunbeam:'Raio Solar',sunburst:'Explosão Solar',symbol:'Símbolo',telekinesis:'Telecinésia','telepathic-bond':'Elo Telepático',teleport:'Teletransporte','teleportation-circle':'Círculo de Teletransporte',thaumaturgy:'Taumaturgia',thunderwave:'Onda Trovejante','time-stop':'Parar o Tempo','tiny-hut':'Pequena Cabana',tongues:'Idiomas','transport-via-plants':'Transporte pelas Plantas','tree-stride':'Caminhar em Árvores','true-polymorph':'Metamorfose Verdadeira','true-resurrection':'Ressurreição Verdadeira','true-seeing':'Visão da Verdade','true-strike':'Golpe Certeiro','unseen-servant':'Servo Invisível','vampiric-touch':'Toque Vampírico','vicious-mockery':'Zombaria Viciosa','wall-of-fire':'Muralha de Fogo','wall-of-force':'Muralha de Força','wall-of-ice':'Muralha de Gelo','wall-of-stone':'Muralha de Pedra','wall-of-thorns':'Muralha de Espinhos','warding-bond':'Vínculo Protetor','water-breathing':'Respirar na Água','water-walk':'Andar na Água',web:'Teia',weird:'Estranheza','wind-walk':'Caminhar no Vento','wind-wall':'Muralha de Vento',wish:'Desejo','word-of-recall':'Palavra de Retorno','zone-of-truth':'Zona da Verdade'}
 // Outros nomes comuns que aparecem nas fichas.
 const EXTRA={shield:['Escudo'],entangle:['Enredar'],'dancing-lights':['Luzes Dançantes'],'faerie-fire':['Fogo Feérico'],'eldritch-blast':['Explosão Mística','Rajada Sobrenatural'],'hideous-laughter':['Riso Histérico de Tasha','Gargalhada Histérica'],'magic-missile':['Míssil Mágico'],haste:['Acelerar'],'hold-person':['Paralisar Pessoa'],'hold-monster':['Paralisar Monstro'],'chill-touch':['Toque Gélido'],'fire-bolt':['Rajada de Fogo'],'guiding-bolt':['Raio Guia'],'sacred-flame':['Chama Sagrada'],heal:['Cura'],'spirit-guardians':['Espíritos Guardiões'],'black-tentacles':['Tentáculos Negros de Evard'],'arcane-hand':['Mão de Bigby'],'floating-disk':['Disco Flutuante de Tenser'],'tiny-hut':['Pequena Cabana de Leomund'],'irresistible-dance':['Dança Irresistível de Otto'],'resilient-sphere':['Esfera Resiliente de Otiluke'],'freezing-sphere':['Esfera Congelante de Otiluke'],'secret-chest':['Baú Secreto de Leomund'],'faithful-hound':['Cão Fiel de Mordenkainen'],'magnificent-mansion':['Mansão Magnífica de Mordenkainen'],'private-sanctum':['Santuário Particular de Mordenkainen'],'arcane-sword':['Espada de Mordenkainen'],'acid-arrow':['Flecha Ácida de Melf']}
 const WEAPONS={club:'Clava',dagger:'Adaga',greatclub:'Clava Grande',handaxe:'Machadinha',javelin:'Azagaia','light-hammer':'Martelo Leve',mace:'Maça',quarterstaff:'Bordão',sickle:'Foice',spear:'Lança','crossbow-light':'Besta Leve',dart:'Dardo',shortbow:'Arco Curto',sling:'Funda',battleaxe:'Machado de Batalha',flail:'Mangual',glaive:'Glaive',greataxe:'Machado Grande',greatsword:'Espada Grande',halberd:'Alabarda',lance:'Lança de Montaria',longsword:'Espada Longa',maul:'Marreta',morningstar:'Maça Estrela',pike:'Pique',rapier:'Rapieira',scimitar:'Cimitarra',shortsword:'Espada Curta',trident:'Tridente','war-pick':'Picareta de Guerra',warhammer:'Martelo de Guerra',whip:'Chicote',blowgun:'Zarabatana','crossbow-hand':'Besta de Mão','crossbow-heavy':'Besta Pesada',longbow:'Arco Longo',net:'Rede'}
 const WEAPON_EXTRA={greatsword:['Montante'],longsword:['Espada Bastarda'],'crossbow-light':['Besta'],quarterstaff:['Cajado']}
 // Tipos de dano com os mesmos nomes usados nas resistências das fichas.
 const DAMAGE={acid:'Ácido',fire:'Fogo',cold:'Frio',lightning:'Elétrico',poison:'Veneno',thunder:'Trovejante',radiant:'Radiante',psychic:'Psíquico',necrotic:'Átrofico',bludgeoning:'Contundente',piercing:'Perfurante',slashing:'Cortante',force:'Força'}
 const ABILITY={str:0,dex:1,con:2,int:3,wis:4,cha:5}
 const ABILITY_PT=['Força','Destreza','Constituição','Inteligência','Sabedoria','Carisma']
 const SAVES35=['Fortitude','Reflexos','Vontade']
 // Na 3.5: FOR e CON → Fortitude, DES → Reflexos, mentais → Vontade.
 const to35=i=>i===1?1:i===0||i===2?0:2
 const CLASSES={bard:'Bardo',cleric:'Clérigo',druid:'Druida',paladin:'Paladino',ranger:'Patrulheiro',sorcerer:'Feiticeiro',warlock:'Bruxo',wizard:'Mago'}
 // Magias cujo fracasso na salvaguarda impõe uma condição. A condição dura enquanto a magia durar,
 // com nova salvaguarda no fim de cada turno do alvo quando a magia permite.
 const CONDITIONS={
 'hold-person':{effect:'paralyzed',repeat:true},'hold-monster':{effect:'paralyzed',repeat:true},
 'blindness-deafness':{effect:'blinded',repeat:true},entangle:{effect:'restrained'},web:{effect:'restrained'},
 'hideous-laughter':{effect:'incapacitated',repeat:true,label:'caído e incapacitado'},'ray-of-sickness':{effect:'poisoned',rounds:1},
 'stinking-cloud':{effect:'incapacitated',rounds:1,label:'envenenado, perde a ação'},contagion:{effect:'poisoned',rounds:10},
 'flesh-to-stone':{effect:'restrained',repeat:true},'charm-person':{effect:'',label:'enfeitiçado'},'dominate-person':{effect:'',label:'enfeitiçado',repeat:true},
 'dominate-beast':{effect:'',label:'enfeitiçado',repeat:true},'dominate-monster':{effect:'',label:'enfeitiçado',repeat:true},
 fear:{effect:'',label:'amedrontado'},'hypnotic-pattern':{effect:'incapacitated',label:'enfeitiçado e incapacitado'},
 eyebite:{effect:'unconscious',label:'adormecido (Mau-Olhado)'},'color-spray':{effect:'blinded',rounds:1,nosave:true},
 'power-word-stun':{effect:'stunned',repeat:'con',nosave:true},thunderwave:null,
 'black-tentacles':{effect:'restrained'},'tidal-wave':null,'sleet-storm':{effect:'prone',rounds:1},'grease':{effect:'prone',rounds:1},
 'command':{effect:'',label:'obedece ao comando',rounds:1},'slow':{effect:'',label:'lento',repeat:true},'bane':{effect:'',label:'−1d4 em ataques e salvaguardas'},
 'faerie-fire':{effect:'',label:'contornado: ataques contra ele têm vantagem'}
 }
 const norm=v=>String(v??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
 const ptName=x=>PT[x.index]||x.name
 const label=x=>PT[x.index]&&PT[x.index]!==x.name?PT[x.index]+' · '+x.name:x.name
 function names(index,english,extra){return [index.replace(/-/g,' '),english,PT[index],WEAPONS[index],...(extra[index]||[])].filter(Boolean).map(norm)}

 // Índice de busca: nome normalizado → entrada.
 function catalog(list,extra=EXTRA){
 const map=new Map()
 for(const x of list||[])for(const n of names(x.index,x.name,extra))if(n&&!map.has(n))map.set(n,x)
 return map
 }
 // Uma linha da ficha pode ser "Bola de fogo · Fireball · Círculo 3 · 1 action · 150 feet",
 // "Bola de fogo (3º)" ou "Mísseis mágicos, Escudo".
 function pieces(text){
 return String(text||'').split(/\r?\n|[,;]/).map(line=>line.split(' · ').map(p=>norm(p.replace(/\([^)]*\)/g,''))).filter(Boolean)).filter(x=>x.length)
 }
 function lookup(map,line){
 for(const p of line){if(map.has(p))return map.get(p)}
 // Sem o tamanho exato: tenta tirar números e palavras finais ("bola de fogo 3")
 for(const p of line){const q=p.replace(/\b\d+\b/g,' ').replace(/\s+/g,' ').trim();if(map.has(q))return map.get(q)}
 return null
 }
 // Magias da ficha (truques, conhecidas e preparadas) encontradas no acervo.
 function fromSheet(fields,map){
 const found=[],missing=[],seen=new Set()
 for(const [key,where] of [['spells0','Truque'],['spells1','Conhecida'],['spells2','Preparada']]){
 for(const line of pieces(fields?.[key])){
 const x=lookup(map,line)
 if(x){if(!seen.has(x.index)){seen.add(x.index);found.push({spell:x,where})}}
 else missing.push(line[0])
 }
 }
 return {found,missing:[...new Set(missing)].slice(0,30)}
 }
 const has=(fields,map,index)=>fromSheet(fields,map).found.some(r=>r.spell.index===index)

 function feet(text){
 const t=String(text||'').toLowerCase()
 if(t==='touch')return 5
 if(t.startsWith('self'))return 0
 const m=t.match(/(\d+)\s*(feet|foot|ft)/)
 if(m)return +m[1]
 if(/mile|sight|unlimited|special/.test(t))return Infinity
 return 0
 }
 function rounds(duration){
 const t=String(duration||'').toLowerCase(),m=t.match(/(\d+)\s*(round|minute|hour|day)/)
 if(!m)return 0
 const n=+m[1]*({round:1,minute:10,hour:600,day:14400})[m[2]]
 return Math.min(99,n)
 }
 // Escolhe a fórmula do espaço ou do nível do personagem (truques).
 function at(table,n){
 if(!table)return ''
 if(table[n]!=null)return table[n]
 const keys=Object.keys(table).map(Number).sort((a,b)=>a-b),below=keys.filter(k=>k<=n)
 return table[below.length?below.at(-1):keys[0]]
 }
 // "4d6 OR 5d6" (erro do acervo na Coluna de Chamas) fica com a primeira opção.
 const clean=(formula,mod)=>String(formula||'').replace(/\s*OR\s*[^+]*/gi,'').replace(/\bMOD\b/g,String(mod)).replace(/\s+/g,'').replace(/\+-/g,'-').replace(/\+$/,'')
 // Dobra os dados de uma fórmula (crítico): "2d6+3" → "4d6+3".
 const double=formula=>String(formula).replace(/(\d*)d(\d+)/g,(_,n,s)=>(2*(+n||1))+'d'+s)

 // Perfil de combate de uma magia.
 // o: {slot, level (nível do personagem), mod (atributo de conjuração), edition}
 function profile(x,o={}){
 const legacy=o.edition==='3.5',mod=Number(o.mod)||0
 const lv=x.level,slot=lv?Math.max(lv,Math.min(9,legacy?lv:Number(o.slot)||lv)):0
 const charLevel=Math.max(1,Math.min(20,Number(o.level)||1))
 const range=feet(x.range),area=x.area_of_effect&&{...x.area_of_effect}
 // Nos cilindros o acervo às vezes traz a altura; o raio está no texto ("10-foot-radius").
 if(area&&area.type==='cylinder'){const r=String(x.desc?.[0]||'').match(/(\d+)[- ]foot[- ]radius|radius of (\d+) feet|(\d+)-foot radius/i);if(r)area.size=+(r[1]||r[2]||r[3])}
 const shape=area?({sphere:'sphere',cylinder:'sphere',cube:'cube',cone:'cone',line:'line'})[area.type]||'sphere':null
 const p={index:x.index,name:ptName(x),english:x.name,level:lv,slot,school:x.school?.name||'',ritual:!!x.ritual,concentration:!!x.concentration,
 castingTime:x.casting_time,duration:x.duration,rounds:rounds(x.duration),rangeText:x.range,
 rangeCells:range===Infinity?99:Math.max(range?1:0,Math.round(range/5)),self:/^self/i.test(x.range),touch:x.range==='Touch',
 area:area?{shape,size:Math.max(1,Math.min(17,Math.round(area.size/5))),feet:area.size}:null,
 attack:x.attack_type||null,save:null,formula:'',heal:false,damageType:'',types:[],condition:null,manual:false,notes:[],classes:(x.classes||[]).map(c=>CLASSES[c.index]).filter(Boolean)}
 if(x.dc?.dc_type){
 const i=ABILITY[x.dc.dc_type.index]
 p.save={index:legacy?to35(i):i,ability:i,label:legacy?SAVES35[to35(i)]:ABILITY_PT[i],success:x.dc.dc_success}
 }
 const parts=[]
 for(const d of x.damage||[]){
 const f=d.damage_at_slot_level?at(d.damage_at_slot_level,slot):at(d.damage_at_character_level,charLevel)
 if(!f)continue
 if(!d.damage_type){p.manual=true;continue}
 parts.push(clean(f,mod));p.types.push(DAMAGE[d.damage_type.index]||d.damage_type.name)
 }
 if(x.heal_at_slot_level){p.heal=true;parts.push(clean(at(x.heal_at_slot_level,slot),mod))}
 p.formula=parts.filter(Boolean).join('+')
 if(x.index==='meteor-swarm')p.formula='20d6+20d6'
 // Valor fixo, sem dados (Cura Completa, Guardião da Fé).
 p.fixed=!!p.formula&&!/d/.test(p.formula)
 p.damageType=p.types.length===1?p.types[0]:''
 if(p.types.length>1)p.notes.push('Dano misto: '+p.types.join(' e ')+'. Resistências entram só no ajuste manual.')
 const c=CONDITIONS[x.index]
 if(c){
 const save=c.repeat==='con'?2:p.save?.ability
 p.condition={effect:c.effect,label:p.name+(c.label?' · '+c.label:''),rounds:c.rounds||p.rounds||10,repeat:!!c.repeat&&save!=null,saveAbility:save,nosave:!!c.nosave}
 }
 // Mísseis Mágicos: um dardo de 1d4+1 por alvo escolhido, 3 no 1º círculo e +1 por círculo acima.
 if(x.index==='magic-missile'){p.darts=2+slot;p.notes.push(p.darts+' dardos: distribua entre os alvos.')}
 if(x.index==='sleep'||x.index==='prismatic-spray'||x.index==='power-word-kill')p.manual=true
 if(p.manual)p.notes.push('Efeito especial: resolva pelo texto da magia.')
 if(legacy)p.notes.push('Valores do SRD 5e. Na 3.5, confira dano, alcance e salvaguarda no Livro do Jogador.')
 if(p.self&&p.area&&(shape==='sphere'||shape==='cube'))p.notes.push('A área parte de quem conjura. Confira quem fica dentro.')
 if(p.save?.success==='other')p.notes.push('O sucesso tem um efeito próprio. Leia o texto da magia.')
 p.kind=p.heal?'heal':p.attack?'attack':p.save?'save':p.formula?'damage':'effect'
 return p
 }
 function slots(x,edition){
 if(!x.level)return [0]
 if(edition==='3.5')return [x.level]
 return Array.from({length:10-x.level},(_,i)=>x.level+i)
 }
 // Nível do espaço de cada recurso de magia da ficha automática.
 function poolLevel(pool,pact){
 const k=String(pool.key)
 if(k==='pactSlots')return Number(String(pact||'').match(/círculo (\d)/)?.[1])||0
 const m=k.match(/(\d)$/)
 return m?+m[1]:-1
 }

 // Armas da mochila que existem no acervo.
 function weapon(item,map){
 const x=map.get(norm(String(item?.name||'').split(' · ')[0]))||lookup(map,pieces(item?.name)[0]||[])
 if(!x||!x.weapon_category)return null
 const props=(x.properties||[]).map(p=>p.index)
 const m=String(x.damage?.damage_dice||'').match(/^(\d+)d(\d+)$/)
 return {index:x.index,name:WEAPONS[x.index]||x.name,dice:m?{count:+m[1],sides:+m[2]}:null,versatile:x.two_handed_damage?.damage_dice||'',
 type:DAMAGE[x.damage?.damage_type?.index]||'',ranged:x.weapon_range==='Ranged',finesse:props.includes('finesse'),reach:props.includes('reach'),thrown:props.includes('thrown'),
 normal:Math.max(1,Math.round((x.range?.normal||5)/5)),long:x.range?.long?Math.round(x.range.long/5):0,
 throwNormal:x.throw_range?Math.round(x.throw_range.normal/5):0,throwLong:x.throw_range?Math.round(x.throw_range.long/5):0,heavy:props.includes('heavy'),props}
 }
 function weapons(gear,map){
 let list=[]
 try{list=JSON.parse(gear||'[]')}catch{}
 return (Array.isArray(list)?list:[]).map(i=>weapon(i,map)).filter(Boolean).filter((w,i,a)=>a.findIndex(v=>v.index===w.index)===i)
 }
 // Resistências do bestiário: texto em inglês ("fire", "cold; bludgeoning... from nonmagical attacks").
 function monsterFactor(m,typePt,magical=true){
 if(!m||!typePt)return 1
 const type=Object.keys(DAMAGE).find(k=>DAMAGE[k]===typePt)
 if(!type)return 1
 const hit=list=>(list||[]).some(t=>{const s=String(t).toLowerCase();return s===type||s.includes(type)&&!(magical&&/nonmagical/.test(s))})
 if(hit(m.damage_immunities))return 0
 if(hit(m.damage_resistances))return .5
 if(hit(m.damage_vulnerabilities))return 2
 return 1
 }
 return {PT,EXTRA,WEAPONS,WEAPON_EXTRA,DAMAGE,ABILITY_PT,SAVES35,CLASSES,CONDITIONS,norm,label,ptName,catalog,pieces,lookup,fromSheet,has,profile,slots,poolLevel,weapon,weapons,monsterFactor,double,feet,rounds,to35}
})()
if(typeof module!=='undefined')module.exports=Grimorio
