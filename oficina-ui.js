'use strict'
// Taverna das Lendas · Favoritos e acessibilidade (10), Evolução e histórias (14), Magias próprias (15),
// Notas do escudo (16), câmera, efeitos e cenário destrutível (17), Enciclopédia (18),
// personalidades de PdM (19) e Trocas e cofre (20).
;(()=>{
const L=()=>state?.lendas||{}
const send=data=>sync({id:'',...data})
const reopen=fn=>{document.querySelector('dialog.studio[open]')?.close();fn()}
const login=()=>state?.user||'eu'
const store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}}
let pick=null
document.addEventListener('click',ev=>{if(!pick||!board.contains(ev.target))return;ev.stopImmediatePropagation();ev.preventDefault();const fn=pick;pick=null;modeBar.textContent='';fn(coords(ev))},true)
const choose=(hint,fn)=>{modeBar.textContent=hint+' · Esc cancela';pick=fn}
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&pick){pick=null;modeBar.textContent=''}})

// ───────────── 10 · Favoritos e acessibilidade ─────────────
const favKey=()=>'taverna-favoritos:'+login()
const prefKey='taverna-acesso'
function applyPrefs(){
 const p=store.get(prefKey,{})
 document.body.classList.toggle('lessMotion',!!p.motion)
 document.body.classList.toggle('highContrast',!!p.contrast)
 document.body.classList.toggle('bigText',!!p.big)
}
function markFavs(){
 const favs=new Set(store.get(favKey(),[]))
 for(const b of studioBar.querySelectorAll(':scope>button[data-group]'))b.dataset.fav=favs.has(b.textContent.split(' · ')[0])?'1':''
}
function organize(){
 const {body}=box('Organizar ferramentas')
 ui.desc(body,'Marque as ferramentas que você usa mais. Elas ficam no grupo ★ Favoritos, salvo para a sua conta neste navegador.')
 const favs=new Set(store.get(favKey(),[]))
 const grid=ui.el(body,'div',null,'favGrid')
 for(const b of studioBar.querySelectorAll(':scope>button[data-group]')){
 const name=b.textContent.split(' · ')[0];if(name==='★ Organizar')continue
 const c=ui.input(grid,name+' · '+b.dataset.group,'','checkbox');c.checked=favs.has(name)
 c.onchange=()=>{c.checked?favs.add(name):favs.delete(name);store.set(favKey(),[...favs]);markFavs()}
 }
 ui.el(body,'h3','Leitura e movimento')
 const p=store.get(prefKey,{})
 for(const [k,label] of [['motion','Menos animação (sem clima animado, efeitos e dados rolando)'],['contrast','Contraste alto'],['big','Letra maior']]){
 const c=ui.input(body,label,'','checkbox');c.checked=!!p[k]
 c.onchange=()=>{p[k]=c.checked;store.set(prefKey,p);applyPrefs()}
 }
 ui.desc(body,'Atalhos: Tab percorre os botões, Enter ou Espaço ativa, Esc fecha janelas e cancela a marcação no mapa.')
}
const favChip=button(document.querySelector('#toolGroups'),'★ Favoritos',()=>{
 localStorage.setItem('lendas-grupo','★ Favoritos');markFavs()
 for(const c of document.querySelector('#toolGroups').children){const on=c===favChip;c.classList.toggle('active',on);c.setAttribute('aria-selected',String(on))}
 for(const b of studioBar.querySelectorAll(':scope>button[data-group]'))b.classList.toggle('offGroup',b.dataset.fav!=='1'&&b.textContent!=='★ Organizar')
})
favChip.dataset.group='★ Favoritos';favChip.setAttribute('role','tab')
applyPrefs()

