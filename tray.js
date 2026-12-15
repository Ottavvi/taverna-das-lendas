'use strict'
const DiceTray=(()=>{
 const cache=new Map(),tray=ui.el(document.body,'section',null,'rollTray')
 tray.hidden=true
 const display=ui.el(tray,'div',null,'trayHeader'),canvas=ui.el(tray,'canvas'),formula=ui.el(tray,'div',null,'sumLine')
 const mode=ui.select(dice,'d20',[['normal','Normal'],['adv','Vantagem'],['dis','Desvantagem']])
 mode.setAttribute('aria-label','Modo do d20')
 const styleKey='darkus-animation'
 let generation=0,frame,timer,audio,material,color
 const queue=[]
 const factorName=f=>({'0':'Imunidade','0.5':'Resistência',1:'Normal',2:'Vulnerabilidade'})[f]
 const keyMaterial='darkus-material',keySound='darkus-dice-sound'
 function unlock(){
 if(localStorage.getItem(keySound)!=='on'||!window.AudioContext)return
 audio??=new AudioContext()
 if(audio.state==='suspended')audio.resume().catch(()=>{})
 }
 document.addEventListener('pointerdown',unlock)
 document.addEventListener('keydown',unlock)
 function sound(strength=1){
 if(localStorage.getItem(keySound)!=='on'||audio?.state!=='running')return
 const pitch={Metal:520,Cristal:980,Arcano:650}[material]||300
 for(const [i,k] of [1,1.47,2].entries()){
 const o=audio.createOscillator(),gain=audio.createGain(),start=audio.currentTime+i*.052
 o.frequency.value=pitch*k
 gain.gain.setValueAtTime(.035*strength,start)
 gain.gain.exponentialRampToValueAtTime(.0001,start+(material==='Arcano'?.45:.13))
 o.connect(gain).connect(audio.destination);o.start(start);o.stop(start+.5)
 }
 }
 tray.setAttribute('role','status')
 tray.setAttribute('aria-live','polite')
 tray.title='Clique para fechar'
 function receive(rows,clock){
 queue.push(...rows.map(row=>({row,start:row[5].rolledAt-clock+260})))
 if(tray.hidden)next()
 }
 function clear(){queue.length=0;hide()}
 function next(){hide();if(queue.length){const item=queue.shift();present(item.row,false,item.start)}}
 function finishText(r){
 return Rolling.math(r)+(r.outcome?' · '+r.outcome:'')+(r.confirm?' · Confirmação '+Rolling.math(r.confirm):'')+(r.damage?' · Dano '+Rolling.math(r.damage)+' → '+r.applied+(r.waiting?' pendente':''):'')+(r.effect?' · '+factorName(r.effect.factor)+' → '+r.effect.amount:'')
 }
 const all=r=>r.terms.flatMap(t=>(t.faces||[]).map(f=>({...f,sides:t.sides})))
 function audit(p,r){
 const block=ui.el(p,'div',null,'mathBlock')
 for(const [i,t] of r.terms.entries()){
 if(i||t.sign<0)ui.el(block,'span',t.sign<0?'−':'+')
 if(!t.faces){ui.el(block,'b',t.part);continue}
 if(t.faces.length>1)ui.el(block,'small',t.part+' (')
 let used=0
 for(const face of t.faces){
 if(face.used&&used++>0)ui.el(block,'span','+')
 const chip=ui.el(block,face.used?'b':'s',String(face.n),'faceChip')
 chip.title='d'+t.sides+(face.used?' · usado':' · descartado')
 if(face.used&&t.sides===20&&(face.n===20||face.n===1))chip.classList.add(face.n===20?'high':'low')
 }
 if(t.faces.length>1)ui.el(block,'small',')')
 }
 ui.el(block,'span','=');ui.el(block,'strong',String(r.total))
 }
 function card(l,row){
 const [who,title,total,,,r]=row,box=ui.el(l,'article',null,'rollCard')
 const header=ui.row(box);ui.el(header,'b',who);ui.el(header,'small',title)
 ui.el(box,'div',r.formula+(r.dc!=null?' · '+(r.defense?'CA ':'CD ')+r.dc:''),'rollLabel')
 if(r.breakdown)ui.el(box,'small',r.breakdown)
 audit(box,r)
 if(r.outcome)ui.el(box,'div',r.outcome,'outcome')
 if(r.effect)ui.el(box,'div',factorName(r.effect.factor)+' · '+r.total+' × '+r.effect.factor+' → '+r.effect.amount+' de dano sugerido','outcome')
 if(r.confirm){ui.el(box,'small','Confirmação de crítico');audit(box,r.confirm)}
 if(r.damage){
 ui.el(box,'small','Dano · '+r.damage.formula);audit(box,r.damage)
 ui.el(box,'div',(r.reactionLabel?r.damage.total+' de dano bruto · '+r.reactionLabel+' · '+factorName(r.factor)+' × '+r.factor:factorName(r.factor)+' · '+r.damage.total+' × '+r.factor+(r.reduction?' − '+r.reduction:''))+' → '+r.applied+' de dano '+(r.waiting?'aguardando reação':r.done?'aplicado':'sugerido'),'outcome')
 }
 button(box,'Rever',()=>present(row,true))
 button(box,'Usar fórmula',()=>builder(r.formula))
 }
 function paint(ctx,f,x,y,size,t,i){
 if(!cache.has(f.sides))cache.set(f.sides,geometry(f.sides))
 const {v,faces}=cache.get(f.sides),radius=Math.max(...v.map(p=>Math.hypot(...p)))
 const end=(i+1)*.56,rot=(1-t)**2*(10+i%6)+end
 const ca=Math.cos(rot),sa=Math.sin(rot),cb=Math.cos(rot*1.27),sb=Math.sin(rot*1.27)
 const points=v.map(([a,b,c])=>{
 const u=a*ca-c*sa,w=a*sa+c*ca,h=b*cb-w*sb,d=(w*cb+b*sb)/radius
 const k=size/(radius*(1-d*.12))
 return [u*k,h*k,d]
 })
 const depth=q=>q.reduce((n,j)=>n+points[j][2],0)/q.length
 ctx.save()
 ctx.translate(x,y)
 ctx.fillStyle='#0008';ctx.beginPath();ctx.ellipse(0,size*.73,size*.8,size*.16,0,0,Math.PI*2);ctx.fill()
 ctx.translate((1-t)*(i%2?1:-1)*size*.72,-Math.abs(Math.sin(t*3*Math.PI))*(1-t)*size*.8)
 const muted=t===1&&!f.used
 if(!muted&&material==='Arcano'){ctx.shadowColor='#c48aff';ctx.shadowBlur=size*.32}
 const palette={Metal:['#384457','#f3efde','#64718a','#d3ad67'],Cristal:['#103966','#52d6ed','#3f67bc','#d5fcff'],Arcano:['#401769','#9453ed','#382280','#faadef']}[material]
 const ink=ctx.createLinearGradient(-size,-size,size,size)
 palette?.forEach((c,j)=>ink.addColorStop(j/3,c))
 ctx.globalAlpha=muted?.48:1
 for(const q of [...faces].sort((a,b)=>depth(a)-depth(b))){
 ctx.beginPath();for(const j of q)ctx.lineTo(points[j][0],points[j][1]);ctx.closePath()
 ctx.fillStyle=muted?'#667485':f.n===20&&f.sides===20?'#ce882c':palette?ink:color;ctx.fill();ctx.shadowBlur=0
 ctx.fillStyle='rgba(0,0,0,'+(.62-.61*depth(q))+')';ctx.fill()
 ctx.strokeStyle=muted?'#bfc7ce':palette?.[3]||'#f6da99';ctx.lineWidth=1.25;ctx.stroke()
 }
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.font='700 '+(size*(f.n===100?.54:.77))+'px "Source Sans 3",sans-serif'
 ctx.lineWidth=3;ctx.strokeStyle='#101624';const label=t>=.86?String(f.n):'d'+f.sides
 ctx.strokeText(label,0,0);ctx.fillText(label,0,0)
 if(muted){ctx.strokeStyle='white';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-size*.64,size*.64);ctx.lineTo(size*.64,-size*.64);ctx.stroke()}
 ctx.restore()
 }
 function hide(){generation++;tray.classList.remove("physical","critical","fumble");cancelAnimationFrame(frame);clearTimeout(timer);tray.hidden=true}
 function present(row,replay=false,scheduled=NaN){
 hide()
 const r=row[5],style=localStorage.getItem(styleKey)
 if(!r?.terms)return
 // Cada personagem pode ter o próprio conjunto de dados; sem escolha, vale o da pessoa.
 material=(typeof selected!=='undefined'&&selected&&localStorage.getItem(keyMaterial+':'+selected))||localStorage.getItem(keyMaterial)||'Clássico'
 color=localStorage.getItem('darkus-dice')||'#3179a7'
 const faces=[...all(r),...(r.confirm?all(r.confirm):[]),...(r.damage?all(r.damage):[])]
 tray.hidden=false
 display.textContent=(replay?'Reprise · ':'')+row[0]+' · '+row[1]+' · '+r.formula
 formula.textContent='Rolando…'
 canvas.setAttribute('aria-label',faces.map(f=>'d'+f.sides+' · '+f.n+(f.used?'':' descartado')).join(', '))
 const speed=style==='Sem animação'||matchMedia('(prefers-reduced-motion: reduce)').matches?0:style==='Suave'?390:980
 const physical=PhysicalTray.expand(faces)
 if(speed&&physical.length<=100){
 const token=generation
 tray.classList.add('physical');canvas.width=960;canvas.height=614
 let started=false
 const fallback=()=>{if(!started&&generation===token){started=true;tray.classList.remove('physical');simple()}}
 timer=setTimeout(fallback,5000)
 PhysicalTray.launch({seed:String(row[4]),dice:physical,launch:r.launch},result=>{
 if(generation!==token||started)return
 if(!result)return fallback()
 started=true;clearTimeout(timer)
 const now=performance.now()
 const start=Number.isFinite(scheduled)&&scheduled>now-900?scheduled:now
 let last=-1,lastPaint=-Infinity
 const compact=matchMedia('(max-width: 600px)').matches||physical.length>24
 function tick(now){
 if(token!==generation)return
 const step=Math.min(result.frames.length-1,Math.floor(Math.max(0,now-start)*(style==='Suave'?.115:.073)))
 const end=step===result.frames.length-1
 if(step!==last&&(end||!compact||now-lastPaint>=30)){
 lastPaint=now
 try{PhysicalTray.draw(canvas,result,physical,material,color,step,end)}
 catch{tray.classList.remove('physical');simple();return}
 const impact=result.hits.find(([i])=>i>last&&i<=step&&step-i<5)
 if(impact)sound(impact[1])
 last=step
 }
 if(!end){frame=requestAnimationFrame(tick);return}
 finish()
 }
 frame=requestAnimationFrame(tick)
 })
 return
 }
 simple()
 function finish(){
 const d20=all(r).find(f=>f.used&&f.sides===20)
 const special=d20?.n===20?'20 natural':d20?.n===1?'1 natural':''
 if(special)tray.classList.add(d20.n===20?'critical':'fumble')
 formula.textContent=(special?special+' · ':'')+finishText(r)
 timer=setTimeout(next,queue.length?1050:4200)
 }
 function simple(){
 const n=faces.length,cols=Math.min(n,Math.max(4,Math.ceil(Math.sqrt(n*1.65)))),rows=Math.ceil(n/cols)
 const w=480,h=Math.min(385,rows*122),unit=Math.min(w/cols,h/rows)
 canvas.width=w*2;canvas.height=h*2
 const ctx=canvas.getContext('2d');ctx.scale(2,2)
 const start=performance.now()
 function draw(now){
 ctx.clearRect(0,0,w,h)
 const t=speed?Math.max(0,Math.min(1,(now-start)/speed)):1
 faces.forEach((f,i)=>{
 const col=i%cols,rank=Math.floor(i/cols),max=Math.min(cols,n-rank*cols)
 paint(ctx,f,w/2+(col-(max-1)*.5)*unit,(rank+.52)*h/rows,unit*.405,t,i)
 })
 if(t<1)frame=requestAnimationFrame(draw)
 else{
 sound();finish()
 }
 }
 frame=requestAnimationFrame(draw)
 }
 }
 tray.onclick=next
 function builder(initial='1d20',title='Teste',spell=false){
 const {d,body}=ui.dialog('Bandeja de dados')
 const input=ui.input(body,'Fórmula',initial),row=ui.row(body)
 for(const n of [4,6,8,10,12,20,100])button(row,'+ d'+n,()=>{input.value+=(input.value?'+':'')+'1d'+n;preview()})
 const settings=ui.cols(body),label=ui.input(settings,'Nome do teste',title),dc=ui.input(settings,'Dificuldade opcional','','number')
 const preference=ui.select(settings,'Animação',['Completa','Suave','Sem animação'],localStorage.getItem(styleKey)||'Completa')
 preference.onchange=()=>localStorage.setItem(styleKey,preference.value)
 const MATERIALS=['Clássico','Metal','Ouro','Cristal','Arcano','Madeira','Osso','Rubi','Esmeralda','Safira','Obsidiana']
 const own=typeof selected!=='undefined'&&selected&&state?.party?.find(t=>t.id===selected&&t.edit)
 const skin=ui.select(settings,'Material',MATERIALS,(own&&localStorage.getItem(keyMaterial+':'+own.id))||localStorage.getItem(keyMaterial)||'Clássico')
 const forWho=own?ui.input(body,'Usar este material só nos dados de '+own.name,'','checkbox'):null
 if(forWho)forWho.checked=!!localStorage.getItem(keyMaterial+':'+own.id)
 const keep=()=>{if(forWho?.checked)localStorage.setItem(keyMaterial+':'+own.id,skin.value);else{if(own)localStorage.removeItem(keyMaterial+':'+own.id);localStorage.setItem(keyMaterial,skin.value)}}
 skin.onchange=keep;if(forWho)forWho.onchange=keep
 const tone=ui.select(settings,'Som dos dados',[['off','Desligado'],['on','Ligado']],localStorage.getItem(keySound)||'off')
 tone.onchange=()=>{localStorage.setItem(keySound,tone.value);unlock();sound()}
 const factor=ui.select(settings,'Dano estimado',[['','Sem ajuste'],... [1,.5,0,2].map(f=>[String(f),factorName(f)+' × '+f])])
 if(spell)ui.desc(body,'Grimório · escolha o teste ou a fórmula da magia. A estimativa não consome espaços nem altera PV.')
 const scope=ui.select(settings,'Visibilidade',[['public','Mesa inteira'],['private','Só eu'],['master','Eu e o mestre']])
 const key='darkus-formulas-'+state.user
 const fav=ui.row(body)
 function favorites(){
 fav.replaceChildren()
 const items=JSON.parse(localStorage.getItem(key)||'[]')
 button(fav,'☆ Favoritar',()=>{if(go.disabled)return;localStorage.setItem(key,JSON.stringify([...new Set([input.value,...items])].slice(0,8)));favorites()})
 for(const expr of items){
 button(fav,expr,()=>{input.value=expr;preview()})
 button(fav,'×',()=>{localStorage.setItem(key,JSON.stringify(items.filter(x=>x!==expr)));favorites()}).title='Remover '+expr
 }
 }
 favorites()
 const samples=ui.row(body)
 for(const [title,expr] of [['Atributo','4d6kh3'],['Vantagem','2d20kh1'],['Desvantagem','2d20kl1'],['Dano misto','2d6+1d4+3']])button(samples,title,()=>{input.value=expr;preview()})
 const hint=ui.desc(body,'')
 ui.desc(body,'kh mantém os maiores, kl os menores. dh e dl descartam os maiores e menores, respectivamente. Até 50 dados.')
 let launch=null,anchor=null
 const pad=ui.el(body,'div','Arraste e solte aqui para lançar · ou use o botão abaixo','launchPad')
 pad.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||go.disabled)return
 anchor={x:e.clientX,y:e.clientY,id:e.pointerId}
 pad.setPointerCapture(e.pointerId)
 }
 pad.onpointercancel=()=>anchor=null
 pad.onpointerup=e=>{
 if(anchor?.id!==e.pointerId)return
 const dx=e.clientX-anchor.x,dy=e.clientY-anchor.y
 anchor=null
 if(Math.hypot(dx,dy)<14)return
 const scale=Math.max(140,Math.abs(dx),Math.abs(dy))
 launch={x:dx/scale,y:dy/scale};go.click();launch=null
 }
 const go=ui.action(body,'Rolar na mesa',async()=>{if(await sync({action:'roll',launch,scope:scope.value,formula:input.value,label:label.value,dc:dc.value,damageFactor:factor.value||undefined}))d.close()})
 function preview(){
 try{
 const r=Rolling.roll(input.value)
 hint.textContent='Mínimo '+r.low+' · Máximo '+r.high+(r.mean==null?'':' · Média '+r.mean.toLocaleString('pt-BR'))
 go.disabled=false
 }catch(e){hint.textContent=e.message;go.disabled=true}
 }
 input.oninput=preview;preview();input.focus();input.select()
 }
 button(dice,'Fórmula',()=>builder()).className='gold'
 return {present,card,mode,builder,receive,clear}
})()
