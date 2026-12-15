const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto')
process.chdir(__dirname)
const lan=Object.values(require('node:os').networkInterfaces()).flat().find(n=>n.family==='IPv4'&&n.address.startsWith('192.168.'))?.address
const signal=require('./voice.cjs')
const cart=require('./geometry.js')
const adv=require('./adventure.cjs')
const root=fs.existsSync(__dirname+'/acervo')?__dirname:require('node:path').dirname(__dirname)
const assets={'/bob.png':'bob.png','/taverna.png':'taverna.png','/taverna.css':'taverna.css','/taverna.js':'taverna.js','/':'index.html','/mapa.png':'mapa.png','/forja.png':'forja.png','/dice.js':'dice.js'}
const vault=require('./archive.cjs')
const lendas=require('./lendas.cjs')
const mappings={'/carga.js':'carga.js','/companheiros.js':'companheiros.js','/lendas.js':'lendas.js','/lendas2.js':'lendas2.js','/lendas3.js':'lendas3.js','/grimorio.js':'grimorio.js','/grimorio-ui.js':'grimorio-ui.js','/mapas-ui.js':'mapas-ui.js','/campanha-ui.js':'campanha-ui.js','/nomes.js':'nomes.js','/vida-ui.js':'vida-ui.js','/manifest.json':'manifest.json','/sw.js':'sw.js','/overlay.html':'overlay.html','/oficina-ui.js':'oficina-ui.js','/lendas.css':'lendas.css','/painel.css':'painel.css','/origens.js':'origens.js','/regras-ui.js':'regras-ui.js','/figurines.js':'figurines.js','/physical-tray.js':'physical-tray.js','/dice-worker.js':'dice-worker.js','/rapier.js':'node_modules/@dimforge/rapier3d-compat/rapier.es.js','/three.js':'node_modules/three/build/three.module.min.js','/chronicles.js':'chronicles.js','/layers.js':'layers.js','/encounters.js':'encounters.js','/rounds-ui.js':'rounds-ui.js','/entry.js':'entry.js','/aid.js':'aid.js','/aid-ui.js':'aid-ui.js','/requirements.js':'requirements.js','/specialties.js':'specialties.js','/situational.js':'situational.js','/paths.js':'paths.js','/prestige.js':'prestige.js','/options.js':'options.js','/benefits.js':'benefits.js','/catalog-ui.js':'catalog-ui.js','/progression.js':'progression.js','/pools.js':'pools.js','/vault.js':'vault.js','/rules.js':'rules.js','/sheet-rules.js':'sheet-rules.js','/rolling.js':'rolling.js','/tray.js':'tray.js','/upgrade.css':'upgrade.css','/profile.js':'profile.js','/gear.js':'gear.js','/voice.js':'voice.js','/geometry.js':'geometry.js','/atlas.js':'atlas.js','/studio.js':'studio.js','/wizard.js':'wizard.js','/studio.css':'studio.css',
 '/srd51.pdf':'srd51.pdf','/srd52.pdf':'srd52.pdf','/library.js':'library.js','/import.js':'import.js',
 '/pdf.mjs':'node_modules/pdfjs-dist/build/pdf.min.mjs','/pdf.worker.mjs':'node_modules/pdfjs-dist/build/pdf.worker.min.mjs',
 '/ocr.js':'node_modules/tesseract.js/dist/tesseract.min.js','/worker.min.js':'node_modules/tesseract.js/dist/worker.min.js',
 '/tesseract-core-lstm.wasm.js':'node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js'
}
for(const lang of ['por','eng'])mappings['/'+lang+'.traineddata.gz']='node_modules/@tesseract.js-data/'+lang+'/4.0.0_best_int/'+lang+'.traineddata.gz'
for(const f of fs.readdirSync(root+'/acervo'))if(/^[A-Za-z-]+\.(json|md)$/.test(f))mappings['/acervo/'+f]='acervo/'+f
Object.assign(assets,mappings);for(const p in assets)assets[p]=require('node:path').join(fs.existsSync(__dirname+'/'+assets[p])?__dirname:root,assets[p])
const mime={css:'text/css',png:'image/png',js:'text/javascript',mjs:'text/javascript',gz:'application/octet-stream',pdf:'application/pdf',json:'application/json',md:'text/plain; charset=utf-8',html:'text/html; charset=utf-8'}
const clean=(s,n=32)=>String(s??'').trim().slice(0,n)
const num=(x,max)=>Math.max(0,Math.min(max,Math.floor(+x||0)))
const key=(len=24)=>crypto.randomBytes(len).toString('hex')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
function write(f,data){fs.writeFileSync(f+'.tmp',JSON.stringify(data));fs.renameSync(f+'.tmp',f)}
function sheetVersion(c){
 return crypto.createHash('sha256').update(JSON.stringify([c.name,c.role,c.init,c.ac,c.hp,c.notes,c.npc,c.fields])).digest('hex')
}
function characterData(a){
 check(clean(a.name),'Informe o nome do personagem')
 if(a.fields?.customEffects)require('./rules.js').customList(a.fields.customEffects)
 const fields=Object.fromEntries(Object.entries(a.fields||{}).filter(([k])=>/^[a-zA-Z0-9]{1,24}$/.test(k)).slice(0,220).map(([k,v])=>[k,clean(v,k==='portrait'?32000:4000)]))
 return {fields,init:num(a.init,99)-num(-a.init,99),name:clean(a.name),role:clean(a.role),hp:num(a.hp,999),ac:num(a.ac,99)-num(-a.ac,99),notes:clean(a.notes,3000)}
}
function personalFile(user){
 return 'personagens-'+crypto.createHash('sha256').update(user).digest('hex')+'.json'
}
let users

