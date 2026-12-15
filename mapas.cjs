'use strict'
// Mapas e masmorras: portais entre cenas, elevação, terreno especial e armadilhas,
// baús, luzes com escuridão e anotações presas ao mapa.
const crypto=require('node:crypto'),geo=require('./geometry.js')
const trim=(v,n=80)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n)
const text=(v,n=400)=>String(v??'').trim().slice(0,n)
function must(ok,msg='Ação reservada ao mestre'){if(!ok)throw Error(msg)}
function int(v,min,max){const n=Number(v);must(Number.isInteger(n)&&n>=min&&n<=max,'Valor fora dos limites');return n}
const TERRAIN={dificil:'Terreno difícil',agua:'Água funda',gelo:'Gelo escorregadio',lava:'Lava',armadilha:'Armadilha',espinhos:'Espinhos'}
const secret=(s,who,line)=>s.log.push([who,line,undefined,undefined,crypto.randomUUID(),{speech:true,audience:[s.gm]}])
const cellOf=(p,e)=>geo.cell(p,e)
const at=(c,e)=>geo.at(c,e)
function data(ext){
 const f=ext.features??={}
 f.portals??=[];f.terrain??=[];f.chests??=[];f.pins??=[]
 ext.lights??=[]
 return f
}
// Distância contando a elevação (em metros, 1,5 m por casa).
function reach(a,b,e){return Math.max(geo.dist(a,b,e),Math.round(Math.abs((Number(a.elev)||0)-(Number(b.elev)||0))/1.5))}

