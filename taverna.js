(()=>{
 const lights=document.getElementById('innLights')
 const control=document.getElementById('innMotion')
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 function put(cls,x,y,w,s){
 const part=document.createElement('i')
 part.className=cls
 part.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+';animation-duration:'+s+'s;animation-delay:-'+Math.random()*s+'s'
 lights.append(part)
 return part
 }
 for(const [x,y,width,candle] of [
 [38.7,25.2,11],[51,16.3,12],[56.4,12.1,14],[89,5.8,17],
 [4.5,35.1,7],[25.2,37,5],[11.2,42.8,15],
 [32.5,46.1,7,true],[47.1,45.3,6,true],[48.1,46.9,4,true],
 [93.6,65.3,10,true],[97.7,54.9,13,true],[6.3,53.1,5,true]
 ]){
 put(candle?'amber candleGlow':'amber',x,y,width+'%',candle?1.4+Math.random():3+Math.random()*3)
 }
 for(let i=0;i<22;i++){
 const dust=put('spark',Math.random()*100,24+Math.random()*83,(1+Math.random()*1.8)+'px',8+Math.random()*12)
 dust.style.setProperty('--drift',Math.random()*42-21+'px')
 dust.style.setProperty('--end',Math.random()*80-40+'px')
 }
 const host=document.getElementById('talkBob')
 const reply=document.getElementById('bobLine')
 const quotes=[
 'O que vai ser hoje? Uma missão ou uma boa história?',
 'A casa paga a primeira rodada. Os dados decidem a segunda!',
 'Aquela mesa no canto está procurando mais um aventureiro.',
 'Um brinde aos amigos que sempre voltam à mesa!',
 'Se o mapa começar a sussurrar, chame o mago.',
 'O bardo prometeu uma canção nova. Vamos torcer para ser curta.'
 ]
 // A luz da lareira pulsa atrás dos viajantes, sem iluminar o formulário.
 const hearth=put('hearth',11.2,44.4,'7%',2.9)
 hearth.style.animationTimingFunction='ease-in-out'
 const login=document.getElementById('loginBox')
 const root=document.documentElement
 let previous=-1,hide
 function resetHost(){
 clearTimeout(hide);reply.hidden=true
 }
 host.onclick=()=>{
 clearTimeout(hide)
 const index=(previous+1+Math.floor(Math.random()*(quotes.length-(previous<0?0:1))))%quotes.length
 previous=index
 const player=document.querySelector('#auth input[name=login]').value.trim()
 reply.textContent='Bob  ·  '+(player?'Olá, '+player+'! ':'')+quotes[index]
 reply.hidden=false
 hide=setTimeout(()=>{reply.hidden=true},6000)
 }
 document.addEventListener('visibilitychange',()=>{
 root.classList.toggle('innAway',document.hidden)
 })
 new MutationObserver(resetHost).observe(login,{attributes:true,attributeFilter:['hidden']})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')resetHost()})
 function update(){
 const stopped=(localStorage.getItem('taverna-motion')??(media.matches?'off':'on'))==='off'
 document.documentElement.classList.toggle('stillInn',stopped)
 control.textContent=stopped?'▷':'Ⅱ'
 control.title=stopped?'Animar taverna':'Pausar animações'
 control.setAttribute('aria-label',control.title)
 }
 control.onclick=()=>{localStorage.setItem('taverna-motion',document.documentElement.classList.contains('stillInn')?'on':'off');update()}
 media.addEventListener('change',update);update()
})()
