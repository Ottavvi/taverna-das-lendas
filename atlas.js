function positionGrid(el,x,y,e){
 const [u,v]=Cartography.point(x,y,e)
 el.style.left=u*100+'%';el.style.top=v*100+'%'
}
// O mesmo, a partir do número da casa.
function positionCell(el,i,e){const p=Cartography.at(i,e);positionGrid(el,p.x,p.y,e)}
function paintAtlas(s){
 drawLayers(s)
 if(mapMode==="area"&&areaCenter)showAreaPreview(areaCenter)
 const e=s.ext,hex=Cartography.hex(e)
 board.classList.toggle('hex',hex)
 if(hex){
 const canvas=ui.el(board,'canvas',null,'lattice')
 // Cada casa ocupa 80 px de largura no desenho, como no mapa padrão.
 canvas.width=80*(Cartography.cols(e)+.5);canvas.height=canvas.width/Cartography.ratio(e)
 const g=canvas.getContext('2d')
 g.strokeStyle='#ffffff48';g.lineWidth=1.3;g.fillStyle=s.gm?'#0a192990':'#0a1929'
 const fog=new Set(s.fog),shade=new Set(s.shade||[])
 for(let i=0;i<Cartography.size(e);i++){
 const {x,y}=Cartography.at(i,e),[u,v]=Cartography.point(x,y,e)
 g.beginPath()
 for(const [dx,dy] of [[0,-2],[1,-1],[1,1],[0,2],[-1,1],[-1,-1]])g.lineTo(u*canvas.width+40*dx,v*canvas.height+80*dy/3)
 g.closePath();if(fog.has(i))g.fill();else if(shade.has(i)){g.save();g.fillStyle='#03060d80';g.fill();g.restore()}if(board.classList.contains('grid'))g.stroke()
 }
 board.querySelectorAll('.token').forEach((t,i)=>positionGrid(t,s.party[i].x,s.party[i].y,e))
 }
 for(const b of e.blocks){
 const wall=ui.el(board,'span',b.type==='wall'?'▦':b.type==='door'?'◆':b.type==='secret'?'▦':'◇','obstacle '+b.type)
 positionCell(wall,b.cell,e)
 }
 if(mapMode)board.querySelectorAll('.token').forEach(t=>t.style.pointerEvents='none')
}
function addAtlasTools(body,d,send){
 const e=state.ext
 const sets=detailsBox(body,'Andares e cenários salvos')
 const title=ui.input(sets,'Nome do andar ou cena')
 button(sets,'Guardar cena atual',()=>send({action:'scene',title:title.value}))
 ui.desc(sets,'Guarda o mapa, posições, obstáculos, visão, clima e marcas. As fichas e a vida são compartilhadas entre as cenas.')
 for(const sc of e.scenes)button(sets,sc.title,()=>{if(confirm('Abrir a cena salva? Salve a atual primeiro se quiser voltar às posições de agora.'))send({action:'scene',entry:sc.id})})
 const panel=detailsBox(body,'Grade, paredes e visão')
 const g=ui.cols(panel),gridType=ui.select(g,'Grade',['Quadrada','Hexagonal'],e.grid||'Quadrada'),range=ui.input(g,'Visão em casas',e.radius||0,'number')
 ui.desc(panel,'Zero desliga o limite. A visão de cada jogador combina suas peças. A névoa cobre o mapa visualmente, mas a imagem de fundo é compartilhada.')
 ui.action(panel,'Salvar visão e grade',()=>send({action:'sight',radius:range.value,grid:gridType.value}))
 ui.desc(panel,'Parede bloqueia visão e movimento. Clique na mesma porta para abrir e outra vez para remover.')
 ui.desc(panel,'Porta secreta aparece como parede para os jogadores até você revelá-la. Revelar transforma a porta secreta em porta comum e avisa no diário.')
 for(const [mode,name] of [['wall','Parede'],['door','Porta'],['secret','Porta secreta'],['reveal','Revelar passagem']])button(panel,name,()=>{d.close();setMode(mode,name+' · clique em casas e depois em Concluir')})
 button(panel,'Limpar obstáculos',()=>send({action:'block',clear:true}))
}
const exitMark=button(studioBar,'Concluir',()=>setMode(''))
modeBar.after(exitMark)
const gmTools=button(studioBar,'Ferramentas do mestre',()=>{tools.hidden=!tools.hidden;gmTools.setAttribute('aria-expanded',String(!tools.hidden))})
studioBar.prepend(gmTools)
const oldBrush=brush.onclick
brush.onclick=()=>{if(!painting)setMode('');oldBrush()}

