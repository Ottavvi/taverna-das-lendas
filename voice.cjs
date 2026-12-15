// Somente sinalização. Áudio WebRTC direto entre participantes da mesa.
const calls=new Map()
function signal(room,user,client,a){
 const now=Date.now()
 for(const [r,peers] of calls){
 for(const [id,p] of peers)if(now-p.time>18000)peers.delete(id)
 if(!peers.size)calls.delete(r)
 }
 const peers=calls.get(room)||new Map()
 if(a.leave){peers.delete(client);return {}}
 if(!peers.has(client)){
 if(peers.size>=10)throw Error('Sala de voz cheia')
 peers.set(client,{user,time:now,queue:[]})
 }
 calls.set(room,peers)
 const me=peers.get(client)
 me.time=now
 const to=peers.get(a.recipient)
 if(to&&to!==me&&to.queue.length<25&&['offer','answer'].includes(a.description?.type)&&typeof a.description.sdp==='string'&&a.description.sdp.length<20000){
 to.queue.push({sender:client,type:a.description.type,sdp:a.description.sdp})
 }
 if(a.recipient)return {}
 return {me:client,peers:Array.from(peers,([id,p])=>({id,user:p.user})).filter(p=>p.id!==client),queue:me.queue.splice(0)}
}
module.exports=signal
