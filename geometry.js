// Geometria compartilhada pelo navegador e pelo servidor.
const Cartography=(()=>{
 // Cada mapa tem largura e altura próprias (padrão 18 × 12). As casas são numeradas linha a linha: x + colunas × y.
 const MAX_COLS=40,MAX_ROWS=30,MIN_COLS=8,MIN_ROWS=6
 const cols=e=>e?.cols||18,rows=e=>e?.rows||12,size=e=>cols(e)*rows(e)
 const at=(i,e)=>({x:i%cols(e),y:Math.floor(i/cols(e))})
 const inside=(p,e)=>p.x>=0&&p.y>=0&&p.x<cols(e)&&p.y<rows(e)
 const hex=e=>e?.grid==='Hexagonal'
 // Proporção da tela do mapa (largura / altura). No padrão, 1,5 nos dois tipos de grade.
 const ratio=e=>hex(e)?(cols(e)+.5)/(rows(e)+1/3):cols(e)/rows(e)
 const point=(x,y,e)=>hex(e)?[(x+.5+.5*(y%2))/(cols(e)+.5),(.6666667+y)/(rows(e)+1/3)]:[(x+.5)/cols(e),(y+.5)/rows(e)]
 function locate(u,v,e){
 if(!hex(e))return {x:Math.floor(u*cols(e)),y:Math.floor(v*rows(e))}
 let distance=Infinity,best
 const cx=Math.floor(u*(cols(e)+.5)),cy=Math.floor(v*(rows(e)+1/3))
 for(let y=Math.max(0,cy-2);y<=Math.min(rows(e)-1,cy+1);y++)for(let x=Math.max(0,cx-2);x<=Math.min(cols(e)-1,cx+1);x++){
 const [a,b]=point(x,y,e),d=((a-u)*1.5)**2+(b-v)**2
 if(d<distance){best={x,y};distance=d}
 }
 return best
 }
 function dist(a,b,e){
 if(!hex(e))return Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))
 const q=t=>t.x-Math.floor(t.y/2),dx=q(a)-q(b),dy=a.y-b.y
 return Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dx+dy))
 }
 const cell=(p,e)=>p.x+cols(e)*p.y
 function obstructed(a,b,e,include=true){
 if(!e?.blocks?.length)return false
 const [x,y]=point(a.x,a.y,e),[u,v]=point(b.x,b.y,e)
 const n=Math.max(1,dist(a,b,e)*4)
 for(let i=1;i<=n;i++){
 const p=cell(locate(x+(u-x)*i/n,y+(v-y)*i/n,e),e)
 if(p!==cell(a,e)&&(include||p!==cell(b,e))&&e.blocks.some(k=>k.cell===p&&k.type!=='open'))return true
 }
 return false
 }
 // Luzes do mapa e luzes carregadas pelas peças. A luz não atravessa paredes nem portas fechadas.
 const lightsOf=s=>[...(s.ext?.lights||[]),...s.party.filter(t=>t.light>0&&t.hp>0).map(t=>({x:t.x,y:t.y,r:t.light}))]
 const litBy=(lights,p,e)=>lights.some(L=>dist(L,p,e)<=L.r&&!obstructed(L,p,e,false))
 // Sombra para o mestre: casas que nenhuma luz alcança num mapa no escuro (sem contar a visão no escuro de cada um).
 function shade(s){
 const e=s.ext,out=new Set()
 if(!e?.dark)return out
 const lights=lightsOf(s)
 for(let i=0;i<size(e);i++)if(!litBy(lights,at(i,e),e))out.add(i)
 return out
 }
 function mask(s,user,gm){
 const e=s.ext,blocked=new Set(s.fog)
 if(gm||!e?.radius&&!e?.dark)return blocked
 const party=s.party.filter(t=>t.owner===user),radius=e.radius||24
 // No escuro, só se vê o que está iluminado (luzes do mapa e luzes carregadas) ou ao alcance da visão no escuro.
 const lights=lightsOf(s)
 const lit=p=>!e.dark||litBy(lights,p,e)||party.some(t=>t.dv>0&&dist(t,p,e)<=Math.round(t.dv/1.5))
 for(let i=0;i<size(e);i++){
 const p=at(i,e)
 if(!party.some(t=>dist(t,p,e)<=radius&&!obstructed(t,p,e,false))||!lit(p))blocked.add(i)
 }
 return blocked
 }
 // Posição em unidades de casa, para medir ângulos e distâncias reais.
 const units=(p,e)=>{const [u,v]=point(p.x,p.y,e);return hex(e)?[u*(cols(e)+.5),v*(rows(e)+1/3)]:[u*cols(e),v*rows(e)]}
 const SHAPES=['sphere','cube','cone','line']
 // sphere: raio a partir do centro · cube: quadrado de lado "radius" centrado no ponto
 // cone e line: partem da origem (quem conjura) na direção do ponto escolhido, com comprimento "radius".
 function area(center,radius,e,fog=[],shape='sphere',origin=null){
 const hidden=new Set(fog),cells=[]
 if(!SHAPES.includes(shape))shape='sphere'
 const directed=shape==='cone'||shape==='line'
 if(directed&&(!origin||cell(origin,e)===cell(center,e)))return cells
 if(!directed&&hidden.has(cell(center,e)))return cells
 const [ox,oy]=units(directed?origin:center,e),[cx,cy]=units(center,e)
 const len=Math.hypot(cx-ox,cy-oy)||1,dx=(cx-ox)/len,dy=(cy-oy)/len
 const low=Math.floor((radius-1)/2),high=Math.ceil((radius-1)/2)
 for(let i=0;i<size(e);i++){
 const p=at(i,e)
 if(hidden.has(i))continue
 let inside
 if(shape==='sphere')inside=dist(center,p,e)<=radius
 else if(shape==='cube')inside=p.x>=center.x-low&&p.x<=center.x+high&&p.y>=center.y-low&&p.y<=center.y+high
 else{
 if(i===cell(origin,e))continue
 const [px,py]=units(p,e),vx=px-ox,vy=py-oy
 const along=vx*dx+vy*dy,across=Math.abs(vx*dy-vy*dx)
 // Cone: largura igual à distância percorrida (meio ângulo de ~26,6°), como no livro.
 inside=shape==='line'?along>0&&along<=radius+.5&&across<=.5:along>0&&Math.hypot(vx,vy)<=radius+.5&&across<=along/2+.5
 }
 if(inside&&!obstructed(directed?origin:center,p,e))cells.push(i)
 }
 return cells
 }
 return {point,dist,locate,hex,mask,shade,obstructed,area,SHAPES,ratio,cols,rows,size,at,cell,inside,MAX_COLS,MAX_ROWS,MIN_COLS,MIN_ROWS}
})()
if(typeof module!=='undefined')module.exports=Cartography
