'use strict'
// Taverna das Lendas · Portais, terreno, armadilhas, baús, luz, elevação e anotações no mapa.
;(()=>{
const send=data=>sync({id:'',...data})
const F=()=>state?.ext?.features||{portals:[],terrain:[],chests:[],pins:[]}
const TERRAIN={dificil:['Terreno difícil','🪨'],agua:['Água funda','🌊'],gelo:['Gelo','❄️'],lava:['Lava','🔥'],armadilha:['Armadilha','⚠️'],espinhos:['Espinhos','🌵']}
const at=c=>Cartography.at(c,state.ext)
const where=c=>'coluna '+(at(c).x+1)+', linha '+(at(c).y+1)
let pick=null
function choose(hint,fn){modeBar.textContent=hint+' · Esc cancela';pick=fn}
document.addEventListener('click',ev=>{
 if(!pick||!board.contains(ev.target))return
 ev.stopImmediatePropagation();ev.preventDefault()
 const p=coords(ev),fn=pick
 if(fn(p)!=='more'){pick=null;modeBar.textContent=''}
},true)
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&pick){pick=null;modeBar.textContent=''}})
const reopen=fn=>{document.querySelector('dialog.studio[open]')?.close();fn()}

function mapPanel(){
 const {d,body}=box('Portais, terreno e baús')
 const f=F(),gm=state.gm
 // Minha peça: elevação, luz e visão no escuro
 const mine=state.party.filter(t=>t.edit)
 if(mine.length){
 const box1=detailsBox(body,'Minha peça · altura, luz e visão',!gm)
 const g=ui.cols(box1)
 const who=ui.select(g,'Peça',mine.map(t=>[t.id,t.name]),mine.some(t=>t.id===selected)?selected:mine[0].id)
 const cur=()=>mine.find(t=>t.id===who.value)
 const elev=ui.input(g,'Altura (m, negativo = abaixo)',cur().elev||0,'number'),light=ui.input(g,'Luz carregada (casas)',cur().light||0,'number'),dv=ui.input(g,'Visão no escuro (m)',cur().dv||0,'number')
 who.onchange=()=>{elev.value=cur().elev||0;light.value=cur().light||0;dv.value=cur().dv||0}
 ui.desc(box1,'A altura entra no alcance dos ataques e magias. Uma tocha ilumina 4 casas (6 m de luz plena). Visão no escuro comum: 18 m.')
 const r=ui.row(box1)
 ui.action(r,'Salvar altura',async()=>{await send({action:'lendasElevation',id:who.value,elev:+elev.value})})
 ui.action(r,'Salvar luz e visão',async()=>{await send({action:'lendasSenses',id:who.value,light:+light.value,dv:+dv.value})})
 }
 // Baús
 const chests=detailsBox(body,'Baús · '+(f.chests||[]).length,true)
 for(const x of f.chests||[]){
 const r=ui.row(chests)
 ui.el(r,'span',(x.opened?'🔓 ':x.locked?'🔒 ':'📦 ')+x.label+' · '+where(x.cell)+(x.opened?' · aberto por '+x.opened.by+(x.contents?': '+x.contents:''):x.locked?' · trancado CD '+x.dc:'')+(gm&&!x.opened?' · '+(x.contents||'vazio')+(x.gold?' · '+x.gold+' PO':''):'')).style.flex=1
 if(!x.opened&&mine.length)button(r,'Abrir',async()=>{const t=mine.find(t=>t.id===selected)||mine[0];if(await send({action:'lendasChestOpen',id:t.id,chest:x.id}))reopen(mapPanel)})
 if(gm&&x.locked)button(r,'Destrancar',async()=>{if(await send({action:'lendasChestUnlock',chest:x.id}))reopen(mapPanel)})
 if(gm)button(r,'×',async()=>{if(await send({action:'lendasChest',remove:true,chest:x.id}))reopen(mapPanel)})
 }
 if(!(f.chests||[]).length)ui.desc(chests,'Nenhum baú neste mapa.')
 if(gm){
 const g=ui.cols(chests),label=ui.input(g,'Nome','Baú'),gold=ui.input(g,'PO dentro',0,'number'),dc=ui.input(g,'CD da fechadura',15,'number')
 const contents=ui.input(chests,'Conteúdo (aparece ao abrir)','','area');contents.rows=2
 const locked=ui.input(chests,'Trancado','','checkbox')
 button(chests,'Colocar baú no mapa',()=>{d.close();choose('Clique onde fica o baú',p=>{send({action:'lendasChest',cell:Cartography.cell(p,state.ext),label:label.value,gold:+gold.value,contents:contents.value,locked:locked.checked,dc:+dc.value})})})
 }
 // Anotações
 const pins=detailsBox(body,'Anotações no mapa · '+(f.pins||[]).length)
 for(const x of f.pins||[]){const r=ui.row(pins);ui.el(r,'span',(x.secret?'🔒 ':'📌 ')+x.text+' · '+x.by).style.flex=1;if(gm)button(r,'×',async()=>{if(await send({action:'lendasPin',remove:true,pin:x.id}))reopen(mapPanel)})}
 const pinText=ui.input(pins,'Nova anotação','');pinText.maxLength=300
 const pinSecret=gm?ui.input(pins,'Só o mestre vê','','checkbox'):null
 button(pins,'Prender no mapa',()=>{if(!pinText.value.trim())return alert('Escreva a anotação.');d.close();choose('Clique onde prender a anotação',p=>{send({action:'lendasPin',id:mine.find(t=>t.id===selected)?.id||'',x:p.x,y:p.y,text:pinText.value,secret:pinSecret?.checked})})})
 if(!gm)return
 // Portais
 const portals=detailsBox(body,'Portais e andares · '+(f.portals||[]).length)
 const scenes=state.ext?.scenes||[]
 if(!scenes.length)ui.desc(portals,'Guarde antes as cenas de cada andar em Ambiente → Cenas. O portal leva o grupo para uma cena guardada.')
 for(const p of f.portals||[]){
 const r=ui.row(portals)
 ui.el(r,'span',(p.hidden?'🔒 ':'🌀 ')+p.label+' · '+where(p.cell)+' → '+(scenes.find(x=>x.id===p.scene)?.title||'cena apagada')).style.flex=1
 button(r,'Atravessar (quem está no portal)',()=>{if(confirm('Abrir a cena de destino? Guarde a cena atual antes, se ainda não guardou.'))send({action:'lendasPortalGo',portal:p.id}).then(ok=>ok&&d.close())})
 button(r,'Todo o grupo',()=>{if(confirm('Levar todas as fichas de jogadores?'))send({action:'lendasPortalGo',portal:p.id,everyone:true}).then(ok=>ok&&d.close())})
 button(r,'×',async()=>{if(await send({action:'lendasPortal',remove:true,portal:p.id}))reopen(mapPanel)})
 }
 if(scenes.length){
 const g=ui.cols(portals),scene=ui.select(g,'Leva para',scenes.map(x=>[x.id,x.title])),label=ui.input(g,'Nome','Escada'),to=ui.input(g,'Chegada (número da casa no destino, vazio = posições da cena)','')
 const hidden=ui.input(portals,'Portal escondido dos jogadores','','checkbox')
 button(portals,'Colocar portal no mapa',()=>{d.close();choose('Clique onde fica o portal',p=>{send({action:'lendasPortal',cell:Cartography.cell(p,state.ext),scene:scene.value,label:label.value,to:to.value,hidden:hidden.checked})})})
 }
 // Terreno especial e armadilhas
 const ter=detailsBox(body,'Terreno especial e armadilhas · '+(f.terrain||[]).length)
 const g=ui.cols(ter)
 const kind=ui.select(g,'Tipo',Object.entries(TERRAIN).map(([k,[n,i]])=>[k,i+' '+n]))
 const formula=ui.input(g,'Dano ao entrar (ex.: 2d10)',''),type=ui.input(g,'Tipo de dano','Fogo')
 const save=ui.select(g,'Salvaguarda',[['','Sem teste'],['0','FOR'],['1','DES'],['2','CON'],['3','INT'],['4','SAB'],['5','CAR']],'1'),dc=ui.input(g,'CD',13,'number')
 ui.desc(ter,'Armadilhas ficam escondidas até alguém pisar. Quem entra na casa faz a salvaguarda e sofre o dano na hora (metade no sucesso).')
 const r=ui.row(ter)
 button(r,'Marcar casas',()=>{d.close();choose('Clique nas casas · Esc termina',p=>{send({action:'lendasTerrain',cell:Cartography.cell(p,state.ext),kind:kind.value,formula:formula.value,type:type.value,save:save.value,dc:+dc.value});return 'more'})})
 button(r,'Apagar casas',()=>{d.close();choose('Clique nas casas para limpar · Esc termina',p=>{send({action:'lendasTerrain',cell:Cartography.cell(p,state.ext),remove:true});return 'more'})})
 // Luz
 const lb=detailsBox(body,'Escuridão e luzes · '+(state.ext?.lights||[]).length)
 ui.desc(lb,'Com a escuridão ligada, os jogadores só veem casas iluminadas (luzes do mapa e tochas carregadas) ou ao alcance da visão no escuro. Funciona junto com o raio de visão.')
 const dark=ui.input(lb,'Mapa no escuro','','checkbox');dark.checked=!!state.ext?.dark
 dark.onchange=()=>send({action:'lendasLight',dark:dark.checked})
 const lr=ui.cols(lb),radius=ui.input(lr,'Raio da luz (casas)',4,'number')
 const rr=ui.row(lb)
 button(rr,'Pôr ou tirar luzes',()=>{d.close();choose('Clique para acender ou apagar · Esc termina',p=>{send({action:'lendasLight',cell:Cartography.cell(p,state.ext),r:+radius.value});return 'more'})})
 button(rr,'Apagar todas',()=>send({action:'lendasLight',clear:true}))
 // Tamanho do mapa
 if(gm){
 const C=Cartography.cols(state.ext),R=Cartography.rows(state.ext)
 const sz=detailsBox(body,'Tamanho do mapa · '+C+' × '+R)
 ui.desc(sz,'De '+Cartography.MIN_COLS+' × '+Cartography.MIN_ROWS+' até '+Cartography.MAX_COLS+' × '+Cartography.MAX_ROWS+' casas. O canto de cima à esquerda fica no lugar e tudo o que está no mapa acompanha. Ao diminuir, traga antes as peças para dentro; paredes, pinturas, luzes e marcas que ficarem de fora são apagadas. Uma imagem de fundo estica para o novo formato.')
 const sg=ui.cols(sz),cols=ui.input(sg,'Colunas',C,'number'),rows=ui.input(sg,'Linhas',R,'number')
 cols.min=Cartography.MIN_COLS;cols.max=Cartography.MAX_COLS;rows.min=Cartography.MIN_ROWS;rows.max=Cartography.MAX_ROWS
 const sr=ui.row(sz)
 button(sr,'Mudar tamanho',async()=>{
 const c=+cols.value,r=+rows.value
 if((c<C||r<R)&&!confirm('Diminuir o mapa apaga o que ficar fora de '+c+' × '+r+'. Continuar?'))return
 if(await send({action:'lendasMapSize',cols:c,rows:r}))reopen(mapPanel)
 })
 button(sr,'Padrão 18 × 12',async()=>{if(await send({action:'lendasMapSize',cols:18,rows:12}))reopen(mapPanel)})
 }
}