const sessions=new Map(),attempts=new Map()
const derive=(pass,salt)=>new Promise((ok,no)=>crypto.scrypt(pass,salt,64,(e,h)=>e?no(e):ok(h)))
function check(test,error='Ação não permitida'){if(!test)throw new Error(error)}
// Pedidos do túnel (Cloudflare) chegam por uma porta própria, só em 127.0.0.1.
// Eles vêm da internet: nunca contam como "neste computador". O IP real vem no cabeçalho do túnel:
// CF-Connecting-IP (Cloudflare) ou o último endereço de X-Forwarded-For (localhost.run e outros), que é o que o túnel acrescentou.
const TUNNEL_PORT=Number(process.env.TUNNEL_PORT)||3211
const isLocal=req=>!req.tunnel&&req.socket.remoteAddress==='127.0.0.1'
const clientIp=req=>req.tunnel?String(req.headers['cf-connecting-ip']||String(req.headers['x-forwarded-for']||'').split(',').pop().trim()||'túnel'):req.socket.remoteAddress
// Último endereço público visto pelo túnel (ex.: https://abc.lhr.life), usado no botão Convite.
// Some depois de 6 horas sem ninguém entrar por ele, para não oferecer um link de túnel já fechado.
let publicOrigin='',publicSeen=0
const handler=async(req,res)=>{
 if(req.tunnel&&/^[a-z0-9.-]+$/i.test(req.headers.host||'')){publicOrigin='https://'+req.headers.host;publicSeen=Date.now()}
 if(publicOrigin&&Date.now()-publicSeen>6*3600000)publicOrigin=''
 const send=(obj,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
 try{
 const p=new URL(req.url,'http://localhost').pathname
 if(Object.hasOwn(assets,p)){
 res.setHeader('Content-Type',mime[assets[p].split('.').pop()])
 if(!fs.existsSync(assets[p]))return send({error:'Arquivo indisponível'},404)
 res.setHeader('Content-Length',fs.statSync(assets[p]).size)
 return fs.createReadStream(assets[p]).on('error',()=>res.destroy()).pipe(res)}
 const post=req.method==='POST'
 check(post||req.method==='GET')
 if(post)check(req.headers['content-type']==='application/json'&&(!req.headers.origin||req.headers.origin===(req.tunnel?'https://':'http://')+req.headers.host))
 const chunks=[];let size=0
 for await(const chunk of req){size+=chunk.length;check(size<=(p==="/restore"?65000000:p.startsWith("/s/")?11500000:180000),'Ficha muito longa');chunks.push(chunk)}
 const a=post?JSON.parse(Buffer.concat(chunks).toString()):{}
 if(size>180000)check(p==='/restore'||a.action==='mapImage','Envio muito grande')
 const sid=req.headers.cookie?.match(/(?:^|; )darkus=([a-f0-9]+)/)?.[1],session=sessions.get(sid)
 const user=session?.until>Date.now()?session.user:null
 if(p==='/auth'&&post){
 if(a.action==='logout'){sessions.delete(sid);return send({})}
 const ip=clientIp(req)
 const times=(attempts.get(ip)||[]).filter(t=>Date.now()-t<60000)
 check(times.length<15,'Aguarde um minuto');attempts.set(ip,[...times,Date.now()])
 const login=clean(a.login,24)
 check(/^[\p{L}\d_-]{3,24}$/u.test(login)&&typeof a.password==='string'&&a.password.length>=8&&a.password.length<=128,'Use nome de 3 a 24 letras ou números e senha de 8 a 128 caracteres')
 users??=fs.existsSync('users.json')?read('users.json'):[]
 const find=()=>users.find(u=>u.login.toLowerCase()===login.toLowerCase())
 let u=find()
 const salt=u?.salt||key(),hash=await derive(a.password,salt)
 if(a.action==='register'){
 check(!find(),'Nome já cadastrado')
 u={login,salt,hash:hash.toString('hex')};users.push(u);write('users.json',users)
 }else check(u&&crypto.timingSafeEqual(hash,Buffer.from(u.hash,'hex')),'Nome ou senha incorretos')
 const id=key();sessions.set(id,{user:u.login,until:Date.now()+86400000})
 res.setHeader('Set-Cookie','darkus='+id+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400'+(req.tunnel?'; Secure':''))
 return send({user:u.login})
 }
 if(!user)return send({error:'Entre na sua conta'},401)
 if(post&&p==='/restore')return send(vault.restore(a,user))
 if(p==='/community')return send(adv.community(user,a,post,read,write))
 if(p==='/characters'){
 const file=personalFile(user)
 const characters=fs.existsSync(file)?read(file):[]
 if(!post)return send({characters,user})
 if(a.action==='trash')return send({list:vault.versions(file)})
 if(a.action==='recover'){
 check(characters.length<150)
 const hero=vault.version(file,a.version)
 characters.push({...hero,id:crypto.randomUUID(),revision:1})
 write(file,characters);return send({characters,user})
 }
 const saved=characters.find(t=>t.id===a.id)
 check(!a.id||saved,'Personagem não encontrado nesta conta')
 if(a.action==='save'){
 const data=characterData(a)
 if(saved){
 check(a.revision===saved.revision,'A ficha mudou em outra aba. Reabra a área pessoal antes de editar.')
 vault.remember(file,saved,'Edição · '+saved.name,user)
 Object.assign(saved,data,{revision:saved.revision+1})
 }else{
 check(characters.length<150,'Sua área já possui 150 personagens.')
 characters.push({...data,id:crypto.randomUUID(),revision:1})
 }
 }else if(a.action==='delete'&&saved){
 check(a.revision===saved.revision,'A ficha mudou. Reabra a área pessoal.')
 vault.remember(file,saved,saved.name,user)
 characters.splice(characters.indexOf(saved),1)
 }else throw Error('Ação inválida')
 write(file,characters)
 return send({characters,user})
 }
 if(p==='/rooms'){
 if(post){
 const id=key(8),title=clean(a.title,50)
 check(title,'Informe o nome da campanha')
 write(id+'.json',{title,edition:clean(a.edition)||"5e",gm:user,public:!!a.public,invite:key(),members:[],party:[],log:[['Diário','A aventura começa.']]})
 return send({id})}
 const rooms=[]
 for(const f of fs.readdirSync('.').filter(x=>/^[a-f0-9]{16}\.json$/.test(x))){
 const s=read(f)
 if(!s.blocked?.includes(user)&&(s.public||s.gm===user||s.members?.includes(user)))rooms.push({id:f.slice(0,16),title:s.title,edition:s.edition,gm:s.gm,joined:s.members?.includes(user),count:1+(s.members?.length||0),session:s.ext?.session,seats:s.public&&s.ext?.capacity?Math.max(0,s.ext.capacity-(s.members?.length||0)):null,public:s.public})
 }
 return send({rooms,user})
 }
 check(/^\/s\/[a-f0-9]{16}$/.test(p))
 const file=p.slice(3)+'.json'
 if(!fs.existsSync(file))return send({error:'Mesa não encontrada'},404)
 const s=read(file)
 if(!s.gm){
 if(!isLocal(req)||a.action!=='claim')return send({error:'Mesa antiga. O responsável deve assumir a mesa neste computador.',claim:isLocal(req)},403)
 vault.remember(file,s,'Antes de assumir mesa antiga',user)
 Object.assign(s,{gm:user,members:[],public:false,invite:key(),title:s.title||'Ruínas do Sol',edition:s.edition||'5e'})
 for(const t of s.party)t.owner=user
 write(file,s)
 }
 const chief=user===s.gm,gm=chief||!!(s.members.includes(user)&&s.assistants?.includes(user))
 check(chief||!s.blocked?.includes(user),'Acesso suspenso pelo mestre')
 if(!gm&&!s.members.includes(user)){
 if(!s.public&&req.headers['x-invite']!==s.invite)return send({error:'Campanha privada. Peça um convite ao mestre.'},403)
 if(s.public&&s.ext?.capacity&&s.members.length>=s.ext.capacity)return send({error:'Esta campanha está lotada.'},403)
 s.members.push(user);write(file,s)
 }
 if(post){
 if(a.action==='ledger')return send({chief,recipients:gm?s.members:[],entries:vault.journal(s,user,gm),world:vault.worldView(s,chief),linked:!!s.link,members:chief?s.members:[],assistants:chief?s.assistants:[],blocked:chief?s.blocked:[],audit:chief?s.audit||[]:[],versions:chief?vault.versions(file):[]})
 if(['snapshot','backup','recover'].includes(a.action)){
 check(chief)
 if(a.action==='backup')return send(vault.archive(s))
 if(a.action==='recover')return send(vault.copy(vault.version(file,a.version),user))
 vault.remember(file,s,clean(a.title,60)||'Manual',user);return send({ok:true})
 }
 if(['visibility','access','unblock','world','link'].includes(a.action))check(chief)
 }
 if(post&&a.action==='recall')return send({items:vault.context(s,user,gm,a).items})
 if(post&&a.action==='narrator'){
 const ctx=vault.context(s,user,gm,a)
 const reply=await require('./narrator.cjs')(root,{input:a.scope?ctx.input:String(a.input||''),edition:s.edition})
 return send({...reply,sources:ctx.sources,count:ctx.count})
 }
 if(post&&a.action==='voice')return send(signal(p,user,crypto.createHash('sha256').update(sid+p).digest('hex'),a))
 if(!post&&req.headers['x-map']){
 check(s.ext?.image&&req.headers['x-map']===s.ext.image)
 res.writeHead(200,{'Content-Type':'image/'+s.ext.type,'Cache-Control':'private, max-age=3600','X-Content-Type-Options':'nosniff'})
 return fs.createReadStream(s.ext.image+'.map').on('error',()=>res.destroy()).pipe(res)}
 s.fog??=[];s.map??=0
 // Modo TV: mesmo para o mestre, a tela mostra apenas o que os jogadores veem.
 const tv=!post&&req.headers['x-view']==='tv',seeAll=gm&&!tv
 let mask=cart.mask(s,user,seeAll)
 const hidden=t=>mask.has(cart.cell(t,s.ext))
 const c=s.party.find(t=>t.id===a.id)
 if(gm&&req.headers['x-bestiary']==='list'&&!post)return send({entries:s.bestiary||[]})
 if(post&&a.action!=='claim'){
 check(!a.id||(c&&(gm||c.owner===user)))
 if(s.lendas?.rulesLock&&['edition','lendasHomebrewSpell'].includes(a.action))throw Error('As regras estão travadas durante a sessão. Destrave em Mestre → Regras e sessão.')
 if(s.pending&&(['areaCast','lendasCast','lendasCastApply','lendasLegendUse','lendasLair','paintLayer','begin','next','finish','edition','scene','attack','dungeon','remove','status','resolveAid','recover','map','lendasMapSize','fog','visibility','access','link','move'].includes(a.action)||c?.id===s.pending.target&&['save','health'].includes(a.action)))throw Error('Resolva o dano pendente em Reações antes de continuar.')
 const name=c?.name||(gm?'Mestre':user),turnBefore=s.turn
 lendas.snapshot(s,a,c?.name)
 if(lendas.act(s,a,c,gm,user)){}
 else if(String(a.action).startsWith('session'))require('./session-tools.cjs').apply(file,s,a,user,gm)
 else if(a.action==='remember')vault.rememberFact(s,user,gm,a)
 else if(vault.lore(s,a,user,gm,chief,c)){}
 else if(require('./roll-server.cjs').play(s,a,name,c&&require('./regras.cjs').isD20(a)?require('./regras.cjs').penalty(s,c):0)){
 if(c&&s.log.at(-1)[5].terms?.[0]?.sides===20){s.log.at(-1)[5].actor=c.id;s.log.at(-1)[5].at=Date.now()}
 if(['private','master'].includes(a.scope))s.log.at(-1)[5].audience=a.scope==='private'?[user]:[user,s.gm]
 }
 else if(adv.act(s,a,c,gm,user,hidden)){}
 else if(gm&&a.action==='edition'&&clean(a.edition))s.edition=clean(a.edition)
 else if(gm&&a.action==='visibility'){s.public=!s.public;s.invite=key();if(!s.public){s.members=[];s.assistants=[]}}
 else if(gm&&a.action==='map'){s.ext.tiles=[];require('./layers').reset(s);s.map=num(a.map,1);s.fog=[];s.ext.image='';s.ext.marks=[];s.ext.blocks=[];s.ext.features={};s.ext.lights=[];s.ext.dark=false}
 else if(gm&&a.action==='fog'){
 if(a.mode==='all')s.fog=Array.from({length:cart.size(s.ext)},(_,i)=>i)
 else if(a.mode==='clear')s.fog=[]
 else{const i=num(a.cell,cart.size(s.ext)-1);s.fog=s.fog.includes(i)?s.fog.filter(x=>x!==i):[...s.fog,i]}
 }
 else if(gm&&a.action==='remove'&&c){s.party=s.party.filter(t=>t!==c);if(s.turn===c.id){delete s.turn;s.round=0}}
 else if(['languageMessage','mindMessage'].includes(a.action))require('./session-tools.cjs').speak(s,a,c,user,gm,hidden)
 else if(a.action==='chat'&&clean(a.msg))s.log.push([name,clean(a.msg,800)])
 else if(a.action==='move'&&c){
 check(gm||!(c.conditions||[]).some(x=>['restrained','paralyzed','stunned','unconscious'].includes(x.effect)),'Movimento impedido pela condição. O mestre pode reposicionar a peça.')
 const pos={x:num(a.x,cart.cols(s.ext)-1),y:num(a.y,cart.rows(s.ext)-1)}
 check(gm||!cart.obstructed(c,pos,s.ext),'O caminho está bloqueado.')
 check(gm||!hidden(pos),'Área coberta pela névoa')
 const from={x:c.x,y:c.y},turns=require('./rounds.cjs')
 const threats=require('./tactics.cjs').provoked(s,c,from,pos,t=>turns.held(t))
 Object.assign(c,pos)
 require('./mapas.cjs').enter(s,c,from,hidden)
 // Aviso de ataque de oportunidade: o mestre ou o dono decide se usa a reação.
 if(threats.length&&!hidden(c))s.log.push([c.name,'Saiu do alcance de '+threats.map(t=>t.name).join(', ')+' · pode provocar ataque de oportunidade (exceto com Desengajar)'])
 }else if(a.action==='save'&&clean(a.name)){
 const data=characterData(a)
 check(!c?.fields?.shape,'Volte à forma normal antes de editar a ficha.')
 // Companheiros: só liga a uma ficha que você controla, e a peça fica com o dono dessa ficha.
 const leader=data.fields.companionOf?s.party.find(t=>t.id===data.fields.companionOf):null
 if(data.fields.companionOf&&data.fields.companionOf!==c?.fields?.companionOf)check(leader&&leader.id!==c?.id&&!leader.fields?.companionOf&&(gm||leader.owner===user),'Escolha uma ficha da mesa que você controle.')
 if(c&&!a.template&&a.baseVersion!==undefined)check(sheetVersion(c)===a.baseVersion,'A ficha mudou na mesa. Reabra antes de salvar para preservar a outra edição.')
 if(c&&a.baseResources!==undefined)check(a.baseResources===JSON.stringify([c.fields?.poolSpent||'',c.fields?.bio5||'']),'Os recursos mudaram na mesa. Reabra a ficha antes de salvar.')
 if(c&&a.baseHP!==undefined)check(c.hp===a.baseHP,'A vida mudou durante a edição. Reabra a ficha para atualizar.')
 if(gm&&a.template){
 s.bestiary??=[]
 check(s.bestiary.length<150,'Limite de 150 modelos por campanha')
 s.bestiary.push({...data,npc:true,templateId:key(8)})
 }else if(c)Object.assign(c,data,gm?{npc:!!a.npc}:{})
 else{
 check(s.party.length<60,'Limite de personagens atingido')
 // Peças novas entram perto do canto de baixo à esquerda (casa 7,9 no mapa padrão), sem empilhar.
 const C=cart.cols(s.ext),R=cart.rows(s.ext),spot=i=>({x:(Math.min(7,C-1)+i)%C,y:(Math.min(9,R-1)+Math.floor(i/C))%R})
 let i=0;while(i<C*R&&s.party.some(t=>t.x===spot(i).x&&t.y===spot(i).y))i++
 s.party.push({...data,id:crypto.randomUUID(),owner:leader?.owner||user,npc:leader?!!leader.npc:gm&&!!a.npc,...spot(i)})}
 }else throw Error('Ação inválida')
 lendas.afterTurn(file,s,turnBefore);lendas.tally(s);lendas.notes(s)
 if(!s.lastBackup||Date.now()-s.lastBackup>900000||['legacy','remove','visibility','finish','dungeon','map','mapImage','awardEncounter','planEncounter'].includes(a.action)){
 // Ações anônimas (cartão X, sessão zero, avaliação) não deixam o nome da conta no histórico.
 const anonymous=lendas.ANONYMOUS.includes(a.action)
 vault.remember(file,read(file),anonymous?'Cópia automática':'Antes de '+clean(a.action),anonymous?'':user);s.lastBackup=Date.now()
 }
 const event={estate:'Propriedade registrada',legacy:'Sucessão registrada',planEncounter:'Encontro salvo',awardEncounter:'XP do encontro distribuído',save:'Ficha salva',remove:'Ficha retirada',access:'Permissão alterada',unblock:'Desbloqueio',visibility:'Visibilidade alterada',edition:'Edição alterada',map:'Mapa alterado',mapImage:'Imagem do mapa alterada',dungeon:'Masmorra gerada',link:'Vínculo de mundo alterado',world:'Mundo alterado',objective:'Objetivo atualizado',resolve:'Estado do registro alterado',note:'Registro atualizado'}[a.action]
 if(typeof event==='string'){
 const target=['access','unblock'].includes(a.action)?clean(a.member):['save','remove'].includes(a.action)?clean(a.name||c?.name):''
 const role=a.action==='access'?({assistant:'auxiliar',block:'bloqueado',player:'jogador'}[a.role]||'jogador'):''
 s.audit=[{time:Date.now(),user,event,target,role},...(s.audit||[])].slice(0,150)
 }
 s.log=s.log.slice(-150);write(file,s)
 }
 if(post)mask=cart.mask(s,user,gm)
 // Planos de existência: cada jogador só vê as peças do mesmo plano das suas.
 const planes=new Set(s.party.filter(t=>t.owner===user).map(t=>t.plane||''));if(!planes.size)planes.add('')
 const party=s.party.filter(t=>seeAll||!tv&&t.owner===user||!hidden(t)&&planes.has(t.plane||'')).map(t=>seeAll||!tv&&t.owner===user?{...t,edit:true,baseVersion:sheetVersion(t)}:{name:t.name,id:t.id,x:t.x,y:t.y,elev:t.elev,light:t.light,inspired:t.inspired,exhaustion:t.exhaustion,max:t.npc?undefined:Number(t.fields?.bio4)||undefined,hp:t.hp,ac:t.ac,npc:t.npc,initiative:t.initiative,conditions:t.conditions,tokenStyle:t.fields?.tokenStyle,frameColor:t.fields?.frameColor,portrait:t.fields?.portrait})
 send({publicUrl:publicOrigin,lanUrl:lan?'http://'+lan+':3210':'',sessionTools:require("./session-tools.cjs").view(file,user,s,seeAll),serverTime:Date.now(),...adv.visible(s,seeAll,user,hidden),...lendas.view(s,seeAll,user),tv,turnKey:s.turnKey,pending:require('./rounds.cjs').view(s,seeAll,user),offers:require('./aid').visible(s,user,seeAll,hidden),party,user,gm:seeAll,edition:s.edition||"5e",log:require('./session-tools.cjs').history(s.log,tv?'':user),title:s.title,map:s.map,fog:[...mask],shade:seeAll&&s.ext?.dark?[...cart.shade(s)]:undefined,public:s.public,turn:party.some(t=>t.id===s.turn)?s.turn:undefined,invite:chief&&!tv?s.invite:undefined,lan})
 }catch(e){if(process.env.DEBUG&&e.constructor!==Error)console.error(e);send({error:e.constructor===Error?e.message:'Pedido inválido'},400)}
}
if(require.main===module){
 for(const address of ['127.0.0.1',lan].filter(Boolean))http.createServer(handler).listen(3210,address,()=>console.log('Abra http://'+address+':3210'))
 http.createServer((req,res)=>{req.tunnel=true;return handler(req,res)}).listen(TUNNEL_PORT,'127.0.0.1')
}
module.exports=handler


