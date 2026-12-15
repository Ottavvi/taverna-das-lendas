const fs=require('fs')
function edit(f,pairs){
 let s=fs.readFileSync(f,'utf8').replaceAll('\r','')
 for(const [a,b] of pairs){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(f,s)
}
edit('server.cjs',[
["const mappings={","const mappings={'/aid.js':'aid.js','/aid-ui.js':'aid-ui.js',"],
["if(['private','master'].includes(a.scope))","if(c&&s.log.at(-1)[5].terms?.[0]?.sides===20){s.log.at(-1)[5].actor=c.id;s.log.at(-1)[5].at=Date.now()}\n if(['private','master'].includes(a.scope))"],
["if(c&&a.baseHP!==undefined)",`if(c&&a.baseResources!==undefined)check(a.baseResources===JSON.stringify([c.fields?.poolSpent||'',c.fields?.bio5||'']),'Os recursos mudaram na mesa. Reabra a ficha antes de salvar.')
 if(c&&a.baseHP!==undefined)`],
["send({...adv.visible(s,gm,user,hidden),party","send({...adv.visible(s,gm,user,hidden),offers:require('./aid').visible(s,user,gm,hidden),party"]
])
edit('index.html',[
['<script src="/vault.js"></script>','<script src="/vault.js"></script><script src="/aid.js"></script><script src="/aid-ui.js"></script>'],
["let baseHP,privateSheet", "let baseHP,baseResources,privateSheet"],
["baseHP=c?.hp;","baseResources=JSON.stringify([c?.fields?.poolSpent||'',c?.fields?.bio5||'']);baseHP=c?.hp;"],
["id:editing,baseHP,template","id:editing,baseHP,baseResources,template"],
["state=s;localStorage.setItem('darkus-recent-","state=s;window.refreshAid?.();localStorage.setItem('darkus-recent-"]
])
edit('adventure.cjs',[
["switch(a.action){","if(require('./aid').apply(s,a,c,gm,user,hidden,adjust))return true\n switch(a.action){"],
["const f=c.fields??={},info={}","const f=c.fields??={},info=a.kind==='check'?{actor:c.id,at:Date.now()}:{}"],
["const bonus=int(a.bonus,-99,99)+extraEffects.hit",`if(legacy&&c.aid?.courage?.until>Date.now()){
 const v=c.aid.courage.value
 extraEffects.hit+=v;extraEffects.damage+=v;extraEffects.lines.push('Coragem · ataque e dano +'+v)
 }
 const bonus=int(a.bonus,-99,99)+extraEffects.hit`]
])
edit('aid.js',[
["info?.actor===c.id&&!info.inspired", "info?.actor===c.id&&info.at>=entry.since&&!info.inspired"],
["{value:item.value,until:now+", "{value:item.value,since:now,until:now+"]
])
edit('aid-ui.js',[["t[5]?.actor===c.id&&!t[5].audience","t[5]?.actor===c.id&&t[5].at>=c.aid.die.since&&!t[5].audience"]])
edit('sheet-rules.js',[["'Abrir Fechaduras','Adestrar Animais'","'Atuação','Abrir Fechaduras','Adestrar Animais'"]])
edit('test.cjs',[
["const hero=(await player",`{
 for(const edition of ['5e','2024','3.5']){
 const room='/s/'+(await gm('/rooms',{title:'Apoio',edition,public:true})).id
 const source=(await gm(room,{action:'save',name:'Serena',role:'Paladino',hp:20,fields:{auto:'on',level:5,edition,a5:16}})).party[0]
 const rec=(await player(room,{action:'save',name:'Luz',hp:4,fields:{bio4:10,edition}})).party.at(-1)
 const offer={action:'offerAid',id:source.id,target:rec.id,key:'hands',amount:8}
 await player(room,offer,400)
 await gm(room,{action:'fog',mode:'all'})
 await player(room,{action:'offerAid',id:rec.id,target:source.id,key:'hands',amount:1},400)
 await gm(room,{action:'fog',mode:'clear'})
 await gm(room,offer)
 const offerId=(await player(room)).offers[0].id
 await player(room,{action:'resolveAid',id:rec.id,offer:offerId,accept:false})
 assert.ok(!(await gm(room)).party[0].fields.poolSpent)
 const offer2=(await gm(room,offer)).offers[0].id
 const yes={action:'resolveAid',offer:offer2,accept:true,id:rec.id}
 assert.equal((await player(room,yes)).party.at(-1).hp,10)
 await player(room,yes,400)
 assert.equal(JSON.parse((await gm(room)).party[0].fields.poolSpent).hands,6)
 await gm(room,{action:'save',id:source.id,name:'Serena',baseResources:'["",""]'},400)
 const bard=(await gm(room,{action:'save',name:'Tina',role:'Bardo',fields:{auto:'on',level:8,edition,a5:16,ranks35:JSON.stringify({'Atuação':[5,3,0,true]})}})).party.at(-1)
 const key=edition==='3.5'?'song':'inspire'
 const music=(await gm(room,{...offer,id:bard.id,key,amount:1})).offers[0].id
 const recipient=(await player(room,{...yes,offer:music})).party.find(x=>x.id===rec.id)
 if(edition==='3.5')assert.equal(recipient.aid.courage.value,2)
 else{
 assert.equal(recipient.aid.die.value,8)
 const roll=(await player(room,{action:'roll',id:rec.id,d:20})).log.at(-1)
 const spend={action:'spendInspiration',roll:roll[4],id:rec.id,failed:true}
 const total=(await player(room,spend)).log.at(-1)[2]
 assert.ok(total>roll[2]&&total<=roll[2]+8)
 await player(room,spend,400)
 }
 }
}
const hero=(await player`]
])
