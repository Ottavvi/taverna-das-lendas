const voiceButton=launch('Voz',voicePanel)
let mic=null,voiceTimer,muted=false,voiceInfo='Desconectado',voiceSession=0
const connections=new Map()
function voiceLevel(){
 const raw=localStorage.getItem('darkus-voice-'+state.user)
 return raw===null?1:Math.min(1,Math.max(0,Number(raw)||0))
}
function dropPeer(id){
 const peer=connections.get(id)
 if(peer){peer.pc.close();peer.el.remove();connections.delete(id)}
}
function voiceState(){
 voiceButton.textContent=mic?(muted?'Voz · mudo':'Voz · ligada'):'Voz'
 if($('voiceInfo'))$('voiceInfo').textContent=voiceInfo
}
function disconnectVoice(){
 voiceSession++;clearTimeout(voiceTimer)
 if(mic){mic.getTracks().forEach(t=>t.stop());mic=null;request(url,{action:'voice',leave:true}).catch(()=>{})}
 for(const id of connections.keys())dropPeer(id)
 muted=false;voiceInfo='Desconectado';voiceState()
}
function voicePanel(){
 const {d,body}=ui.dialog('Voz da mesa')
 const level=ui.input(body,'Volume das vozes',Math.round(voiceLevel()*100),'range')
 const amount=ui.el(body,'small',level.value+'%')
 level.oninput=()=>{
 amount.textContent=level.value+'%'
 localStorage.setItem('darkus-voice-'+state.user,level.value/100)
 for(const {el} of connections.values())el.volume=voiceLevel()
 }
 ui.el(body,'p',voiceInfo).id='voiceInfo'
 ui.desc(body,'A voz é enviada diretamente aos participantes conectados nesta campanha. Fechar a janela mantém a chamada. Use Sair da voz para parar o microfone.')
 if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection){
 ui.desc(body,'O navegador não liberou o microfone neste endereço. Use localhost no anfitrião ou uma conexão HTTPS.');return
 }
 if(!mic)ui.action(body,'Entrar com microfone',async()=>{
 const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false})
 if(!d.open||!active){stream.getTracks().forEach(t=>t.stop());return}
 mic=stream;d.close();voiceInfo='Conectando…';voiceState();voiceTick(++voiceSession)
 })
 else{
 button(body,muted?'Ativar microfone':'Silenciar',()=>{muted=!muted;mic.getAudioTracks().forEach(t=>t.enabled=!muted);voiceState();d.close()})
 button(body,'Sair da voz',()=>{disconnectVoice();d.close()})
 }
}
async function voiceTick(session){
 if(!mic||session!==voiceSession)return
 try{
 const {me,peers,queue}=await request(url,{action:'voice'})
 if(!mic||session!==voiceSession)return
 for(const id of connections.keys())if(!peers.some(p=>p.id===id))dropPeer(id)
 for(const {id} of peers){
 if(connections.has(id))continue
 const pc=new RTCPeerConnection({iceServers:[]}),el=ui.el(document.body,'audio')
 el.volume=voiceLevel()
 pc.onconnectionstatechange=()=>{
 if(pc.connectionState==='failed'&&connections.get(id)?.pc===pc)dropPeer(id)
 }
 el.autoplay=true;pc.ontrack=e=>{el.srcObject=e.streams[0];el.play().catch(()=>{})}
 mic.getTracks().forEach(t=>pc.addTrack(t,mic))
 connections.set(id,{pc,el})
 if(me<id)offerVoice(id,pc).catch(()=>dropPeer(id))
 }
 for(const msg of queue){
 const pc=connections.get(msg.sender)?.pc
 if(!pc)continue
 try{
 await pc.setRemoteDescription({type:msg.type,sdp:msg.sdp})
 if(msg.type==='offer')offerVoice(msg.sender,pc).catch(()=>dropPeer(msg.sender))
 }catch{dropPeer(msg.sender)}
 }
 voiceInfo=peers.length?peers.map(p=>p.user+' · '+(connections.get(p.id)?.pc.connectionState==='connected'?'conectado':'conectando')).join(' / '):'Você é o primeiro nesta chamada.'
 voiceState()
 if(session===voiceSession)voiceTimer=setTimeout(()=>voiceTick(session),1500)
 }catch{disconnectVoice()}
}
async function offerVoice(id,pc){
 await pc.setLocalDescription()
 if(pc.iceGatheringState!=='complete')await new Promise(ok=>{
 const timer=setTimeout(ok,3500)
 pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(timer);ok()}}
 })
 if(mic&&pc.signalingState!=='closed')await request(url,{action:'voice',recipient:id,description:pc.localDescription})
}
window.addEventListener('pagehide',disconnectVoice)
