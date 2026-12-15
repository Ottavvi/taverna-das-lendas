// Geometria compartilhada pelo navegador e pelo servidor.
const Cartography=(()=>{
 const hex=e=>e?.grid==='Hexagonal'
 const point=(x,y,e)=>hex(e)?[(x+.5+.5*(y%2))/18.5,(.6666667+y)/12.3333333]:[(x+.5)/18,(y+.5)/12]
 function locate(u,v,e){
 if(!hex(e))return {x:Math.floor(u*18),y:Math.floor(v*12)}
 let distance=Infinity,best
 const cx=Math.floor(u*18.5),cy=Math.floor(v*12.333333)
 for(let y=Math.max(0,cy-2);y<=Math.min(11,cy+1);y++)for(let x=Math.max(0,cx-2);x<=Math.min(17,cx+1);x++){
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
 const cell=p=>p.x+18*p.y
 function obstructed(a,b,e,include=true){
 if(!e?.blocks?.length)return false
 const [x,y]=point(a.x,a.y,e),[u,v]=point(b.x,b.y,e)
 const n=Math.max(1,dist(a,b,e)*4)
 for(let i=1;i<=n;i++){
 const p=cell(locate(x+(u-x)*i/n,y+(v-y)*i/n,e))
 if(p!==cell(a)&&(include||p!==cell(b))&&e.blocks.some(k=>k.cell===p&&k.type!=='open'))return true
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
 for(let i=0;i<216;i++)if(!litBy(lights,{x:i%18,y:Math.floor(i/18)},e))out.add(i)
 return out
 }
 function mask(s,user,gm){
 const e=s.ext,blocked=new Set(s.fog)
 if(gm||!e?.radius&&!e?.dark)return blocked
 const party=s.party.filter(t=>t.owner===user),radius=e.radius||24
 // No escuro, só se vê o que está iluminado (luzes do mapa e luzes carregadas) ou ao alcance da visão no escuro.
 const lights=lightsOf(s)
 const lit=p=>!e.dark||litBy(lights,p,e)||party.some(t=>t.dv>0&&dist(t,p,e)<=Math.round(t.dv/1.5))
 for(let i=0;i<216;i++){
 const p={x:i%18,y:Math.floor(i/18)}
 if(!party.some(t=>dist(t,p,e)<=radius&&!obstructed(t,p,e,false))||!lit(p))blocked.add(i)
 }
 return blocked
 }
 // Posição em unidades de casa, para medir ângulos e distâncias reais.
 const units=(p,e)=>{const [u,v]=point(p.x,p.y,e);return hex(e)?[u*18.5,v*12.3333333]:[u*18,v*12]}
 const SHAPES=['sphere','cube','cone','line']
 // sphere: raio a partir do centro · cube: quadrado de lado "radius" centrado no ponto
 // cone e line: partem da origem (quem conjura) na direção do ponto escolhido, com comprimento "radius".
 function area(center,radius,e,fog=[],shape='sphere',origin=null){
 const hidden=new Set(fog),cells=[]
 if(!SHAPES.includes(shape))shape='sphere'
 const directed=shape==='cone'||shape==='line'
 if(directed&&(!origin||cell(origin)===cell(center)))return cells
 if(!directed&&hidden.has(cell(center)))return cells
 const [ox,oy]=units(directed?origin:center,e),[cx,cy]=units(center,e)
 const len=Math.hypot(cx-ox,cy-oy)||1,dx=(cx-ox)/len,dy=(cy-oy)/len
 const low=Math.floor((radius-1)/2),high=Math.ceil((radius-1)/2)
 for(let i=0;i<216;i++){
 const p={x:i%18,y:Math.floor(i/18)}
 if(hidden.has(i))continue
 let inside
 if(shape==='sphere')inside=dist(center,p,e)<=radius
 else if(shape==='cube')inside=p.x>=center.x-low&&p.x<=center.x+high&&p.y>=center.y-low&&p.y<=center.y+high
 else{
 if(i===cell(origin))continue
 const [px,py]=units(p,e),vx=px-ox,vy=py-oy
 const along=vx*dx+vy*dy,across=Math.abs(vx*dy-vy*dx)
 // Cone: largura igual à distância percorrida (meio ângulo de ~26,6°), como no livro.
 inside=shape==='line'?along>0&&along<=radius+.5&&across<=.5:along>0&&Math.hypot(vx,vy)<=radius+.5&&across<=along/2+.5
 }
 if(inside&&!obstructed(directed?origin:center,p,e))cells.push(i)
 }
 return cells
 }
 return {point,dist,locate,hex,mask,shade,obstructed,area,SHAPES}
})()
if(typeof module!=='undefined')module.exports=Cartography