// ───────────── 14 · Evolução e histórias ─────────────
const JOBS=['Bárbaro','Bardo','Bruxo','Clérigo','Druida','Feiticeiro','Guerreiro','Ladino','Mago','Monge','Paladino','Patrulheiro']
function line(f,job,n){
 try{
 const r=Rules.calc({...f,level:String(n),baseJob:job},job)
 const slots=Progression.summary({...f,level:String(n),baseJob:job},r).resources.filter(x=>x.spell).map(x=>x.max).join('/')
 const c=r.casters[0],dc=c?(state.edition==='3.5'?'—':8+r.prof+Rules.mod(r.stats[c.attr])):'—'
 return [n,r.hp,state.edition==='3.5'?'BBA '+r.bab:'+'+r.prof,r.melee,dc,slots||'—']
 }catch{return [n,'?','?','?','?','?']}
}
function evolution(){
 const {body}=box('Evolução do personagem')
 const mine=state.party.filter(t=>t.edit&&t.fields?.auto==='on')
 if(!mine.length){ui.desc(body,'Use uma ficha automática (Ficha → Automática) para simular a evolução.');storyBox(body);return}
 const g=ui.cols(body)
 const who=ui.select(g,'Ficha',mine.map(t=>[t.id,t.name]),mine.some(t=>t.id===selected)?selected:mine[0].id)
 const jobA=ui.select(g,'Configuração A',JOBS),jobB=ui.select(g,'Configuração B',[['','Sem comparação'],...JOBS])
 const out=ui.el(body,'div',null,'evoTable')
 function draw(){
 const t=mine.find(x=>x.id===who.value),f=t.fields
 out.replaceChildren()
 const table=ui.el(out,'table'),head=table.insertRow()
 const cols=['Nível','PV','Prof.','Ataque','CD','Espaços']
 for(const h of jobB.value?['Nível',...cols.slice(1).map(c=>c+' A'),...cols.slice(1).map(c=>c+' B')]:cols)ui.el(head,'th',h)
 const current=Number(f.level)||1
 for(let n=1;n<=20;n++){
 const row=table.insertRow();if(n===current)row.className='evoNow'
 const a=line(f,jobA.value,n),b=jobB.value?line(f,jobB.value,n).slice(1):[]
 for(const v of [...a,...b])row.insertCell().textContent=v
 }
 ui.desc(out,'Simulação com os atributos atuais da ficha, sem aumentos de atributo nem talentos futuros. A linha destacada é o nível atual. Espaços: quantidade por círculo.')
 }
 jobA.value=mine.find(x=>x.id===who.value)?.role&&JOBS.includes(mine.find(x=>x.id===who.value).role)?mine.find(x=>x.id===who.value).role:jobA.value
 for(const el of [who,jobA,jobB])el.onchange=draw
 draw();storyBox(body)
}
const STORY={
 origem:['cresceu num porto cheio de contrabandistas','foi criado por monges numa montanha isolada','é filho de ferreiros de uma vila de fronteira','sobreviveu sozinho depois que a caravana da família foi atacada','foi aprendiz de um curandeiro itinerante','serviu como escudeiro de um cavaleiro caído em desgraça','nasceu numa família nobre que perdeu tudo','viveu entre caçadores nas florestas do norte'],
 traco:['fala baixo, mas nunca desiste de uma discussão','coleciona pequenas pedras de cada lugar que visita','ri alto nas piores horas','anota tudo num caderno gasto','desconfia de quem é educado demais','cantarola quando está nervoso','divide a última ração sem pensar duas vezes','acorda antes de todo mundo'],
 ideal:['Liberdade: ninguém deveria viver acorrentado','Lealdade: o grupo vem antes de tudo','Conhecimento: todo segredo merece ser descoberto','Redenção: todos merecem uma segunda chance','Justiça: quem erra paga, seja quem for','Glória: quer que cantem o seu nome'],
 vinculo:['procura o irmão desaparecido há dez anos','deve a vida a uma velha sacerdotisa','guarda a espada quebrada do mestre','jurou proteger a vila onde cresceu','carrega uma carta que nunca teve coragem de abrir','quer reconstruir a casa da família'],
 defeito:['não resiste a uma aposta','esconde um crime do passado','confia demais em quem elogia','perde a cabeça quando é chamado de covarde','tem medo de lugares fechados','mente sobre a própria origem']
}
const pickOne=a=>a[Math.floor(Math.random()*a.length)]
function storyBox(body){
 const sb=detailsBox(body,'Gerador de história e personalidade')
 const out=ui.el(sb,'p','','lendasRiddle')
 const gen=()=>{out.textContent='Origem: '+pickOne(STORY.origem)+'. Traço: '+pickOne(STORY.traco)+'. Ideal: '+pickOne(STORY.ideal)+'. Vínculo: '+pickOne(STORY.vinculo)+'. Defeito: '+pickOne(STORY.defeito)+'.'}
 gen()
 const r=ui.row(sb)
 button(r,'Sortear de novo',gen)
 button(r,'Copiar',()=>navigator.clipboard?.writeText(out.textContent))
}

