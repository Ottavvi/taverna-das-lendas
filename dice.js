// Poliedros convexos projetados em perspectiva. O servidor decide o total.
function geometry(d){
 const v=[],sign=[-1,1],g=(1+Math.sqrt(5))/2
 for(const x of sign)for(const y of sign){
 if(d===4)v.push([x,y,x*y])
 if(d===6||d===12)for(const z of sign)v.push([x,y,z])
 if(d===12||d===20){
 const a=d===12?x/g:x,b=y*g
 v.push([0,a,b],[a,b,0],[b,0,a])
 }}
 if(d===8)for(const x of sign)v.push([x,0,0],[0,x,0],[0,0,x])
 if(d===10||d===100){
 const h=(1-Math.cos(Math.PI/5))/(1+Math.cos(Math.PI/5))
 v.push([0,0,1],[0,0,-1])
 for(let i=0;i<10;i++)v.push([Math.cos(i*Math.PI/5),Math.sin(i*Math.PI/5),i%2?h:-h])
 }
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
 const faces=new Map()
 for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++)for(let k=j+1;k<v.length;k++){
 const u=sub(v[j],v[i]),n=cross(u,sub(v[k],v[i])),dist=v.map(p=>dot(n,sub(p,v[i])))
 if(Math.hypot(...n)<1e-6||Math.min(...dist)<-1e-6&&Math.max(...dist)>1e-6)continue
 const ids=v.map((_,a)=>a).filter(a=>Math.abs(dist[a])<1e-6),key=ids.join()
 const center=[0,1,2].map(a=>ids.reduce((s,t)=>s+v[t][a],0)/ids.length)
 const axis=cross(n,u).map(x=>x/Math.hypot(...n))
 function angle(t){const p=sub(v[t],center);return Math.atan2(dot(axis,p),dot(u,p))}
 faces.set(key,ids.sort((a,b)=>angle(a)-angle(b)))
 }
 return {v,faces:[...faces.values()]}
}
let animation
function animateDie(d,total){
 const canvas=document.getElementById('result'),ctx=canvas.getContext('2d')
 cancelAnimationFrame(animation);canvas.hidden=false
 const {v,faces}=geometry(d),radius=Math.max(...v.map(p=>Math.hypot(...p)))
 const start=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 function draw(now){
 const t=reduced?1:Math.min(1,(now-start)/950),a=(1-t)**2*13+.42,b=a*1.4
 const points=v.map(([x,y,z])=>{
 const u=x*Math.cos(a)-z*Math.sin(a),w=x*Math.sin(a)+z*Math.cos(a)
 const h=y*Math.cos(b)-w*Math.sin(b),depth=(w*Math.cos(b)+y*Math.sin(b))/radius
 const k=155/(radius*(1-depth*.14))
 return [200+k*u,210+k*h-45*Math.abs(Math.sin(t*3*Math.PI))*(1-t),depth]
 })
 ctx.clearRect(0,0,400,400)
 const depth=f=>f.reduce((s,i)=>s+points[i][2],0)/f.length
 for(const f of faces.sort((x,y)=>depth(x)-depth(y))){
 ctx.beginPath();for(const i of f)ctx.lineTo(...points[i].slice(0,2));ctx.closePath()
 ctx.fillStyle=localStorage.getItem('darkus-dice')||'#347aa3';ctx.fill();ctx.fillStyle='rgba(0,0,0,'+(.74-.65*depth(f))+')';ctx.fill();ctx.strokeStyle='#edc483';ctx.lineWidth=3;ctx.stroke()
 }
 ctx.textAlign='center';ctx.font='bold 76px Georgia';ctx.fillStyle='white';ctx.lineWidth=10;ctx.strokeStyle='#10202b'
 const label=t===1?total:'d'+d;ctx.strokeText(label,200,226);ctx.fillText(label,200,226)
 if(now-start<2200)animation=requestAnimationFrame(draw);else canvas.hidden=true
 }
 animation=requestAnimationFrame(draw)
}