const layerBar=ui.row(studioBar)
const layerPick=ui.select(layerBar,'Camada',Object.entries(Layers.names))
const brushPick=ui.select(layerBar,'Material',[])
const areaPick=ui.select(layerBar,'Seleção',['Uma casa','Retângulo'])
const paintToggle=launch('Pintar mapa',()=>setMode(mapMode==='tiles'?'':'tiles','Escolha o material e clique no mapa.'))
function resetPaint(){
 firstPoint=null
 board.querySelectorAll('.paintAnchor').forEach(el=>el.remove())
 if(mapMode==='tiles')modeBar.textContent=areaPick.value==='Retângulo'?'Marque dois cantos opostos.':'Clique em uma casa.'
}
layerPick.onchange=()=>{
 brushPick.replaceChildren()
 for(const [value,label] of Object.entries(Layers.choices[layerPick.value]))brushPick.add(new Option(label,value))
 brushPick.add(new Option('Borracha','erase'))
 resetPaint()
}
areaPick.onchange=brushPick.onchange=resetPaint
layerPick.onchange()
let paintBusy=false
async function commitPaint(data){
 if(paintBusy||!state.gm)return
 paintBusy=true
 try{await sync({action:'paintLayer',id:'',version:state.paintingState.version,...data})}
 finally{paintBusy=false;resetPaint()}
}
const undoPaint=button(layerBar,'Desfazer pintura',()=>commitPaint({op:'undo'}))
const redoPaint=button(layerBar,'Refazer pintura',()=>commitPaint({op:'redo'}))
window.refreshPaint=()=>{
 paintToggle.hidden=!state?.gm
 layerBar.hidden=!state?.gm||mapMode!=='tiles'
 undoPaint.disabled=!state?.paintingState?.undo
 redoPaint.disabled=!state?.paintingState?.redo
}
paintToggle.hidden=layerBar.hidden=true
function paintCell(p){
 if(paintBusy||!state.gm)return
 if(areaPick.value==='Retângulo'&&!firstPoint){
 firstPoint=p;onGrid(p,0,'A','measure paintAnchor');modeBar.textContent='Clique no canto oposto.';return
 }
 const start=firstPoint||p
 commitPaint({from:Cartography.cell(start,state.ext),to:Cartography.cell(p,state.ext),layer:layerPick.value,kind:brushPick.value})
}
function drawLayers(s){
 const e=s.ext
 if(!e.tiles?.length)return
 const canvas=ui.el(board,'canvas',null,'lattice paintedTiles')
 board.prepend(canvas)
 canvas.width=80*(Cartography.cols(e)+.5);canvas.height=canvas.width/Cartography.ratio(e)
 const ctx=canvas.getContext('2d'),hex=Cartography.hex(e)
 const order=Object.keys(Layers.names)
 const palettes={stone:['#4c515c','#838b90'],wood:['#633b25','#ae7747'],sand:['#977047','#dec38a'],grass:['#35553c','#698551'],water:['#13526b','#359fae']}
 const sprites={tree:'🌲',bush:'🌿',table:'🪑',bed:'🛏️',chest:'📦',torch:'🔥',rock:'🪨'}
 for(const {cell,kind,layer} of [...e.tiles].sort((a,b)=>order.indexOf(a.layer)-order.indexOf(b.layer))){
 const {x:cx,y:cy}=Cartography.at(cell,e),[u,v]=Cartography.point(cx,cy,e)
 ctx.save();ctx.translate(u*canvas.width,v*canvas.height)
 if(layer==='floor'){
 const gradient=ctx.createLinearGradient(-40,-40,40,40)
 palettes[kind].forEach((c,i)=>gradient.addColorStop(i,c))
 ctx.fillStyle=gradient;ctx.beginPath()
 if(hex)for(const [x,y] of [[0,-2],[1,-1],[1,1],[0,2],[-1,1],[-1,-1]])ctx.lineTo(x*40,y*80/3)
 else ctx.rect(-41.2,-41.2,82.4,82.4)
 ctx.closePath();ctx.fill();ctx.strokeStyle='#15223060';ctx.stroke();ctx.clip()
 ctx.strokeStyle='#ffffff33'
 for(let i=0;i<5;i++){
 const y=i*19-38
 ctx.beginPath();ctx.moveTo(-45,y)
 if(kind==='water')ctx.bezierCurveTo(-12,y-12,12,y+12,45,y)
 else if(kind==='wood'||kind==='stone')ctx.lineTo(45,y)
 else {const x=(cell*7+i*27)%66-33;ctx.moveTo(x,y);ctx.lineTo(x+4,y-6)}
 ctx.stroke()
 }
 }else{
 const [x,y,size]={plants:[-14,-10,40],furniture:[14,2,34],objects:[-7,19,29]}[layer]
 ctx.font=size+'px "Segoe UI Emoji",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.shadowColor='#000a';ctx.shadowBlur=5;ctx.shadowOffsetY=3
 if(kind==='table'){ctx.fillStyle='#925634';ctx.fillRect(x-17,y-12,34,24);ctx.strokeStyle='#d09b66';ctx.strokeRect(x-17,y-12,34,24)}
 else ctx.fillText(sprites[kind],x,y)
 }
 ctx.restore()
 }
}