// ───────────── 15 · Magias próprias ─────────────
function homebrewPanel(){
 const {body}=box('Magias próprias')
 const list=L().homebrew?.spells||[]
 ui.desc(body,'As magias criadas aqui entram no Grimório desta campanha como as do SRD: alcance, área, salvaguarda, ataque, dano por círculo e concentração. Para os jogadores usarem, escrevam o nome na ficha.')
 for(const x of list){
 const r=ui.row(body)
 ui.el(r,'span',x.name+' · '+(x.level?x.level+'º círculo':'truque')+(x.damage?' · '+Object.values(x.damage[0].damage_at_slot_level||x.damage[0].damage_at_character_level)[0]+' '+x.damage[0].damage_type.name:x.heal_at_slot_level?' · cura':'')).style.flex=1
 button(r,'Editar',()=>{document.querySelector('dialog.studio[open]')?.close();editor(x)})
 button(r,'×',async()=>{if(confirm('Apagar '+x.name+'?')&&await send({action:'lendasHomebrewSpell',remove:true,index:x.index}))reopen(homebrewPanel)})
 }
 ui.action(body,'Nova magia',()=>{document.querySelector('dialog.studio[open]')?.close();editor()})
}
function editor(x){
 const {body,send:go}=box(x?'Editar · '+x.name:'Nova magia')
 const dmg=x?.damage?.[0],table=dmg?.damage_at_slot_level||dmg?.damage_at_character_level||x?.heal_at_slot_level||{}
 const first=Object.values(table)[0]||'',second=Object.values(table)[1]||''
 const g=ui.cols(body)
 const name=ui.input(g,'Nome',x?.name||''),level=ui.select(g,'Círculo',[['0','Truque'],...[1,2,3,4,5,6,7,8,9].map(n=>[String(n),n+'º'])],String(x?.level??1))
 const range=ui.input(g,'Alcance (m)',x?Math.round(Grimorio.feet(x.range)*0.3):18,'number'),self=ui.input(g,'Pessoal (parte de quem conjura)','','checkbox');self.checked=x?.range==='Self'
 const shape=ui.select(g,'Área',[['','Sem área'],['sphere','Raio'],['cube','Cubo'],['cone','Cone'],['line','Linha']],x?.area_of_effect?.type||'')
 const areaM=ui.input(g,'Tamanho da área (m)',x?.area_of_effect?Math.round(x.area_of_effect.size*0.3):6,'number')
 const attack=ui.select(g,'Ataque',[['','Sem jogada de ataque'],['ranged','À distância'],['melee','Corpo a corpo']],x?.attack_type||'')
 const save=ui.select(g,'Salvaguarda',[['','Sem salvaguarda'],['0','FOR'],['1','DES'],['2','CON'],['3','INT'],['4','SAB'],['5','CAR']],x?.dc?String(['str','dex','con','int','wis','cha'].indexOf(x.dc.dc_type.index)):'')
 const half=ui.input(g,'Metade do dano no sucesso','','checkbox');half.checked=x?.dc?.dc_success==='half'
 const formula=ui.input(g,'Dano ou cura (ex.: 3d8, 2d4+MOD)',first)
 const per=ui.input(g,'A mais por círculo (ex.: 1d8)',(()=>{const a=first.match(/^(\d+)d/),b=second.match(/^(\d+)d(\d+)/);return a&&b&&+b[1]>+a[1]&&x?.level?(+b[1]-+a[1])+'d'+b[2]:''})())
 const type=ui.select(g,'Tipo de dano',['',...Object.values(Grimorio.DAMAGE)],dmg?.damage_type?.name||'')
 const heal=ui.input(g,'É cura','','checkbox');heal.checked=!!x?.heal_at_slot_level
 const conc=ui.input(g,'Concentração','','checkbox');conc.checked=!!x?.concentration
 const ct=ui.input(g,'Tempo de conjuração',x?.casting_time||'1 action'),dur=ui.input(g,'Duração',x?.duration||'Instantaneous')
 const classes=ui.el(body,'div',null,'grimRow');ui.el(classes,'b','Classes')
 const jobs=Object.values(Grimorio.CLASSES).map(c=>{const i=ui.input(classes,c,'','checkbox');i.checked=!!x?.classes?.some(v=>Grimorio.CLASSES[v.index]===c);return [c,i]})
 const desc=ui.input(body,'Descrição',x?.desc?.[0]||'','area');desc.rows=4
 ui.action(body,'Salvar magia',async()=>{
 if(await go({action:'lendasHomebrewSpell',index:x?.index,name:name.value,level:+level.value,rangeM:+range.value,self:self.checked,areaShape:shape.value,areaM:+areaM.value,attack:attack.value,save:save.value,half:half.checked,
 formula:formula.value,perSlot:per.value,type:type.value,heal:heal.checked,concentration:conc.checked,castingTime:ct.value,duration:dur.value,desc:desc.value,classes:jobs.filter(([,i])=>i.checked).map(([c])=>c)}))homebrewPanel()
 })
}