function act(s,a,c,gm,user,l){
 const ext=s.ext??={},f=data(ext)
 switch(a.action){
 case 'lendasPortal':{
 must(gm)
 if(a.remove){f.portals=f.portals.filter(p=>p.id!==a.portal);break}
 const scene=(ext.scenes||[]).find(x=>x.id===a.scene)
 must(scene,'Guarde antes a cena de destino em Ambiente → Cenas.')
 must(f.portals.length<20,'Limite de 20 portais por cena.')
 f.portals.push({id:crypto.randomUUID(),cell:int(a.cell,0,geo.size(ext)-1),scene:scene.id,label:trim(a.label,40)||scene.title,to:a.to==null||a.to===''?null:int(a.to,0,geo.size(scene.options)-1),hidden:!!a.hidden})
 break}
 case 'lendasPortalGo':{
 must(gm)
 const p=f.portals.find(x=>x.id===a.portal);must(p,'Portal não encontrado.')
 const going=s.party.filter(t=>!t.npc&&(a.everyone||geo.dist(t,at(p.cell,ext),ext)<=1))
 must(going.length,'Ninguém está no portal.')
 require('./adventure.cjs').act(s,{action:'scene',entry:p.scene},c,gm,user,()=>false)
 if(p.to!=null){
 const free=[...Array(geo.size(s.ext)).keys()].filter(i=>!(s.ext.blocks||[]).some(b=>b.cell===i&&b.type!=='open')).sort((x,y)=>geo.dist(at(x,s.ext),at(p.to,s.ext),s.ext)-geo.dist(at(y,s.ext),at(p.to,s.ext),s.ext))
 going.forEach((t,i)=>Object.assign(t,at(free[i]??p.to,s.ext)))
 }
 s.log.push(['Mapa',going.map(t=>t.name).join(', ')+' atravessa'+(going.length>1?'m':'')+' '+p.label])
 break}
 case 'lendasElevation':{
 must(c&&(gm||c.owner===user),'Escolha uma peça sua.')
 c.elev=int(a.elev,-60,120)
 if(!c.elev)delete c.elev
 s.log.push([c.name,c.elev?(c.elev>0?'Sobe a '+c.elev+' m':'Desce a '+(-c.elev)+' m'):'Volta ao chão'])
 break}
 case 'lendasSenses':{
 // Luz carregada (tocha, lanterna) e visão no escuro da peça.
 must(c&&(gm||c.owner===user),'Escolha uma peça sua.')
 c.light=int(a.light??0,0,12);c.dv=int(a.dv??0,0,36)
 if(!c.light)delete c.light;if(!c.dv)delete c.dv
 break}
 case 'lendasTerrain':{
 must(gm)
 const cells=(Array.isArray(a.cells)?a.cells:[a.cell]).slice(0,60).map(x=>int(x,0,geo.size(ext)-1))
 f.terrain=f.terrain.filter(t=>!cells.includes(t.cell))
 if(a.remove)break
 must(TERRAIN[a.kind],'Terreno inválido.')
 const entry={kind:a.kind,hidden:a.kind==='armadilha'&&a.hidden!==false}
 if(a.formula){require('./rolling.js').roll(a.formula,()=>1);entry.formula=String(a.formula).replace(/\s/g,'').slice(0,30);entry.type=trim(a.type,20)}
 if(a.save!==''&&a.save!=null){entry.save=int(a.save,0,5);entry.dc=int(a.dc,1,40)}
 must(f.terrain.length+cells.length<=150,'Limite de 150 casas especiais.')
 for(const cell of cells)f.terrain.push({cell,...entry})
 break}
 case 'lendasChest':{
 must(gm)
 if(a.remove){f.chests=f.chests.filter(x=>x.id!==a.chest);break}
 must(f.chests.length<30,'Limite de 30 baús.')
 const entry={cell:int(a.cell,0,geo.size(ext)-1),label:trim(a.label,40)||'Baú',contents:text(a.contents,600),gold:int(a.gold??0,0,1000000),locked:!!a.locked,dc:a.locked?int(a.dc??15,1,40):0}
 const old=a.chest&&f.chests.find(x=>x.id===a.chest)
 if(old)Object.assign(old,entry);else f.chests.push({id:crypto.randomUUID(),...entry,opened:null})
 break}
 case 'lendasChestUnlock':{
 must(gm);const x=f.chests.find(v=>v.id===a.chest);must(x,'Baú não encontrado.');x.locked=false
 s.log.push(['Mapa',x.label+' foi destrancado']);break}
 case 'lendasChestOpen':{
 must(c&&(gm||c.owner===user),'Escolha uma peça sua.')
 const x=f.chests.find(v=>v.id===a.chest);must(x,'Baú não encontrado.')
 must(!x.opened,'Este baú já foi aberto.')
 must(gm||geo.dist(c,at(x.cell,ext),ext)<=1,'Chegue ao lado do baú para abrir.')
 must(!x.locked,'Está trancado (CD '+x.dc+'). Tente abrir a fechadura e peça ao mestre para destrancar.')
 x.opened={by:c.name,at:Date.now()}
 if(x.gold){const w=ext.wallet??={};w[c.id]=(w[c.id]||0)+x.gold}
 s.log.push([c.name,'Abre '+x.label+(x.contents?' · '+x.contents:'')+(x.gold?' · '+x.gold+' PO na carteira':'')])
 break}
 case 'lendasLight':{
 must(gm)
 if(a.dark!=null)ext.dark=!!a.dark
 if(a.clear)ext.lights=[]
 else if(a.cell!=null){
 const cell=int(a.cell,0,geo.size(ext)-1),p=at(cell,ext)
 const old=ext.lights.find(L=>L.x===p.x&&L.y===p.y)
 ext.lights=ext.lights.filter(L=>L!==old)
 if(!old||a.r)ext.lights.push({...p,r:int(a.r??4,1,12)})
 must(ext.lights.length<=30,'Limite de 30 luzes.')
 }
 break}
 case 'lendasMapSize':
 must(gm)
 resize(s,int(a.cols,geo.MIN_COLS,geo.MAX_COLS),int(a.rows,geo.MIN_ROWS,geo.MAX_ROWS),l)
 break
 case 'lendasPin':{
 if(a.remove){must(gm);f.pins=f.pins.filter(x=>x.id!==a.pin);break}
 must(gm||!a.secret,'Só o mestre cria anotações secretas.')
 must(f.pins.length<60,'Limite de 60 anotações.')
 const body=text(a.text,300);must(body,'Escreva a anotação.')
 f.pins.push({id:crypto.randomUUID(),x:int(a.x,0,geo.cols(ext)-1),y:int(a.y,0,geo.rows(ext)-1),text:body,secret:gm&&!!a.secret,by:c?.name||(gm?'Mestre':user)})
 break}
 default:return require('./campanha.cjs').act(s,a,c,gm,user,l)
 }
 return true
}
// Ao entrar numa casa: terreno, armadilha e portal.
function enter(s,t,from,hidden){
 const ext=s.ext||{}
 if(!ext.features||(t.x===from.x&&t.y===from.y))return
 const f=data(ext)
 const cell=cellOf(t,ext)
 const ground=f.terrain.find(x=>x.cell===cell)
 if(ground){
 const name=TERRAIN[ground.kind]
 if(ground.hidden){ground.hidden=false;s.log.push([t.name,'Ativou uma armadilha!'])}
 else if(!ground.formula)s.log.push([t.name,name+(ground.kind==='dificil'?' · cada 1,5 m custa 3 m de movimento':ground.kind==='agua'?' · nadar custa o dobro do movimento':ground.kind==='gelo'?' · teste de DES (Acrobacia) para não cair':'')])
 if(ground.formula||ground.save!=null){
 const G=require('./grimorio.cjs'),legacy=s.edition==='3.5'
 const e={name:name,formula:ground.formula||'',fixed:!!ground.formula&&!/d/.test(ground.formula),type:ground.type||'',
 save:ground.save!=null?{index:legacy?require('./grimorio.js').to35(ground.save):ground.save,success:'half'}:null,dc:ground.dc||0}
 const show=x=>!hidden(x)
 const {results}=G.resolve(s,{name},[t],e,{show})
 for(const line of G.apply(s,results,e,e.dc,s.lendas?.legend))s.log.push(line)
 }
 }
 const portal=f.portals.find(p=>p.cell===cell)
 if(portal)secret(s,t.name,'Chegou ao portal '+portal.label+'. Use Mapa → Portais e baús → Atravessar para levar o grupo.')
}
// O que os jogadores veem: portais e armadilhas escondidos e o conteúdo dos baús ficam com o mestre.
function visible(ext,gm,hidden){
 if(!ext.features)return undefined
 const f={portals:[],terrain:[],chests:[],pins:[],...ext.features}
 if(gm)return f
 return {portals:f.portals.filter(p=>!p.hidden&&!hidden(at(p.cell,ext))).map(({id,cell,label})=>({id,cell,label})),
 terrain:f.terrain.filter(x=>!x.hidden&&!hidden(at(x.cell,ext))).map(({cell,kind})=>({cell,kind})),
 chests:f.chests.filter(x=>!hidden(at(x.cell,ext))).map(x=>({id:x.id,cell:x.cell,label:x.label,locked:x.locked,dc:x.locked?x.dc:undefined,opened:x.opened,contents:x.opened?x.contents:undefined})),
 pins:f.pins.filter(x=>!x.secret&&!hidden(x))}
}
// Muda a largura e a altura do mapa atual. O canto de cima à esquerda fica no lugar, e tudo o que está guardado
// por casa é renumerado. Nenhuma peça pode ficar de fora; o resto que sobrar fora do mapa é descartado.
function resize(s,cols,rows,l){
 const ext=s.ext??={},old={cols:geo.cols(ext),rows:geo.rows(ext)},next={cols,rows}
 if(old.cols===cols&&old.rows===rows)return
 const out=s.party.filter(t=>t.x>=cols||t.y>=rows)
 must(!out.length,'Traga para dentro do novo tamanho: '+out.map(t=>t.name).join(', ')+'.')
 const fits=p=>p.x<cols&&p.y<rows
 const move=i=>{if(i==null)return i;const p=geo.at(i,old);return fits(p)?geo.cell(p,next):undefined}
 let lost=0
 const cells=list=>(list||[]).filter(x=>{const c=move(x.cell);if(c===undefined){lost++;return false}x.cell=c;return true})
 const points=list=>(list||[]).filter(x=>fits(x)||!++lost)
 // Névoa: se o mapa todo estava coberto, a parte nova também nasce coberta.
 const allFog=s.fog?.length>=geo.size(old)
 s.fog=allFog?Array.from({length:cols*rows},(_,i)=>i):(s.fog||[]).map(move).filter(x=>x!=null)
 ext.blocks=cells(ext.blocks);ext.tiles=cells(ext.tiles)
 if(ext.features){
 const f=data(ext)
 f.portals=cells(f.portals);f.terrain=cells(f.terrain);f.chests=cells(f.chests);f.pins=points(f.pins)
 }
 if(ext.lights)ext.lights=points(ext.lights)
 if(ext.marks)ext.marks=points(ext.marks)
 // Portas ligadas a enigmas, alavancas e registros da crônica.
 for(const x of [...(l?.puzzles||[]),...(l?.levers||[])])if(x.door!=null){const c=move(x.door);x.door=c===undefined?null:c}
 for(const x of Object.values(l?.entryLinks||{}))if(x.cell!=null){const c=move(x.cell);x.cell=c===undefined?null:c}
 if(l?.camera&&!fits(l.camera))delete l.camera
 // Tamanho padrão volta a não ser gravado, como nas mesas antigas.
 ext.cols=cols===18&&rows===12?null:cols;ext.rows=cols===18&&rows===12?null:rows
 require('./layers').reset(s)
 s.log.push(['Mapa','O mapa agora tem '+cols+' × '+rows+' casas'+(lost?' · '+lost+' ite'+(lost>1?'ns':'m')+' ficou de fora e foi removido':'')])
}
module.exports={act,enter,visible,reach,resize,TERRAIN}