let areaCenter=null,areaRadius=2,areaShape='sphere'
const shapeNames={sphere:'Esfera / raio',cube:'Cubo',cone:'Cone',line:'Linha'}
// Cone e linha saem da peça selecionada (ou da primeira peça que você controla).
const areaOrigin=()=>state.party.find(t=>t.id===selected)||state.party.find(t=>t.edit)
window.clearAreaPreview=()=>{
 areaCenter=null
 board.querySelectorAll('.areaPreview').forEach(el=>el.remove())
}
function showAreaPreview(p){
 clearAreaPreview()
 if(!Cartography.inside(p,state.ext))return
 areaCenter=p
 const directed=areaShape==='cone'||areaShape==='line',origin=directed?areaOrigin():null
 if(directed&&!origin){modeBar.textContent='Selecione no grupo a peça que conjura.';return}
 const cells=Cartography.area(p,areaRadius,state.ext,state.gm?[]:state.fog,areaShape,origin&&{x:origin.x,y:origin.y})
 for(const i of cells){
 const el=ui.el(board,'span',null,'areaPreview')
 positionCell(el,i,state.ext)
 }
 const names=state.party.filter(c=>cells.includes(Cartography.cell(c,state.ext))).map(c=>c.name)
 const metres=(areaRadius*1.5).toLocaleString('pt-BR')+' m',size=areaShape==='sphere'?'Raio '+metres:areaShape==='cube'?'Cubo de '+metres:shapeNames[areaShape]+' de '+metres+' a partir de '+origin.name
 modeBar.textContent=cells.length?size+' · '+(names.join(', ')||'Nenhum alvo visível'):directed?'Clique em outra casa para apontar a direção':'Centro indisponível'
 if(state.gm&&names.length)button(modeBar,'Resolver área',()=>resolveArea(p,cells,areaRadius,areaShape,origin?.id))
}
launch('Área de magia',()=>{
 const {d,body}=ui.dialog('Prévia de área')
 const shape=ui.select(body,'Formato',Object.entries(shapeNames),areaShape)
 const radius=ui.select(body,'Tamanho na grade',Array.from({length:12},(_,i)=>[String(i+1),((i+1)*1.5).toLocaleString('pt-BR')+' m']),String(areaRadius))
 const help=ui.desc(body,'')
 shape.onchange=()=>{help.textContent={sphere:'Clique no centro. O tamanho é o raio.',cube:'Clique no centro do cubo. O tamanho é a aresta.',cone:'O cone sai da peça selecionada no grupo. Clique para apontar a direção. O tamanho é o comprimento.',line:'A linha sai da peça selecionada no grupo, com 1,5 m de largura. Clique para apontar a direção.'}[shape.value]+' Usa a grade e respeita as paredes. Apenas você vê a prévia. O mestre pode revisar e aplicar dano ou cura após marcar.'}
 shape.onchange()
 button(body,'Marcar no mapa',()=>{areaRadius=Number(radius.value);areaShape=shape.value;d.close();setMode('area',areaShape==='cone'||areaShape==='line'?'Clique para apontar a direção. Use Concluir para remover.':'Selecione o centro da área. Use Concluir para remover.')})
})