// ───────────── 16 · Notas do escudo ─────────────
function shieldNotes(){
 const {body}=box('Notas do escudo')
 ui.desc(body,'Só você vê. Fixe no topo as regras da casa, segredos e lembretes que consulta durante a sessão.')
 const notes=[...(L().shieldNotes||[])].sort((a,b)=>b.pinned-a.pinned)
 for(const n of notes){
 const card=detailsBox(body,(n.pinned?'📌 ':'')+(n.title||'Nota'),n.pinned)
 ui.el(card,'p',n.text)
 const r=ui.row(card)
 button(r,n.pinned?'Desafixar':'Fixar',async()=>{if(await send({action:'lendasShieldNote',note:n.id,title:n.title,text:n.text,pinned:!n.pinned}))reopen(shieldNotes)})
 button(r,'Apagar',async()=>{if(await send({action:'lendasShieldNote',note:n.id,remove:true}))reopen(shieldNotes)})
 }
 const add=detailsBox(body,'Nova nota',!notes.length)
 const t=ui.input(add,'Título',''),x=ui.input(add,'Texto','','area');x.rows=4
 const pin=ui.input(add,'Fixar no topo','','checkbox')
 ui.action(add,'Guardar',async()=>{if(await send({action:'lendasShieldNote',title:t.value,text:x.value,pinned:pin.checked}))reopen(shieldNotes)})
}