// Desenho sobre o mapa
function overlay(){
 board.querySelectorAll('.mapFeat').forEach(el=>el.remove())
 const f=F(),e=state.ext||{}
 const put=(cell,txt,cls,title)=>{const el=ui.el(board,'span',txt,'mapFeat '+cls);positionCell(el,cell,e);if(title)el.title=title;return el}
 for(const x of f.terrain||[])put(x.cell,TERRAIN[x.kind]?.[1]||'',
 'terr-'+x.kind+(x.hidden?' hiddenTrap':''),TERRAIN[x.kind]?.[0]+(x.formula?' · '+x.formula:''))
 for(const x of f.portals||[])put(x.cell,'🌀','portal'+(x.hidden?' hiddenTrap':''),x.label)
 for(const x of f.chests||[])put(x.cell,x.opened?'🔓':x.locked?'🔒':'📦','chest',x.label)
 for(const x of f.pins||[])put(Cartography.cell(x,e),'📌','pin'+(x.secret?' hiddenTrap':''),x.text)
 if(state.gm)for(const L of e.lights||[]){const el=put(Cartography.cell(L,e),'💡','light','Luz · '+L.r+' casas');el.style.setProperty('--r',L.r)}
 for(const t of board.querySelectorAll('.token')){
 const c=state.party.find(p=>t.title.startsWith(p.name+' · '))
 if(!c)continue
 t.querySelector('.elevBadge')?.remove()
 if(c.elev)ui.el(t,'small',(c.elev>0?'↑':'↓')+Math.abs(c.elev)+' m','elevBadge')
 }
}
const mb=launch('Portais e baús',mapPanel)
mb.dataset.group='Mapa'
document.querySelector('#toolGroups button.active')?.click()
const baseRender=render
render=function(){baseRender();try{overlay()}catch(e){console.error(e)}}
})()
