const shelves={Books:'Livros e PDFs',Legacy35:'Índice · D&D 3.5',Custom:'Meu bestiário',Monsters:'Criaturas · 2014',Revised:'Criaturas · 5.5e (2024)',Spells:'Magias',Equipment:'Equipamento','Magic-Items':'Itens mágicos',Classes:'Classes',Features:'Habilidades',Races:'Espécies',Conditions:'Condições',Skills:'Perícias','Ability-Scores':'Atributos',Backgrounds:'Antecedentes','Weapon-Properties':'Propriedades','Rule-Sections':'Regras'}
// Nomes em português: dicionário próprio, criaturas (nomes.js), magias e armas (grimorio.js).
const alias=new Proxy({wolf:'Lobo','dire-wolf':'Lobo atroz',skeleton:'Esqueleto',zombie:'Zumbi',orc:'Orc',owlbear:'Urso-coruja',spider:'Aranha','giant-spider':'Aranha gigante',ghost:'Fantasma',bat:'Morcego',bear:'Urso','brown-bear':'Urso pardo',horse:'Cavalo',mimic:'Mímico',ogre:'Ogro',vampire:'Vampiro',mage:'Mago',wizard:'Mago',barbarian:'Bárbaro',fighter:'Guerreiro',rogue:'Ladino',ranger:'Patrulheiro',druid:'Druida',cleric:'Clérigo',sorcerer:'Feiticeiro',warlock:'Bruxo',bard:'Bardo',monk:'Monge',paladin:'Paladino',fireball:'Bola de fogo','magic-missile':'Mísseis mágicos','cure-wounds':'Curar ferimentos','healing-word':'Palavra curativa',shield:'Escudo',longsword:'Espada longa',dagger:'Adaga',dragon:'Dragão'},{get:(o,k)=>o[k]??(typeof k==='string'&&typeof Nomes!=='undefined'&&Nomes.name(k)||undefined)})
Object.assign(alias,{sorcerer:'Feiticeiro',warlock:'Bruxo',paladin:'Paladino',ranger:'Patrulheiro',monk:'Monge',bard:'Bardo',artificer:'Artífice',druid:'Druida',cleric:'Clérigo',fighter:'Guerreiro',barbarian:'Bárbaro',rogue:'Ladino',wizard:'Mago',haste:'Velocidade',slow:'Lentidão',light:'Luz',darkness:'Escuridão',sleep:'Sono',invisibility:'Invisibilidade',fly:'Voo',bless:'Bênção',bane:'Perdição',counterspell:'Contramágica','dispel-magic':'Dissipar magia','mage-armor':'Armadura arcana','detect-magic':'Detectar magia','burning-hands':'Mãos flamejantes','ray-of-frost':'Raio de gelo',teleport:'Teletransporte',silence:'Silêncio',web:'Teia',fear:'Medo',poisoned:'Envenenado',prone:'Caído',blinded:'Cego',stunned:'Atordoado',paralyzed:'Paralisado',unconscious:'Inconsciente'})
if(typeof Grimorio!=='undefined')Object.assign(alias,Grimorio.WEAPONS,Grimorio.PT)
function legacyIndex(){
 const rows=[]
 for(const [group,db] of [['Classe',Rules.old],['Prestígio',Prestige.db]]){
 for(const [name,[die,bab,saves,,points,max]] of Object.entries(db)){
 const strong=[['F','Fortitude'],['R','Reflexos'],['V','Vontade']].filter(([key])=>saves?.includes(key)).map(x=>x[1])
 rows.push({group,name,index:'35-'+rows.length,desc:['Dado de vida · d'+die,'Progressão do BBA · '+bab,'Salvamentos fortes · '+strong.join(', '),'Pontos de perícia de base · '+points,max?'Níveis · '+max:''].filter(Boolean).join('\n')})
 }}
 for(const [cat,names] of Object.entries(Options.categories['3.5']))for(const name of Options.split(names))rows.push({group:'Talento',name,index:'35-'+rows.length,desc:'Categoria · '+cat+'\nConsulte Regras na ficha para revisar escolhas e requisitos disponíveis.'})
 return rows
}
const classFilter=document.createElement('select')
classFilter.setAttribute('aria-label','Classe da magia')
classFilter.hidden=true;filter.after(classFilter)
classFilter.onchange=()=>searchEntries()
for(const [id,title] of Object.entries(shelves))shelf.add(new Option(title,id))
const dataCache={}
async function collection(id){
 if(id==='Legacy35')return legacyIndex()
 if(id==='Custom'){
 if(!state?.gm)throw Error('Entre como mestre para consultar o bestiário da campanha.')
 const r=await fetch(url,{headers:{'X-Bestiary':'list'}})
 if(!r.ok)throw Error('Não foi possível consultar esta campanha.')
 return (await r.json()).entries||[]
 }
 if(!dataCache[id]){
 const r=await fetch('/acervo/'+id+'.json')
 if(!r.ok)throw Error('Não foi possível abrir o acervo.')
 dataCache[id]=await r.json()
 }
 return dataCache[id]
}
function textNode(parent,tag,text){const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
const displayName=x=>alias[x.index]&&alias[x.index]!==x.name?alias[x.index]+' · '+x.name:x.name
function fmt(value){
 if(value==null)return ''
 if(Array.isArray(value))return value.map(fmt).join(', ')
 if(typeof value==='object')return value.name||Object.entries(value).map(([k,v])=>k+' '+fmt(v)).join(' · ')
 return String(value)
}
const acOf=x=>x.armor_class?.[0]?.value??x.armor_class??10
const keys6=['strength','dexterity','constitution','intelligence','wisdom','charisma']
function describe(x){
 record.replaceChildren();record.scrollTop=0
 textNode(record,'h3',displayName(x));shelfActions(x)
 const line=(label,v)=>{if(fmt(v))textNode(record,'p',(label?label+' · ':'')+fmt(v))}
 if(shelf.value==='Legacy35'){
 line('D&D 3.5',x.group)
 textNode(record,'p',x.desc).style.whiteSpace='pre-wrap'
 return
 }
 if(x.templateId){
 line('Edição',systems[x.fields.edition]||x.fields.edition);line('Classe',x.role)
 line('PV',x.hp);line('CA',x.ac);line('Iniciativa',x.init);line('Notas',x.notes)
 button(record,'Usar uma cópia',()=>{codex.close();edit(x)})
 }else if(x.page){
 const link=textNode(record,'a','Consultar ficha completa · SRD 5.2.1, pág. '+x.page)
 link.href='/srd52.pdf#page='+x.page;link.target='_blank'
 if(x.stats){
 line('PV',x.hp);line('CA',x.ac);line('Iniciativa',x.init)
 line('Atributos',x.stats.map((v,i)=>attrs[i]+' '+v))
 if(state?.gm)button(record,'Revisar e adicionar · 5.5e',()=>{
 if(state.edition!=='2024'&&!confirm('Usar esta ficha revisada sem converter para a edição da mesa?'))return
 codex.close();if(modal.open)modal.close()
 edit({name:x.name,npc:true,role:'Criatura',hp:x.hp,ac:x.ac,init:x.init,fields:{edition:'2024',sourceId:x.index,bio4:x.hp,...Object.fromEntries(x.stats.map((v,i)=>['a'+i,v]))},notes:'SRD 5.2.1 · página '+x.page+' · Confira as ações no documento original.'})
 })
 }
 }else if(x.hit_points!=null){
 line('ND '+x.challenge_rating,[x.size,x.type,x.alignment,x.xp+' XP'])
 const row=document.createElement('div');row.className='row';record.append(row)
 for(const v of ['CA '+acOf(x),'PV '+x.hit_points+' ('+x.hit_points_roll+')',...keys6.map((k,i)=>attrs[i].slice(0,3).toUpperCase()+' '+x[k])])textNode(row,'b',v)
 if(state?.gm)button(record,'Adicionar à mesa · 5e 2014',()=>{
 if(state.edition!=='5e'&&!confirm('Esta criatura usa a edição de 2014. Adicionar sem converter os valores?'))return
 codex.close();if(modal.open)modal.close()
 edit({name:(alias[x.index]||x.name).slice(0,32),npc:true,role:x.type+' · ND '+x.challenge_rating,hp:x.hit_points,ac:acOf(x),init:Math.floor((x.dexterity-10)/2),fields:{rewardXP:String(x.xp??0),sourceId:x.index,edition:'5e',bio4:x.hit_points,bio6:fmt(x.speed),...Object.fromEntries(keys6.map((k,i)=>['a'+i,x[k]]))},notes:(x.actions||[]).map(a=>a.name+' · '+a.desc).join('\n').slice(0,3000)})
 })
 line('Proficiências',x.proficiencies.map(p=>p.proficiency.name+' +'+p.value))
 for(const [k,title] of Object.entries({speed:'Movimento',senses:'Sentidos',languages:'Idiomas',damage_vulnerabilities:'Vulnerabilidades',damage_resistances:'Resistências',damage_immunities:'Imunidades',condition_immunities:'Condições imunes'}))line(title,x[k])
 for(const [k,title] of Object.entries({special_abilities:'Traços',actions:'Ações',reactions:'Reações',legendary_actions:'Ações lendárias'})){
 if(!x[k]?.length)continue
 textNode(record,'h3',title)
 for(const a of x[k]){
 textNode(record,'b',a.name);line('',a.desc)
 if(state?.gm&&a.attack_bonus!=null)button(record,'Rolar d20 + '+a.attack_bonus,()=>{codex.close();sync({action:'roll',id:state.party.find(t=>t.fields?.sourceId===x.index&&t.id===selected)?.id||'',d:20,mod:a.attack_bonus,label:a.name})})
 }}
 }else{
 for(const [k,label] of Object.entries({full_name:'Atributo',level:'Nível',class:'Classe',classes:'Classes',school:'Escola',casting_time:'Conjuração',range:'Alcance',duration:'Duração',components:'Componentes',material:'Material',cost:'Preço',weight:'Peso',damage:'Dano',armor_class:'CA',properties:'Propriedades',rarity:'Raridade',equipment_category:'Categoria',hit_die:'Dado de vida',saving_throws:'Salvaguardas',proficiencies:'Proficiências',subclasses:'Subclasses',speed:'Movimento',size_description:'Tamanho',age:'Idade',traits:'Traços',language_desc:'Idiomas',ability_score:'Atributo',starting_proficiencies:'Proficiências'}))line(label,x[k])
 if(x.concentration)line('','Concentração')
 if(x.ritual)line('','Ritual')
 line('',Array.isArray(x.desc)?x.desc.join('\n\n'):x.desc);line('Em níveis superiores',x.higher_level)
 if(x.feature)line(x.feature.name,x.feature.desc)
 if(shelf.value==='Classes')button(record,'Consultar habilidades',async()=>{shelf.value='Features';await changeShelf();filter.value=x.name;searchEntries()})
 }
 translateEntry(x)
}
let entries=[],tagFor=()=>'',searchIndex=[]
async function changeShelf(target){
 const id=shelf.value
 manuals.hidden=id!=='Books';browse.hidden=!manuals.hidden
 if(!manuals.hidden)return
 query.value='';record.replaceChildren();hits.textContent='Carregando…'
 try{
 const rows=await collection(id)
 if(shelf.value!==id)return
 classFilter.hidden=id!=='Spells'
 classFilter.replaceChildren(new Option('Todas as classes',''))
 if(id==='Spells'){
 const classes=new Map(rows.flatMap(x=>x.classes||[]).map(c=>[c.index,displayName(c)]))
 for(const [key,label] of [...classes].sort((a,b)=>a[1].localeCompare(b[1],'pt')))classFilter.add(new Option(label,key))
 }
 entries=rows;tagFor=x=>String(x.group??x.challenge_rating??x.class?.name??x.level??x.equipment_category?.name??'')
 const tags=[...new Set(entries.map(tagFor).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt',{numeric:true}))
 filter.hidden=!tags.length;filter.replaceChildren(new Option('Todos',''))
 for(const t of tags)filter.add(new Option((id==='Monsters'?'ND ':id==='Spells'?'Círculo ':'')+t,t))
 versionInfo.textContent=(id==='Legacy35'?'Índice local · D&D 3.5 · ':id==='Custom'?'Campanha · ':id==='Revised'?'SRD 5.2.1 · 5.5e (2024) · ':'SRD 5.1 · 5e 2014 · ')+entries.length+' registros'+(id==='Legacy35'?'':' · Português e inglês')
 searchIndex=entries.map(x=>normalizeText(displayName(x)+' '+(x.name.includes('Dragon')?'dragão ':'')+fmt(x.desc)+' '+fmt(x.type)+' '+fmt(x.classes)+' '+(x.classes||[]).map(displayName).join(' ')+' '+(x.group||'')))
 searchEntries(target)
 }catch(e){hits.textContent=e.message}
}
function searchEntries(target){
 const q=normalizeText(query.value.trim())
 const words=q.split(/\s+/)
 const found=entries.filter((x,i)=>(!filter.value||tagFor(x)===filter.value)&&(classFilter.hidden||!classFilter.value||x.classes?.some(c=>c.index===classFilter.value))&&words.every(w=>searchIndex[i].includes(w)))
 found.sort((a,b)=>Number(normalizeText(displayName(b)).includes(q))-Number(normalizeText(displayName(a)).includes(q)))
 hits.replaceChildren();record.replaceChildren()
 if(!found.length){hits.textContent=shelf.value==='Custom'?'Abra uma ficha e use Guardar no bestiário para salvar um modelo.':'Nenhum resultado. Tente também o nome em inglês.';return}
 for(const x of found)button(hits,displayName(x)+(x.challenge_rating!=null?' · ND '+x.challenge_rating:''),()=>describe(x))
 describe(found.find(x=>x.index===target)||found[0])
}
shelf.onchange=()=>changeShelf();query.oninput=()=>searchEntries();filter.onchange=()=>searchEntries()
books.onclick=()=>codex.showModal()
function openEntry(id){codex.showModal();shelf.value=id.startsWith('rev-')?'Revised':'Monsters';changeShelf(id)}
refBtn.onclick=()=>openEntry(vals.sourceId.value)
let bookUrl
myBook.onchange=async()=>{
 const f=myBook.files[0];if(!f)return
 if(bookUrl)URL.revokeObjectURL(bookUrl)
 bookUrl=URL.createObjectURL(f);reading.replaceChildren()
 const link=textNode(reading,'a','Abrir livro em outra aba');link.href=bookUrl;link.target='_blank'
 const note=textNode(reading,'p','Lendo índice…')
 try{
 const pdf=await openPdf(f),pages=[]
 const input=document.createElement('input');input.placeholder='Buscar nos trechos deste PDF';reading.append(input)
 const results=document.createElement('div');reading.append(results)
 input.oninput=()=>{
 results.replaceChildren();const q=normalizeText(input.value.trim());if(!q)return
 pages.forEach((s,i)=>{const pos=normalizeText(s).indexOf(q);if(pos>=0)button(results,'Pág. '+(i+1)+' · '+s.slice(Math.max(0,pos-35),pos+100),()=>window.open(bookUrl+'#page='+(i+1),'_blank','noopener'))})
 if(!results.children.length)results.textContent='Nenhuma ocorrência no texto já lido.'
 }
 for(let i=1;i<=pdf.numPages;i++){
 if(myBook.files[0]!==f)break
 const page=await pdf.getPage(i);pages.push((await pageText(page)).replace(/\s+/g,' '));page.cleanup()
 note.textContent=i+' / '+pdf.numPages+' páginas lidas'
 }
 await pdf.destroy();input.oninput()
 }catch(e){note.textContent=e.message}
}