// ───────────── 17 · Câmera e cenário ─────────────
function scenePanel(){
 const {d,body}=box('Câmera e cenário')
 ui.desc(body,'Chamar a atenção leva a tela de todos para um ponto do mapa (quem desligou em Organizar ferramentas não é movido). Derrubar transforma uma parede ou porta em escombros.')
 const r=ui.row(body)
 button(r,'Chamar a atenção para um ponto',()=>{d.close();choose('Clique no ponto do mapa',p=>send({action:'lendasCamera',x:p.x,y:p.y}))})
 button(r,'Derrubar parede ou porta',()=>{d.close();choose('Clique na parede ou porta',p=>send({action:'lendasBreak',cell:Cartography.cell(p,state.ext)}))})
 const p=store.get(prefKey,{})
 const follow=ui.input(body,'Seguir a câmera do mestre nesta tela','','checkbox');follow.checked=!p.noCamera
 follow.onchange=()=>{p.noCamera=!follow.checked;store.set(prefKey,p)}
}
let seenCamera=0,seenFx=0
function camera(){
 const c=L().camera
 if(!c||c.at<=seenCamera)return
 const first=!seenCamera;seenCamera=c.at
 if(first&&Date.now()-c.at>5000)return
 if(store.get(prefKey,{}).noCamera)return
 const el=ui.el(board,'span',null,'mapFeat cameraPing');positionGrid(el,c.x,c.y,state.ext)
 el.scrollIntoView({block:'center',inline:'center',behavior:store.get(prefKey,{}).motion?'auto':'smooth'})
 setTimeout(()=>el.remove(),2200)
}
const FX={golpe:'💥',flecha:'➶',raio:'✦',magia:'✦',area:'✸',cura:'✚'}
function effects(){
 const f=L().fx
 if(!f||f.at<=seenFx)return
 const first=!seenFx;seenFx=f.at
 if(first&&Date.now()-f.at>4000||store.get(prefKey,{}).motion)return
 const spot=(x,y)=>{const el=ui.el(board,'span',null,'mapFeat');positionGrid(el,x,y,state.ext);return el}
 const a=spot(f.from.x,f.from.y)
 for(const to of f.to){
 const b=spot(to.x,to.y)
 const shot=ui.el(board,'span',FX[f.kind]||'✦','mapFeat fxShot fx-'+f.kind+(f.type?' fxType-'+Grimorio.norm(f.type):''))
 positionGrid(shot,f.from.x,f.from.y,state.ext)
 shot.style.setProperty('--dx',(b.offsetLeft-a.offsetLeft)+'px');shot.style.setProperty('--dy',(b.offsetTop-a.offsetTop)+'px')
 b.remove();setTimeout(()=>shot.remove(),1300)
 }
 a.remove()
}

// ───────────── 18 · Enciclopédia ─────────────
const KINDS=['Lugar','Pessoa','Facção','Religião','Divindade','Idioma','Linhagem','Evento histórico','Criatura','Objeto','Reino','Guerra','Aliança']
function encyclopedia(){
 const {body}=box('Enciclopédia do mundo')
 const pages=state.ext?.pages||[]
 const g=ui.cols(body)
 const q=ui.input(g,'Buscar',''),kind=ui.select(g,'Tipo',[['','Todos'],...[...new Set([...KINDS,...pages.map(p=>p.kind).filter(Boolean)])]])
 const view=ui.select(g,'Mostrar',[['list','Verbetes'],['time','Linha do tempo histórica'],['tree','Árvore de origens']])
 const out=ui.el(body,'div',null,'lendasList')
 const byId=Object.fromEntries(pages.map(p=>[p.id,p]))
 const children=id=>pages.filter(p=>p.parents?.includes(id))
 // [[Título]] vira atalho para o verbete.
 function rich(el,txt){
 for(const part of String(txt||'').split(/(\[\[[^\]]+\]\])/)){
 const m=part.match(/^\[\[(.+)\]\]$/),target=m&&pages.find(p=>p.title.toLowerCase()===m[1].toLowerCase())
 if(target){const a=ui.el(el,'a',m[1]);a.href='#';a.onclick=ev=>{ev.preventDefault();q.value=target.title;draw()}}else el.append(m?m[1]:part)
 }
 }
 function card(p,parent=out){
 const c=detailsBox(parent,(p.secret?'🔒 ':'')+(p.kind?p.kind+' · ':'')+p.title+(p.year!=null?' · ano '+p.year:''),pages.length<6||q.value&&p.title.toLowerCase()===q.value.toLowerCase())
 rich(ui.el(c,'p'),p.text)
 if(p.parents?.length)ui.desc(c,'Origem: '+p.parents.map(id=>byId[id]?.title).filter(Boolean).join(', '))
 const kids=children(p.id);if(kids.length)ui.desc(c,'Dá origem a: '+kids.map(k=>k.title).join(', '))
 if(state.gm){
 const e=ui.cols(c),year=ui.input(e,'Ano',p.year??'','number')
 const parents=ui.select(e,'Origem (segure Ctrl para várias)',pages.filter(x=>x.id!==p.id).map(x=>[x.id,x.title]));parents.multiple=true
 for(const o of parents.options)o.selected=!!p.parents?.includes(o.value)
 button(c,'Salvar ano e origem',()=>send({action:'page',entry:p.id,kind:p.kind,title:p.title,text:p.text,secret:p.secret,year:year.value,parents:[...parents.selectedOptions].map(o=>o.value)}))
 }
 }
 function draw(){
 out.replaceChildren()
 const n=q.value.trim().toLowerCase()
 const list=pages.filter(p=>(!kind.value||p.kind===kind.value)&&(!n||(p.title+' '+p.text).toLowerCase().includes(n)))
 if(!list.length)ui.desc(out,'Nada encontrado.'+(state.gm?' Crie verbetes abaixo ou em Mundo → Crônicas.':''))
 if(view.value==='time'){for(const p of list.filter(p=>p.year!=null).sort((a,b)=>a.year-b.year))card(p);const sem=list.filter(p=>p.year==null).length;if(sem)ui.desc(out,sem+' verbete(s) sem ano.');return}
 if(view.value==='tree'){
 const roots=list.filter(p=>!p.parents?.length)
 const walk=(p,parent,depth)=>{if(depth>6)return;const box=detailsBox(parent,p.title+(p.kind?' · '+p.kind:''),depth<2);for(const k of children(p.id))walk(k,box,depth+1)}
 for(const r of roots)walk(r,out,0);return
 }
 for(const p of list.sort((a,b)=>a.title.localeCompare(b.title)))card(p)
 }
 for(const el of [q,kind,view])el.oninput=el.onchange=draw
 draw()
 if(state.gm){
 const add=detailsBox(body,'Novo verbete')
 const e=ui.cols(add),k=ui.select(e,'Tipo',KINDS),t=ui.input(e,'Título',''),y=ui.input(e,'Ano (opcional)','','number')
 const x=ui.input(add,'Texto (use [[Título]] para ligar verbetes)','','area');x.rows=4
 const sec=ui.input(add,'Secreto','','checkbox')
 ui.action(add,'Criar verbete',async()=>{if(await send({action:'page',kind:k.value,title:t.value,text:x.value,secret:sec.checked,year:y.value}))reopen(encyclopedia)})
 }
}

