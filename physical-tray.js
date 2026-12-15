'use strict'
const PhysicalTray=(()=>{
 let worker,serial=0
 function launch(data,callback){
 const id=++serial
 try{
 worker??=new Worker('/dice-worker.js')
 worker.onmessage=e=>{if(e.data.id===id)callback(e.data.result)}
 worker.onerror=()=>{worker.terminate();worker=null;callback(null)}
 worker.postMessage({...data,id})
 }catch{callback(null)}
 }
 function expand(faces){
 const models=new Map()
 return faces.flatMap(f=>f.sides===100?[{...f,sides:10,n:Math.floor(f.n%100/10)||10,tens:true},{...f,sides:10,n:f.n%10||10,units:true}]:[f]).map(f=>{
 if(!models.has(f.sides))models.set(f.sides,geometry(f.sides))
 return {...f,shape:models.get(f.sides)}
 })
 }
 const number=(f,n)=>f.tens?String(n%10)+'0':f.units?String(n%10):String(n)
 function draw(canvas,r,dice,material,color,frame,finished){
 const ctx=canvas.getContext('2d'),size=canvas.width/r.width
 const bg=ctx.createRadialGradient(440,230,4,480,310,590)
 bg.addColorStop(0,'#23464b');bg.addColorStop(1,'#08191f')
 ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.strokeStyle='#c7a96a';ctx.lineWidth=5;ctx.strokeRect(4,4,canvas.width-8,canvas.height-8)
 const poses=r.frames[frame]
 const order=poses.map((p,i)=>i).sort((a,b)=>poses[a][2]-poses[b][2])
 for(const i of order){
 const [x,y,z]=poses[i],radius=size*(.73+z*.06)
 ctx.fillStyle='rgba(0,0,0,'+(.56/(1+.28*z))+')'
 ctx.beginPath();ctx.ellipse(480+x*size+z*size*.22,307+y*size+z*size*.17,radius,radius*.84,0,0,Math.PI*2);ctx.fill()
 }
 for(const i of order){
 const [x,y,z,a,b,c,d]=poses[i],model=r.models[i],f=dice[i]
 const pts=model.points.map(([u,v,w])=>{
 const l=2*(b*w-c*v),m=2*(c*u-a*w),n=2*(a*v-b*u)
 return [u+d*l+b*n-c*m,v+d*m+c*l-a*n,w+d*n+a*m-b*l]
 })
 const polygons=f.shape.faces.map((ids,j)=>{
 const p=ids.map(k=>pts[k]),center=[0,1,2].map(k=>p.reduce((sum,v)=>sum+v[k],0)/p.length)
 return {p,center,j}
 }).sort((p,q)=>p.center[2]-q.center[2])
 ctx.save();ctx.translate(480+x*size,307+y*size);ctx.scale(size,size)
 const muted=finished&&!f.used
 const palette={Metal:['#33455d','#eee3cf','#73869b'],Ouro:['#5a3d0c','#ffd86b','#a8781c'],Cristal:['#122b68','#59e9ff','#4865d8'],Arcano:['#431263','#d496fe','#7927d0'],Madeira:['#3b2412','#c08a4e','#6e4422'],Osso:['#7d7462','#f2ead6','#b8ab92'],Rubi:['#4a0712','#ff5470','#a0142e'],Esmeralda:['#06361f','#4dfca0','#128a4c'],Safira:['#081a4a','#5aa8ff','#173fa8'],Obsidiana:['#050507','#6d6480','#1d1a26']}[material]||['#142739',color,'#215a82']
 const critical=f.sides===20&&f.used&&finished&&(f.n===1||f.n===20)
 const accent=critical?(f.n===20?'#ffcf64':'#ff7169'):material==='Arcano'?'#daa4ff':'#e5e6c5'
 if(critical||material==='Arcano'){ctx.shadowColor=accent;ctx.shadowBlur=size*.22}
 for(const {p,center:[cx,cy,cz],j} of polygons){
 if(cz<0)continue
 const ink=ctx.createLinearGradient(-.8,-1,.7,1)
 palette.forEach((k,l)=>ink.addColorStop(l/2,k))
 ctx.beginPath();for(const pt of p)ctx.lineTo(pt[0],pt[1]);ctx.closePath()
 ctx.fillStyle=muted?'#485661':ink;ctx.fill();ctx.shadowBlur=0
 ctx.fillStyle='rgba(0,0,0,'+Math.max(.12,.52+cx*.28+cy*.33-cz*.28)+')';ctx.fill()
 if(!muted&&material!=='Clássico'){
 const l=Math.hypot(cx,cy,cz)
 // Metais brilham largo, gemas e cristal em ponto, madeira e osso quase foscos.
 const reflection=Math.pow(Math.max(0,(-.33*cx-.42*cy+.845*cz)/l),material==='Metal'||material==='Ouro'?12:material==='Madeira'||material==='Osso'?60:24)*(material==='Madeira'||material==='Osso'?.4:1)
 ctx.fillStyle='rgba(245,252,255,'+(.7*reflection)+')';ctx.fill()
 }
 ctx.lineWidth=.018;ctx.strokeStyle=accent;ctx.stroke()
 const normal=cz/Math.hypot(cx,cy,cz)
 if(normal<.16)continue
 ctx.save();ctx.translate(cx,cy)
 const theta=Math.atan2(cy,cx)
 ctx.rotate(theta);ctx.scale(normal,1);ctx.rotate(-theta)
 ctx.fillStyle='#fff';ctx.strokeStyle='#101827';ctx.lineWidth=.044
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='bold '+(f.sides===20?.32:f.sides===10?.34:.43)+'px sans-serif'
 const label=number(f,model.labels[j])
 ctx.strokeText(label,0,0);ctx.fillText(label,0,0);ctx.restore()
 }
 if(finished){
 ctx.beginPath();ctx.arc(0,0,.47,0,2*Math.PI);ctx.fillStyle=muted?'#293744':'#0b182af5';ctx.fill()
 ctx.lineWidth=.035;ctx.strokeStyle=accent;ctx.stroke()
 ctx.font='bold .5px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillStyle=muted?'#bcc2cc':accent;ctx.fillText(number(f,f.n),0,0)
 if(muted){ctx.strokeStyle='#fff';ctx.lineWidth=.05;ctx.beginPath();ctx.moveTo(-.55,.55);ctx.lineTo(.55,-.55);ctx.stroke()}
 }
 ctx.restore()
 }
 }
 return {draw,launch,expand}
})()