function resolveArea(center,cells,radius,shape='sphere',originId){
 const {body,send}=box('Resolver área')
 const {party,edition,turnKey}=state,third=edition==='3.5'
 const grid=ui.cols(body)
 const caster=ui.select(grid,'Origem',orderNames(),originId||(party.some(t=>t.id===selected)?selected:party[0].id))
 // Cone e linha dependem da posição de quem conjura, então a origem fica fixa.
 caster.disabled=!!originId
 const slot=ui.select(grid,'Espaço de magia',[])
 caster.onchange=()=>{
 slot.replaceChildren(new Option('Sem gasto',''))
 const t=party.find(t=>t.id===caster.value),f=t.fields
 if(f?.auto!=='on'||f.edition!==edition)return
 const spent=Options.json(f.poolSpent)
 for(const r of Progression.summary(f,Rules.calc(f,t.role)).resources.filter(r=>r.spell)){
 const left=Math.max(0,r.max-Number(spent[r.key]||0))
 const o=new Option(r.name+' · '+left+' de '+r.max,r.key)
 o.disabled=!left;slot.add(o)
 }
 }
 caster.onchange()
 const range=ui.input(grid,'Alcance até o centro (casas)',6,'number')
 range.disabled=!!originId
 const kind=ui.select(grid,'Efeito',[['damage','Dano'],['heal','Cura']])
 const damageType=ui.select(grid,'Resistência automática',[['','Manual'],'Fogo','Frio','Ácido','Elétrico','Veneno','Trovejante','Radiante','Psíquico','Átrofico','Contundente','Perfurante','Cortante','Força'])
 const formula=ui.input(grid,'Rolagem única','2d6')
 const labels=third?['Fortitude','Reflexos','Vontade']:['Força','Destreza','Constituição','Inteligência','Sabedoria','Carisma']
 const save=ui.select(grid,'Salvaguarda',[['','Sem teste'],...labels.map((v,i)=>[String(i),v])])
 const dc=ui.input(grid,'CD',15,'number')
 const success=ui.select(grid,'Em caso de sucesso',['Metade do dano','Nenhum dano'])
 ui.desc(body,'Confira o alcance, o espaço e os alvos, inclusive aliados. Ajuste resistências e bônus especiais antes de aplicar. Fichas manuais começam com bônus zero.')
 const rows=party.filter(t=>cells.includes(Cartography.cell(t,state.ext))).map(t=>{
 const row=ui.row(body)
 const include=ui.input(row,t.name+' · '+t.hp+' PV','','checkbox');include.checked=true
 const bonus=ui.input(row,'Bônus',0,'number')
 const mode=ui.select(row,'Teste',[['normal','Normal'],['adv','Vantagem'],['dis','Desvantagem']])
 const factor=ui.select(row,'Dano',[['1','Integral'],['0.5','Metade'],['0','Imune'],['2','Dobro']])
 return {t,include,bonus,mode,factor}
 })
 function update(){
 const heal=kind.value==='heal',test=!heal&&save.value!==''
 damageType.disabled=third||heal;save.disabled=heal;dc.disabled=success.disabled=!test
 for(const {t,bonus,mode,factor} of rows){
 bonus.disabled=!test;mode.disabled=!test||third;factor.disabled=heal
 if(test)bonus.value=Rules.saveBonus(t,edition,+save.value)??0
 }
 }
 save.onchange=kind.onchange=update;update()
 const apply=button(body,'Rolar e aplicar aos selecionados',async()=>{
 const targets=rows.filter(r=>r.include.checked).map(({t,bonus,mode,factor})=>({id:t.id,x:t.x,y:t.y,hp:t.hp,bonus:bonus.value,mode:third?'normal':mode.value,factor:factor.value}))
 if(!targets.length)return report(Error('Selecione pelo menos um alvo.'))
 apply.disabled=true
 const ok=await send({action:'areaCast',damageType:damageType.value,id:caster.value,edition,turnKey,x:center.x,y:center.y,radius,shape,range:range.value,kind:kind.value,formula:formula.value,spellSlot:slot.value,save:save.value,negate:success.selectedIndex===1,dc:dc.value,targets})
 if(ok)setMode('')
 else apply.disabled=false
 })
}
