const crypto=require('node:crypto'),geo=require('./geometry.js')
module.exports=function generate(s,seed){
 seed=String(seed||crypto.randomBytes(4).toString('hex')).trim().slice(0,48)
 let state=crypto.createHash('sha256').update(seed).digest().readUInt32LE()
 function randomInt(a,b){state=(Math.imul(1664525,state)+1013904223)>>>0;return a+Math.floor(state/4294967296*(b-a))}
 const e=s.ext
 e.scenes??=[]
 // Seis salas em 3 × 2. Num mapa maior, as salas se espalham e crescem; no 18 × 12 fica como sempre foi.
 const C=geo.cols(e),R=geo.rows(e),sx=Math.floor(5*C/18),sy=Math.floor(5*R/12)
 if(C<18||R<12)throw Error('O gerador de masmorras precisa de um mapa com pelo menos 18 × 12 casas.')
 
 const floor=new Set(),centers=[]
 for(let row=0;row<2;row++)for(let col=0;col<3;col++){
 const x=col*sx+randomInt(1,3),y=row*sy+randomInt(1,3),h=sy<=5?3:randomInt(3,sy-1)
 centers.push([x+1,y+1])
 for(let i=0,w=randomInt(3,Math.max(5,sx));i<w;i++)for(let j=0;j<h;j++)floor.add(x+i+C*(y+j))
 }
 const doors=new Set()
 for(const [a,b] of [[0,1],[1,2],[2,5],[5,4],[4,3],[0,3]]){
 let [x,y]=centers[a]
 const [u,v]=centers[b]
 let added=false
 while(x!==u||y!==v){
 if(x!==u)x+=Math.sign(u-x)
 else y+=Math.sign(v-y)
 const cell=x+y*C
 if(!floor.has(cell)&&!added){doors.add(cell);added=true}
 floor.add(cell)
 }
 }
 e.blocks=[]
 for(let cell=0;cell<C*R;cell++)if(!floor.has(cell)||doors.has(cell))e.blocks.push({cell,type:doors.has(cell)?'door':'wall'})
 e.grid='Quadrada';e.image='';e.marks=[0,5].map((j,i)=>({x:centers[j][0],y:centers[j][1],r:0,label:i?'Saída':'Entrada'}));s.fog=[]
 const spots=[...floor].filter(i=>!doors.has(i)).sort((a,b)=>a%C+Math.floor(a/C)-b%C-Math.floor(b/C))
 for(const t of s.party){
 const pos=t.npc?spots.pop():spots.shift()
 if(pos===undefined)throw Error('Grupo muito grande para o mapa gerado.')
 t.x=pos%C;t.y=Math.floor(pos/C)
 }
 s.log.push(['Mapa','Seis salas conectadas. A cena anterior ficou salva. Semente · '+seed])
}
