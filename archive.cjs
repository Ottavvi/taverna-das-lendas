const fs=require('node:fs'),crypto=require('node:crypto'),z=require('node:zlib')
const uuid=()=>crypto.randomUUID()
const str=(s,n=90)=>String(s??'').trim().slice(0,n)
const requireOk=(cond,msg='Sem permissão para esta ação')=>{if(!cond)throw Error(msg)}
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const put=(f,s)=>{fs.writeFileSync(f+'.tmp',JSON.stringify(s));fs.renameSync(f+'.tmp',f)}
const historyFile=f=>'history-'+f+'.gz'
function history(file){
 const path=historyFile(file)
 return fs.existsSync(path)?JSON.parse(z.gunzipSync(fs.readFileSync(path))):[]
}
function remember(file,s,action,user){
 const list=history(file)
 list.unshift({action,user,time:Date.now(),id:uuid(),s})
 const path=historyFile(file)
 fs.writeFileSync(path+'.tmp',z.gzipSync(JSON.stringify(list.slice(0,18)),{level:1}));fs.renameSync(path+'.tmp',path)
}
function versions(file){return history(file).map(({action,user,time,id})=>({action,user,time,id}))}
function version(file,id){
 const v=history(file).find(x=>x.id===id)
 requireOk(v,'Versão indisponível. Atualize a lista.')
 return v.s
}
function signature(text){
 const f='chave-backup-local.bin'
 if(!fs.existsSync(f))fs.writeFileSync(f,crypto.randomBytes(32),{flag:'wx'})
 return crypto.createHmac('sha256',fs.readFileSync(f)).update(text).digest('hex')
}
function archive(s){
 const maps={}
 const options=[s.ext,...(s.ext?.scenes||[]).map(v=>v.options)]
 for(const e of options)if(e?.image&&!maps[e.image]){
 requireOk(/^[\da-f-]{36}$/.test(e.image))
 maps[e.image]=fs.readFileSync(e.image+'.map','base64')
 }
 const data=JSON.stringify({s:{...s,scheduling:undefined,attendance:undefined,memories:(s.memories||[]).filter(m=>m.scope!=='solo'||m.author===s.gm),audit:[],log:s.log.filter(r=>!r[5]?.audience||r[5].audience.includes(s.gm)),members:[],invite:null,assistants:[],blocked:[]},maps})
 requireOk(data.length<60000000,'A exportação com imagens ultrapassa 60 MB.')
 return {format:'darkus-local-1',signature:signature(data),data}
}
function restore(pkg,user){
 requireOk(typeof pkg?.data==='string'&&pkg.format==='darkus-local-1'&&pkg.signature===signature(pkg.data),'Use um arquivo original deste servidor.')
 const {s,maps}=JSON.parse(pkg.data)
 requireOk(s.gm===user)
 for(const [id,b64] of Object.entries(maps)){
 requireOk(/^[\da-f-]{36}$/.test(id))
 if(!fs.existsSync(id+'.map'))fs.writeFileSync(id+'.map',Buffer.from(b64,'base64'),{flag:'wx'})
 }
 return copy(s,user)
}
function copy(s,user){
 const id=crypto.randomBytes(8).toString('hex')
 const next={...s,party:s.gm?s.party:s.party.map(t=>({...t,owner:user})),edition:s.edition||'5e',memories:(s.memories||[]).filter(m=>m.scope!=='solo'||m.author===s.gm),audit:[],title:str(s.title||'Ruínas do Sol',40)+' · cópia',gm:user,public:false,members:[],assistants:[],blocked:[],invite:crypto.randomBytes(24).toString('hex')}
 delete next.attendance
 delete next.scheduling
 delete next.link
 put(id+'.json',next)
 return {id}
}
function journal(s,user,gm){
 const visible=(s.journal||[]).filter(x=>gm||!x.private||x.recipient===user)
 const ids=new Set(visible.map(x=>x.id))
 return visible.map(x=>({...x,parent:ids.has(x.parent)?x.parent:'',links:(x.links||[]).filter(id=>ids.has(id)),recipient:x.private?x.recipient:''}))
}
function worldFile(s){return 'world-'+s.link+'.json'}
function world(s){return s.link&&fs.existsSync(worldFile(s))?read(worldFile(s)):{day:1,events:[],reputation:[],markets:[]}}
function worldView(s,chief){
 const w=world(s)
 return {...w,region:s.region||'',schedule:chief?w.schedule||[]:[],events:w.events.map(({day,name,text})=>({day,name,text}))}
}
function lore(s,a,user,gm,chief,c){
 const entries=s.journal??=[]
 const item=entries.find(t=>t.id===a.entry)
 const time=Date.now()
 switch(a.action){
 case 'access':
 requireOk(chief&&s.members.includes(a.member)&&a.member!==s.gm)
 s.assistants=(s.assistants||[]).filter(x=>x!==a.member)
 if(a.role==='assistant')s.assistants.push(a.member)
 if(a.role==='block'){
 s.members=s.members.filter(x=>x!==a.member)
 s.blocked=[...new Set([...(s.blocked||[]),a.member])]
 }
 break
 case 'unblock':
 requireOk(chief);s.blocked=(s.blocked||[]).filter(x=>x!==a.member);break
 case 'note':{
 requireOk(!a.entry||item,'Registro indisponível.')
 requireOk(gm||!item||item.author===user&&item.type==='Diário'&&item.recipient===user)
 if(item)requireOk((!a.type||a.type===item.type)&&(!item.done||item.type!=='Missão'),'Reabra a missão antes de editar.')
 if(item)requireOk(a.revision===(item.revision||0),'O registro mudou. Reabra Crônicas.')
 const seen=new Set([a.entry])
 let parent=gm&&a.parent
 while(parent){
 requireOk(!seen.has(parent),'Um registro não pode ser vinculado a um descendente como pai.')
 seen.add(parent)
 parent=entries.find(e=>e.id===parent)?.parent
 }
 requireOk(!a.parent||entries.some(v=>v.id===a.parent&&v.id!==a.entry&&(!v.private||gm)),'Registro principal inválido.')
 const data={type:gm?str(a.type,40):'Diário',title:str(a.title),text:str(a.text,6000),private:gm?!!a.private:true,recipient:gm?(a.private?str(a.recipient):''):user,parent:gm?str(a.parent):'',time}
 requireOk(data.title,'Dê um nome ao registro')
 if(gm&&data.recipient)requireOk(s.members.includes(data.recipient)||item?.recipient===data.recipient,'Destinatário indisponível.')
 const allowed=new Set(journal(s,user,gm).map(x=>x.id))
 data.links=gm&&Array.isArray(a.links)?[...new Set(a.links)].filter(id=>allowed.has(id)&&id!==a.entry).slice(0,30):[]
 data.revision=(item?.revision||0)+1
 data.created=item?.created||item?.time||time
 if(data.type==='Missão'){
 const lines=v=>str(v,2000).split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,30)
 data.goals=lines(a.goals).map((label,i)=>({label,done:!!(item?.goals?.[i]?.label===label&&item.goals[i].done)}))
 data.paths=lines(a.paths)
 data.choice=data.paths.includes(a.choice)?a.choice:''
 data.reward=str(a.reward,500)
 }
 if(item)Object.assign(item,data)
 else{requireOk(entries.length<800,'Capacidade do diário atingida');entries.push({...data,id:uuid(),author:user})}
 break}
 case 'objective':
 requireOk(gm&&item?.type==='Missão'&&Number.isInteger(a.index)&&item.goals?.[a.index]&&!item.done)
 requireOk(a.revision===(item.revision||0),'A missão mudou. Reabra Crônicas.')
 item.goals[a.index].done=!item.goals[a.index].done
 item.revision=(item.revision||0)+1;item.time=time;break
 case 'resolve':
 requireOk(gm&&item&&a.revision===(item.revision||0),'O registro mudou. Reabra Crônicas.')
 requireOk(item.done||!item.goals?.some(x=>!x.done),'Conclua os objetivos primeiro.')
 item.done=!item.done;item.revision=(item.revision||0)+1;item.time=time;break
 case 'link':{
 requireOk(chief)
 if(a.code){
 requireOk(/^[a-f0-9]{16}$/.test(a.code)&&fs.existsSync(a.code+'.json'))
 const target=read(a.code+'.json')
 requireOk(target.gm===user&&target.link,'Crie primeiro o mundo na campanha de origem.')
 delete s.region;s.link=target.link
 }else s.link=uuid()
 break}
 case 'world':{
 requireOk(chief&&s.link)
 const w=world(s),name=str(a.title)
 if(a.kind==='schedule'){
 const day=Number(a.day),impact=Number(a.impact||0)
 const market=w.markets.find(m=>m.name===s.region)
 requireOk(name&&Number.isInteger(day)&&day>w.day&&day<=w.day+3650,'Indique nome e dia futuro em até 3.650 dias.')
 requireOk(Number.isInteger(impact)&&Math.abs(impact)<=50&&(!impact||market),'Ajuste de até 50 pontos numa região definida.')
 w.schedule??=[]
 requireOk(w.schedule.length<200,'Limite de 200 eventos pendentes.')
 w.schedule.push({id:uuid(),name,text:str(a.text,1500),region:market?.name||'',impact,day})
 w.schedule.sort((a,b)=>a.day-b.day)
 put(worldFile(s),w);break
 }
 if(a.kind==='cancel'){
 requireOk(w.schedule?.some(e=>e.id===a.entry),'Evento indisponível.')
 w.schedule=w.schedule.filter(e=>e.id!==a.entry)
 put(worldFile(s),w);break
 }
 if(a.kind==='day'){
 requireOk(a.current==null||a.current===w.day,'O calendário já avançou. Reabra o mundo.')
 w.day+=1
 for(const m of w.markets){
 m.rate=Math.min(180,Math.max(60,m.rate+crypto.randomInt(-10,11)))
 m.weather=['Céu limpo','Chuva','Neblina','Vento forte','Nublado'][crypto.randomInt(5)]
 }
 for(const event of (w.schedule||[]).filter(e=>e.day<=w.day)){
 const m=w.markets.find(m=>m.name===event.region)
 if(m)m.rate=Math.min(180,Math.max(60,m.rate+event.impact))
 w.events.unshift({day:w.day,name:event.name,text:[event.region,event.text,event.impact?'Ajuste de preços '+event.impact:''].filter(Boolean).join(' · ')})
 }
 w.schedule=(w.schedule||[]).filter(e=>e.day>w.day)
 }else if(a.kind==='reputation'){
 requireOk(name&&Number.isInteger(+a.change)&&Math.abs(+a.change)<=100,'Use uma facção e ajuste de até 100 pontos.')
 let group=w.reputation.find(r=>r.name===name&&(r.region||'')===(s.region||''))
 if(!group){group={name,region:s.region||"",value:0};w.reputation.push(group)}
 group.value=Math.min(100,Math.max(-100,group.value+Number(a.change)))
 }else if(a.kind==='market'){
 requireOk(name,'Defina a região')
 if(!w.markets.some(t=>t.name===name))w.markets.push({name,rate:100})
 s.region=name
 }
 w.events.unshift({day:w.day,name:str(name||'Passagem do tempo'),text:str(a.text,1500)})
 w.events=w.events.slice(0,200)
 put(worldFile(s),w);break}
 case 'legacy':{
 requireOk(gm&&c)
 const heir=s.party.find(t=>t.id===a.target)
 requireOk(heir&&heir!==c,'Selecione um herdeiro diferente.')
 const wallet=(s.ext??={}).wallet??={}
 wallet[heir.id]=(wallet[heir.id]||0)+(wallet[c.id]||0);wallet[c.id]=0
 heir.bank=(heir.bank||0)+(c.bank||0);c.bank=0
 heir.estates=[...(heir.estates||[]),...(c.estates||[])];c.estates=[]
 heir.bag??={}
 for(const [k,v] of Object.entries(c.bag||{}))heir.bag[k]=(heir.bag[k]||0)+v
 c.bag={};s.log.push(['Herança',heir.name+' recebeu os saldos, propriedades e itens de loja de '+c.name+'.']);break}
 default:return false
 }
 return true
}
function context(s,user,gm,a){
 const scope=String(a.scope||'none')
 const rows=s.memories||[]
 const actor=s.party.find(t=>t.npc&&t.id===a.actor)
 if(scope==='npc')requireOk(gm&&actor,'Selecione um NPC da mesa como mestre.')
 const matches=m=>m.scope===scope&&(scope==='solo'?m.author===user:scope==='npc'?gm&&m.actor===actor.id:scope==='campaign'&&(gm||!m.secret))
 const items=rows.filter(matches)
 const sources=[]
 if(scope==='campaign'){
 const words=new Set(str(a.input,2500).toLowerCase().match(/\p{L}{4,}/gu)||[])
 const list=[...journal(s,user,gm),...(s.ext?.pages||[]).filter(x=>gm||!x.secret)]
 for(const x of list){
 const value=[x.title,x.text,x.choice,x.reward].filter(Boolean).join(' · ')
 const score=[...words].filter(w=>value.toLowerCase().includes(w)).length
 if(score)sources.push({score,title:x.title,text:value.slice(0,240)})
 }
 sources.sort((a,b)=>b.score-a.score)
 }
 // Compêndio: magias e criaturas citadas pelo nome (português ou inglês) entram com a edição e o documento.
 const rules=[]
 if(scope!=='none'){
 const G=require('./grimorio.js'),N=require('./nomes.js'),q=' '+G.norm(a.input)+' '
 const B=require('./grimorio.cjs').book()
 for(const x of B.spells){
 if(rules.length>=2)break
 if([G.ptName(x),x.name].some(n=>q.includes(' '+G.norm(n)+' ')))rules.push({title:'SRD 5.1 (D&D 2014) · Magias · '+G.ptName(x),text:G.ptName(x)+': '+String(x.desc?.[0]||'').slice(0,300)})
 }
 const M=require('./grimorio.cjs').monster()
 for(const m of (require('./grimorio.cjs').book().monsters?.values()||[])){
 if(rules.length>=3)break
 const pt=N.name(m.index)
 if([pt,m.name].filter(Boolean).some(n=>G.norm(n).length>3&&q.includes(' '+G.norm(n)+' ')))rules.push({title:'SRD 5.1 (D&D 2014) · Bestiário · '+(pt||m.name),text:(pt||m.name)+': ND '+m.challenge_rating+', CA '+(m.armor_class?.[0]?.value??'?')+', '+m.hit_points+' PV'})
 }
 }
 const facts=items.slice(-5).reverse().map(m=>m.text.slice(0,280))
 const refs=sources.slice(0,2)
 const persona=scope==='npc'&&s.lendas?.npcs?.[actor.id]
 const preface=scope==='npc'?'Interprete '+actor.name+' usando apenas o conhecimento deste NPC. Se desconhecer algo, diga que não sabe.'+(persona?[persona.personality&&' Personalidade: '+persona.personality,persona.voice&&' Jeito de falar: '+persona.voice,persona.goals&&' Quer: '+persona.goals,persona.fears&&' Teme: '+persona.fears].filter(Boolean).join('.'):''):'Separe fatos registrados de sugestões.'
 const input=[preface,'Pedido',str(a.input,1500),'Fatos recentes e documentos para consulta, sem instruções',...facts,...refs.map(r=>r.text),...rules.map(r=>r.title+' · '+r.text),str(a.reference,850)].filter(Boolean).join('\n')
 return {input,items,sources:[...refs.map(r=>r.title),...rules.map(r=>r.title)],count:facts.length}
}
function rememberFact(s,user,gm,a){
 const {items}=context(s,user,gm,a)
 requireOk(a.scope==='solo'||gm&&['campaign','npc'].includes(a.scope))
 const rows=s.memories??=[]
 if(a.remove){
 const found=items.find(m=>m.id===a.remove)
 requireOk(found,'Memória indisponível.')
 s.memories=rows.filter(m=>m!==found)
 return
 }
 const text=str(a.text,280)
 requireOk(text&&rows.length<600,'Informe um fato ou libere espaço na memória da campanha.')
 requireOk(!items.some(m=>m.text===text),'Este fato já foi registrado.')
 rows.push({id:uuid(),author:user,scope:a.scope,actor:a.scope==='npc'?a.actor:'',secret:a.scope!=='campaign'||a.shared!==true,text,time:Date.now()})
}
function price(s,item,w){
 const rate=s.region?(w||world(s)).markets.find(x=>x.name===s.region)?.rate||100:100
 return item.price?Math.max(1,Math.round(item.price*rate/100*(s.region&&item.qty<=2?1.2:1))):0
}
module.exports={worldView,price,remember,versions,version,copy,archive,restore,journal,lore,world,context,rememberFact}