// ───────────── 19 · Personalidades ─────────────
function personas(){
 const {body}=box('Personalidade dos PdM')
 const npcs=state.party.filter(t=>t.npc)
 if(!npcs.length){ui.desc(body,'Nenhum PdM na mesa.');return}
 ui.desc(body,'A IA local usa estes dados quando você pede uma fala do PdM em Memórias → PdM. Só você vê.')
 const who=ui.select(body,'PdM',npcs.map(t=>[t.id,t.name]))
 const out=ui.el(body,'div')
 function draw(){
 out.replaceChildren()
 const p=L().npcs?.[who.value]||{}
 const f={personality:ui.input(out,'Personalidade',p.personality||'','area'),voice:ui.input(out,'Jeito de falar',p.voice||''),goals:ui.input(out,'O que quer',p.goals||''),fears:ui.input(out,'O que teme',p.fears||'')}
 f.personality.rows=3
 ui.action(out,'Guardar',()=>send({action:'lendasNpcProfile',target:who.value,...Object.fromEntries(Object.entries(f).map(([k,v])=>[k,v.value]))}))
 }
 who.onchange=draw;draw()
}

// ───────────── 20 · Trocas, cofre e itens misteriosos ─────────────
const gearOf=t=>{try{const v=JSON.parse(t.fields?.gear||'[]');return Array.isArray(v)?v:[]}catch{return []}}
function trade(){
 const {body}=box('Trocas e cofre do grupo')
 const mine=state.party.filter(t=>t.edit)
 if(mine.length){
 const g=ui.cols(body)
 const who=ui.select(g,'Personagem',mine.map(t=>[t.id,t.name]),mine.some(t=>t.id===selected)?selected:mine[0].id)
 const item=ui.select(g,'Item',[]),qty=ui.input(g,'Quantidade',1,'number')
 const to=ui.select(g,'Para',[])
 const fill=()=>{
 const t=mine.find(x=>x.id===who.value)
 item.replaceChildren(...gearOf(t).map(i=>new Option(i.name+' · '+(i.qty||1)+(i.on?' (equipado)':''),i.name)))
 to.replaceChildren(...state.party.filter(x=>x.id!==t.id&&!x.npc).map(x=>new Option(x.name,x.id)))
 }
 who.onchange=fill;fill()
 const r=ui.row(body)
 button(r,'Entregar',async()=>{if(await send({action:'lendasGive',id:who.value,to:to.value,item:item.value,qty:+qty.value}))reopen(trade)})
 button(r,'Guardar no cofre',async()=>{if(await send({action:'lendasVaultPut',id:who.value,item:item.value,qty:+qty.value}))reopen(trade)})
 const vault=detailsBox(body,'Cofre do grupo · '+(L().vault||[]).length,true)
 if(!(L().vault||[]).length)ui.desc(vault,'Vazio.')
 for(const v of L().vault||[]){
 const row=ui.row(vault);ui.el(row,'span',v.name+' · '+v.qty+' · '+v.weight+' kg cada').style.flex=1
 button(row,'Pegar 1',async()=>{if(await send({action:'lendasVaultTake',id:who.value,item:v.name,qty:1}))reopen(trade)})
 if(v.qty>1)button(row,'Pegar tudo',async()=>{if(await send({action:'lendasVaultTake',id:who.value,item:v.name,qty:v.qty}))reopen(trade)})
 }
 }
 if(!state.gm)return
 const sec=detailsBox(body,'Itens misteriosos (mestre)')
 ui.desc(sec,'Cadastre o nome verdadeiro, a qualidade, os usos e a maldição escondida de um item da mochila. O jogador continua vendo o nome de fachada até você identificar.')
 const g=ui.cols(sec)
 const holder=ui.select(g,'Ficha',state.party.filter(t=>!t.npc).map(t=>[t.id,t.name])),it=ui.select(g,'Item',[])
 const real=ui.input(g,'Nome verdadeiro',''),quality=ui.input(g,'Qualidade',''),uses=ui.input(g,'Usos (cargas ou durabilidade)','','number'),curse=ui.input(sec,'Maldição escondida','')
 const fill=()=>{const t=state.party.find(x=>x.id===holder.value);it.replaceChildren(...(t?gearOf(t):[]).map(i=>new Option(i.name,i.name)))}
 holder.onchange=fill;fill()
 const r=ui.row(sec)
 button(r,'Guardar segredo',()=>send({action:'lendasItemSecret',target:holder.value,item:it.value,real:real.value,quality:quality.value,uses:uses.value,curse:curse.value}))
 for(const [tid,bag] of Object.entries(L().itemSecrets||{}))for(const [name,v] of Object.entries(bag)){
 const t=state.party.find(x=>x.id===tid);if(!t)continue
 const row=ui.row(sec);ui.el(row,'span',t.name+' · '+name+(v.real?' → '+v.real:'')+(v.curse?' · amaldiçoado':'')).style.flex=1
 button(row,'Identificar',async()=>{if(await send({action:'lendasIdentify',target:tid,item:name}))reopen(trade)})
 }
}

const tools=[['★ Organizar',organize,'Sessão'],['Evolução',evolution,'Jogo'],['Trocas e cofre',trade,'Jogo'],['Câmera e cenário',scenePanel,'Mapa'],['Enciclopédia',encyclopedia,'Mundo'],['Magias próprias',homebrewPanel,'Mestre'],['Notas do escudo',shieldNotes,'Mestre'],['Personalidades',personas,'Mestre']]
const made=tools.map(([n,fn,g])=>{const b=launch(n,fn);b.dataset.group=g;return [b,g]})
document.querySelector('#toolGroups button.active')?.click()
const baseRender=render
render=function(){
 baseRender()
 for(const [b,g] of made)if(g==='Mestre')b.hidden=!state.gm
 for(const b of studioBar.querySelectorAll(':scope>button[data-group]'))if(b.textContent==='Câmera e cenário')b.hidden=!state.gm
 markFavs()
 if(localStorage.getItem('lendas-grupo')==='★ Favoritos')for(const b of studioBar.querySelectorAll(':scope>button[data-group]'))b.classList.toggle('offGroup',b.dataset.fav!=='1'&&b.textContent!=='★ Organizar')
 try{camera();effects()}catch(e){console.error(e)}
}
})()
