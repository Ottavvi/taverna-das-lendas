'use strict'
// Taverna das Lendas · recursos novos da mesa
// Clima e luz · Escudo do mestre · Segurança · Memórias · Guia do turno · Modo TV · efeitos de crítico
;(()=>{
const L=()=>state?.lendas||{}
const tvMode=new URLSearchParams(location.search).get('tv')==='1'
const still=()=>document.documentElement.classList.contains('stillInn')||matchMedia('(prefers-reduced-motion: reduce)').matches
const pick=list=>list[Math.floor(Math.random()*list.length)]
const fmtDate=t=>new Date(t).toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'})
const send=(data)=>sync({id:'',...data})

// ───────────── Modo TV ─────────────
if(tvMode){
 document.documentElement.classList.add('tvMode')
 const original=window.fetch.bind(window)
 window.fetch=(input,init={})=>{
 const path=typeof input==='string'?input:input.url
 if(path.startsWith('/s/')&&(!init.method||init.method==='GET'))init={...init,headers:{...(init.headers||{}),'X-View':'tv'}}
 return original(input,init)
 }
}

// ───────────── Clima e luz ─────────────
const WEATHER={clear:'Céu limpo',rain:'Chuva',storm:'Tempestade',snow:'Neve',fog:'Neblina',ash:'Cinzas e brasas',leaves:'Folhas ao vento'}
const TIME={day:'Dia',dawn:'Alvorecer',dusk:'Entardecer',night:'Noite'}
const sky=document.createElement('canvas');sky.id='lendasSky';sky.setAttribute('aria-hidden','true')
const tint=document.createElement('div');tint.id='lendasTint';tint.setAttribute('aria-hidden','true')
let particles=[],weatherKey='',flash=0
function seed(w){
 const n={clear:0,rain:140,storm:220,snow:110,fog:14,ash:70,leaves:26}[w.kind]*(w.intensity/2)
 particles=Array.from({length:Math.round(n)},()=>spawn(w.kind,true))
}
function spawn(kind,anywhere){
 const p={x:Math.random(),y:anywhere?Math.random():-.05,r:Math.random()}
 if(kind==='rain'||kind==='storm')Object.assign(p,{vx:kind==='storm'?.0035:.0012,vy:.018+p.r*.012,len:.025+p.r*.02})
 if(kind==='snow')Object.assign(p,{vx:0,vy:.0012+p.r*.0016,size:1.2+p.r*2.4,phase:Math.random()*6})
 if(kind==='fog')Object.assign(p,{vx:.0002+p.r*.0003,vy:0,size:.18+p.r*.22,y:Math.random()})
 if(kind==='ash'){Object.assign(p,{vx:(Math.random()-.5)*.0012,vy:-.0012-p.r*.0018,size:1+p.r*2.2,phase:Math.random()*6});if(!anywhere)p.y=1.05}
 if(kind==='leaves')Object.assign(p,{vx:.002+p.r*.002,vy:.0012+p.r*.001,size:4+p.r*5,phase:Math.random()*6,spin:Math.random()*6})
 return p
}
function draw(){
 const w=L().weather||{kind:'clear',time:'day',intensity:2}
 const box=sky.getBoundingClientRect(),W=Math.max(1,Math.round(box.width)),H=Math.max(1,Math.round(box.height)),dpr=Math.min(2,devicePixelRatio||1)
 if(sky.width!==Math.round(W*dpr)||sky.height!==Math.round(H*dpr)){sky.width=Math.round(W*dpr);sky.height=Math.round(H*dpr)}
 const g=sky.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H)
 const moving=!still()
 for(const p of particles){
 if(moving){
 p.x+=p.vx;p.y+=p.vy
 if(p.phase!=null)p.phase+=.03
 if(w.kind==='snow'||w.kind==='ash')p.x+=Math.sin(p.phase)*.0006
 if(p.y>1.05||p.y<-.08||p.x>1.15||p.x<-.15)Object.assign(p,spawn(w.kind,false),w.kind==='fog'?{x:-.3}:{})
 }
 const x=p.x*W,y=p.y*H
 if(w.kind==='rain'||w.kind==='storm'){
 g.strokeStyle='rgba(190,215,240,'+(.25+p.r*.35)+')';g.lineWidth=1+p.r*.6
 g.beginPath();g.moveTo(x,y);g.lineTo(x-p.vx*H*1.6,y-p.len*H);g.stroke()
 }else if(w.kind==='snow'){
 g.fillStyle='rgba(255,255,255,'+(.55+p.r*.4)+')';g.beginPath();g.arc(x,y,p.size,0,7);g.fill()
 }else if(w.kind==='fog'){
 const rad=p.size*W,grad=g.createRadialGradient(x,y,0,x,y,rad)
 grad.addColorStop(0,'rgba(215,220,225,'+(.16*w.intensity/2)+')');grad.addColorStop(1,'rgba(215,220,225,0)')
 g.fillStyle=grad;g.fillRect(x-rad,y-rad,rad*2,rad*2)
 }else if(w.kind==='ash'){
 const hot=p.r>.6
 g.fillStyle=hot?'rgba(255,'+Math.round(120+p.r*80)+',60,'+(.5+.4*Math.sin(p.phase*3))+')':'rgba(70,70,70,.55)'
 g.beginPath();g.arc(x,y,p.size,0,7);g.fill()
 }else if(w.kind==='leaves'){
 g.save();g.translate(x,y);g.rotate(p.spin+(p.phase||0));g.fillStyle=['#b5652a','#c98d2e','#7e8a2c','#a0412a'][Math.floor(p.r*4)]
 g.beginPath();g.ellipse(0,0,p.size,p.size*.45,0,0,7);g.fill();g.restore()
 }
 }
 if(w.kind==='storm'&&moving){
 if(flash<=0&&Math.random()<.004*w.intensity)flash=1
 if(flash>0){g.fillStyle='rgba(235,240,255,'+(flash*.55)+')';g.fillRect(0,0,W,H);flash-=.08}
 }
}
let drawing=false
function weatherLoop(){
 if(drawing)return
 drawing=true
 const step=()=>{draw();if(!still()&&(L().weather?.kind||'clear')!=='clear'&&document.contains(sky))requestAnimationFrame(step);else drawing=false}
 requestAnimationFrame(step)
}
function applyWeather(){
 const w=L().weather||{kind:'clear',time:'day',intensity:2}
 const key=w.kind+w.intensity+w.version
 if(key!==weatherKey){weatherKey=key;seed(w)}
 board.prepend(sky);board.prepend(tint)
 tint.className='time-'+w.time+' kind-'+w.kind
 tint.style.setProperty('--strength',w.intensity/2)
 sky.hidden=w.kind==='clear'
 if(w.kind!=='clear')weatherLoop()
}
document.documentElement.addEventListener('click',e=>{if(e.target?.id==='innMotion')setTimeout(()=>{drawing=false;weatherLoop()},50)})

function weatherPanel(){
 const {body,send:go}=box('Clima e luz')
 const w=L().weather||{kind:'clear',time:'day',intensity:2}
 const grid=ui.cols(body)
 const kind=ui.select(grid,'Clima',Object.entries(WEATHER),w.kind)
 const time=ui.select(grid,'Hora do dia',Object.entries(TIME),w.time)
 const level=ui.select(grid,'Intensidade',[['1','Fraca'],['2','Média'],['3','Forte']],String(w.intensity))
 const announce=ui.input(body,'Anunciar a mudança no diário','','checkbox');announce.checked=true
 ui.desc(body,'Todos veem o efeito sobre o mapa, inclusive no Modo TV. Quem pausou as animações vê uma imagem parada. A luz da noite e do entardecer escurece o mapa sem esconder as peças.')
 const presets=ui.row(body)
 for(const [label,k,t,i] of [['Noite chuvosa','rain','night',2],['Tempestade','storm','dusk',3],['Manhã de neve','snow','dawn',2],['Pântano','fog','day',3],['Vulcão','ash','dusk',2],['Outono','leaves','day',2],['Limpar','clear','day',2]])
 button(presets,label,()=>{kind.value=k;time.value=t;level.value=String(i)})
 ui.action(body,'Aplicar à mesa',()=>go({action:'lendasWeather',kind:kind.value,time:time.value,intensity:+level.value,announce:announce.checked}))
}

// ───────────── Escudo do mestre ─────────────
const NPC={
 first:['Aldren','Brisa','Caelum','Dália','Edrin','Fiora','Gaspar','Helena','Ivo','Jasmira','Kael','Lúcia','Marek','Nívea','Orin','Petra','Quirino','Rosalind','Silas','Talia','Ulric','Vesna','Wendel','Yara','Zoltan','Ayla','Bento','Cyra','Doriano','Elva'],
 last:['Pedraforte','Valemorto','Brasaviva','Correnteza','Tecelua','Ventofundo','Martelo-Rubro','Folhaprata','Olho-de-Corvo','Sal-da-Terra','Fiapo','Montanhês','Grão-Dourado','Ferrugem','Lanterna-Alta'],
 kind:['Humano','Humana','Elfo','Elfa','Anão','Anã','Pequenino','Gnomo','Meio-orc','Draconato','Tiefling','Meio-elfo','Golias','Aasimar'],
 job:['taverneiro','ferreira','guarda do portão','mercador de especiarias','sacerdotisa do templo','caçador','escriba','contrabandista','barqueiro','curandeira','bardo itinerante','coletor de impostos','cartógrafa','mineiro aposentado','alquimista','cavalariço','espiã disfarçada','nobre falido','peregrina','pescador'],
 look:['cicatriz atravessando a sobrancelha','tatuagens de runas nos braços','olhos de cores diferentes','barba trançada com contas','roupas caras, mas remendadas','sempre coberto de fuligem','um dente de ouro','voz rouca e baixa','manca de uma perna','cabelo branco precoce','sardas e sorriso fácil','luvas que nunca tira'],
 manner:['fala rápido e interrompe','cita provérbios inventados','desconfia de magos','ri de nervoso','mexe numa moeda sem parar','fala de si na terceira pessoa','é exageradamente educado','sussurra segredos para qualquer um','reclama do tempo','conta vantagem sobre feitos antigos'],
 want:['pagar uma dívida antes do fim do mês','reencontrar um irmão desaparecido','abrir o próprio negócio','vingar-se de um antigo sócio','proteger a família de uma guilda','ser aceito por um culto','fugir da cidade sem ser visto','descobrir o que há sob o velho poço','recuperar um anel penhorado','provar que não é um ladrão'],
 secret:['deve dinheiro ao chefe do crime local','é filho ilegítimo de um nobre','viu o assassinato da semana passada','trabalha para o inimigo do grupo','guarda um mapa roubado','é um licantropo que esconde a lua cheia','já foi aventureiro e abandonou o grupo','envenenou o antigo patrão','sabe uma entrada secreta do castelo','não tem segredo algum, e isso o incomoda']
}
function makeNPC(){
 return {name:pick(NPC.first)+' '+pick(NPC.last),kind:pick(NPC.kind),job:pick(NPC.job),look:pick(NPC.look),manner:pick(NPC.manner),want:pick(NPC.want),secret:pick(NPC.secret)}
}
function npcText(n){return n.name+' · '+n.kind+', '+n.job+'\nAparência: '+n.look+'\nJeito: '+n.manner+'\nQuer: '+n.want+'\nSegredo: '+n.secret}

const avgOf=formula=>{
 let total=0,dice=0,ok=false
 String(formula).replace(/\s/g,'').replace(/([+-]?)(\d*)d(\d+)|([+-]?)(\d+)/gi,(m,s1,n,f,s2,flat)=>{
 ok=true
 if(f){const k=(+n||1)*(s1==='-'?-1:1);total+=k*(+f+1)/2;dice+=k*(+f+1)/2}
 else total+=(s2==='-'?-1:1)*+flat
 })
 return ok?{total,dice}:null
}
function attackOdds({bonus,ac,mode,critFrom,damage,third,multiplier}){
 const need=ac-bonus
 const one=Math.min(.95,Math.max(.05,(21-need)/20))
 const threat=Math.max(0,Math.min(one,(21-critFrom)/20))
 const twice=p=>mode==='adv'?1-(1-p)**2:mode==='dis'?p*p:p
 const hit=twice(one),critThreat=twice(threat)
 const crit=third?critThreat*one:critThreat
 const avg=avgOf(damage)
 if(!avg)return {hit,crit}
 const critAvg=third?avg.total*multiplier:avg.total+avg.dice
 return {hit,crit,avg:avg.total,critAvg,expected:(hit-crit)*Math.max(0,avg.total)+crit*Math.max(0,critAvg)}
}
window.LendasMath={avgOf,attackOdds}

let monsters=null,conditions=null
async function shieldPanel(){
 const {body}=box('Escudo do mestre')
 ui.desc(body,'Só você vê este painel. As rolagens ocultas aparecem apenas no seu diário.')
 const third=state.edition==='3.5'

 const hidden=detailsBox(body,'Rolagem oculta',true)
 const hr=ui.cols(hidden)
 const formula=ui.input(hr,'Fórmula','1d20'),label=ui.input(hr,'Motivo','Percepção passiva')
 const dc=ui.input(hr,'CD (opcional)','','number')
 const quick=ui.row(hidden)
 for(const f of ['1d20','1d100','2d6','1d4','3d6'])button(quick,f,()=>{formula.value=f})
 ui.action(hidden,'Rolar escondido',()=>send({action:'roll',formula:formula.value,label:label.value.slice(0,60),dc:dc.value,scope:'private'}))

 const odds=detailsBox(body,'Chance de acerto e dano médio',true)
 const og=ui.cols(odds)
 const atk=ui.input(og,'Bônus de ataque',5,'number'),ac=ui.input(og,'CA do alvo',15,'number')
 const dmg=ui.input(og,'Dano','1d8+3')
 const mode=ui.select(og,'Teste',[['normal','Normal'],['adv','Vantagem'],['dis','Desvantagem']])
 const crit=ui.select(og,'Crítico a partir de',[['20','20'],['19','19'],['18','18'],['17','17'],['15','15']])
 const mult=ui.select(og,'Multiplicador (3.5)',[['2','×2'],['3','×3'],['4','×4']])
 mode.disabled=third;mult.disabled=!third
 const target=ui.select(og,'Usar CA de',[['','Valor manual'],...state.party.map(t=>[t.id,t.name+' · CA '+t.ac])])
 target.onchange=()=>{const t=state.party.find(x=>x.id===target.value);if(t)ac.value=t.ac;calc()}
 const out=ui.el(odds,'div',null,'lendasOdds')
 function calc(){
 const r=attackOdds({bonus:+atk.value||0,ac:+ac.value||10,mode:third?'normal':mode.value,critFrom:+crit.value,damage:dmg.value,third,multiplier:+mult.value})
 const pct=x=>Math.round(x*100)+'%'
 out.replaceChildren()
 for(const [k,v] of [['Acerto',pct(r.hit)],['Crítico',pct(r.crit)],['Dano médio',r.avg!=null?r.avg.toFixed(1):'—'],['Dano no crítico',r.critAvg!=null?r.critAvg.toFixed(1):'—'],['Dano esperado por ataque',r.expected!=null?r.expected.toFixed(1):'—']]){
 const cell=ui.el(out,'div');ui.el(cell,'small',k);ui.el(cell,'strong',v)
 }
 }
 for(const el of [atk,ac,dmg,mode,crit,mult])el.oninput=el.onchange=calc
 calc()
 ui.desc(odds,third?'Na 3.5 o crítico precisa ser confirmado com um segundo acerto. O cálculo já considera isso.':'Um 1 natural sempre erra e um 20 natural sempre acerta. No crítico, os dados de dano são dobrados.')

 const morale=detailsBox(body,'Moral das criaturas')
 ui.desc(morale,'Teste quando a criatura cai para metade dos PV ou quando o líder do grupo cai. Em uma falha, ela recua, foge ou se rende, a seu critério.')
 const enemies=state.party.filter(t=>t.npc)
 if(!enemies.length)ui.desc(morale,'Nenhuma criatura na mesa.')
 else{
 // Moral coletiva: um teste para o bando, com CD maior quanto mais gente caiu.
 const fallen=enemies.filter(t=>t.hp<=0).length,shaken=enemies.filter(t=>t.hp>0&&t.hp<=(Number(t.fields?.bio4)||t.hp)/2).length
 const r=ui.row(morale)
 const dc=10+Math.min(10,fallen*2+shaken)
 ui.el(r,'span','Bando: '+enemies.length+' criaturas · '+fallen+' caídas · '+shaken+' abaladas · CD sugerida '+dc).style.flex=1
 button(r,'Testar moral do bando',()=>send({action:'roll',formula:'1d20',label:'Moral do bando',dc,scope:'private'}))
 }
 for(const t of enemies){
 const row=ui.row(morale)
 const max=Number(t.fields?.bio4)||t.hp||1,ratio=t.hp/max
 const tag=ui.el(row,'span',t.name+' · '+t.hp+'/'+max+' PV'+(ratio<=.5?' · abalado':''),ratio<=.5?'lendasWarn':'')
 tag.style.flex=1
 const mod=ui.input(row,'Mod.',Math.floor(((Number(t.fields?.a4)||10)-10)/2),'number');mod.style.width='60px'
 button(row,'Testar moral',()=>send({action:'roll',formula:'1d20'+(+mod.value>=0?'+':'')+(+mod.value||0),label:'Moral · '+t.name.slice(0,40),dc:10,scope:'private'}))
 }

 const tactics=detailsBox(body,'Regras táticas do mapa')
 const tc=L().tactics||{}
 const cover=ui.input(tactics,'Cobertura: criaturas e objetos do mapa no caminho dão '+(third?'+4 contra ataques à distância':'+2 (criaturas, móveis, baú, arbusto) ou +5 (árvore, rocha) na CA'),'','checkbox');cover.checked=tc.cover!==false
 const opp=ui.input(tactics,'Avisar no diário quando alguém sai do alcance de um inimigo (ataque de oportunidade)','','checkbox');opp.checked=tc.opportunity!==false
 const flank=ui.input(tactics,third?'Flanqueamento: +2 no ataque corpo a corpo (regra da 3.5)':'Flanqueamento: vantagem no corpo a corpo (regra opcional do Guia do Mestre)','','checkbox');flank.checked=!!tc.flanking
 ui.action(tactics,'Salvar regras táticas',()=>send({action:'lendasTactics',cover:cover.checked,opportunity:opp.checked,flanking:flank.checked}))
 const timer=detailsBox(body,'Cronômetro por turno')
 const secs=ui.select(timer,'Ao mudar de turno, iniciar o cronômetro compartilhado com',[['0','Desligado'],['30','30 segundos'],['60','1 minuto'],['90','1 min 30 s'],['120','2 minutos'],['180','3 minutos'],['300','5 minutos']],String(L().turnTimer||0))
 ui.desc(timer,'O tempo reinicia sozinho a cada Avançar turno e aparece para todos no Conselho.')
 ui.action(timer,'Salvar',()=>send({action:'lendasTurnTimer',seconds:+secs.value}))

 const npcBox=detailsBox(body,'Gerador rápido de PdM')
 const npcOut=ui.input(npcBox,'Personagem gerado','','area');npcOut.rows=5
 let current
 const npcRow=ui.row(npcBox)
 const roll=()=>{current=makeNPC();npcOut.value=npcText(current)}
 button(npcRow,'Gerar outro',roll)
 button(npcRow,'Criar ficha na mesa',()=>{if(!current)roll();edit({name:current.name.slice(0,32),npc:true,role:current.kind+' · '+current.job,hp:8,ac:11,init:0,notes:npcOut.value.slice(0,3000)})})
 button(npcRow,'Guardar no Mundo (privado)',()=>{if(!current)roll();send({action:'page',kind:'Personagem',title:current.name,text:npcOut.value,secret:true})})
 roll()

 const enc=detailsBox(body,'Encontro rápido · bestiário SRD 2014')
 const eg=ui.cols(enc)
 const levels=state.party.filter(t=>!t.npc).map(t=>+t.fields?.level||1)
 const avg=levels.length?Math.round(levels.reduce((a,b)=>a+b,0)/levels.length):1
 const crMin=ui.input(eg,'ND mínimo',Math.max(0,Math.floor(avg/4)),'number'),crMax=ui.input(eg,'ND máximo',Math.max(1,Math.ceil(avg/2)+1),'number')
 const kinds=ui.select(eg,'Tipo',[['','Qualquer'],['beast','Fera'],['humanoid','Humanoide'],['undead','Morto-vivo'],['monstrosity','Monstruosidade'],['fiend','Ínfero'],['dragon','Dragão'],['elemental','Elemental'],['aberration','Aberração'],['giant','Gigante'],['fey','Fada'],['construct','Constructo'],['ooze','Limo'],['plant','Planta']])
 const encOut=ui.el(enc,'div',null,'lendasList')
 ui.action(enc,'Sortear encontro',async()=>{
 monsters??=await (await fetch('/acervo/Monsters.json')).json()
 const pool=monsters.filter(m=>m.challenge_rating>=+crMin.value&&m.challenge_rating<=+crMax.value&&(!kinds.value||m.type===kinds.value))
 encOut.replaceChildren()
 if(!pool.length)return ui.desc(encOut,'Nada encontrado com esses filtros.')
 const groups=Array.from({length:1+Math.floor(Math.random()*Math.min(3,pool.length))},()=>pick(pool))
 const unique=[...new Map(groups.map(m=>[m.index,m])).values()]
 let xp=0
 for(const m of unique){
 const count=m.challenge_rating<avg/3?2+Math.floor(Math.random()*4):1+Math.floor(Math.random()*2)
 xp+=count*(m.xp||0)
 const row=ui.row(encOut)
 ui.el(row,'span',count+' × '+m.name+' · ND '+m.challenge_rating+' · '+m.hit_points+' PV').style.flex=1
 button(row,'Ver e adicionar',()=>openEntry(m.index))
 }
 ui.desc(encOut,'XP bruto: '+xp.toLocaleString('pt-BR')+' para '+(levels.length||1)+' personagem(ns) de nível médio '+avg+'. Ajuste a quantidade à vontade.')
 })

 const cond=detailsBox(body,'Condições · consulta rápida')
 const list=ui.el(cond,'div',null,'lendasList')
 conditions??=await (await fetch('/acervo/Conditions.json')).json().catch(()=>[])
 for(const c of conditions){const d=detailsBox(list,c.name);for(const line of c.desc||[])ui.el(d,'p',line.replace(/^-\s*/,''))}
}

// ───────────── Segurança e conforto ─────────────
const TONES={combate:'Combate',exploracao:'Exploração',interpretacao:'Interpretação',misterio:'Mistério',humor:'Humor'}
function safetyPanel(){
 const {body}=box('Segurança e conforto da mesa')
 const l=L()

 const x=detailsBox(body,'Cartão X',true)
 ui.desc(x,'Se algo na cena incomodar você, toque o cartão. Ninguém fica sabendo quem tocou e ninguém precisa explicar. O mestre ajusta ou pula a cena.')
 const xb=button(x,'✕ Tocar o cartão X',async()=>{if(confirm('Tocar o cartão X de forma anônima?'))await send({action:'lendasXCard'})});xb.className='lendasX'
 if(state.gm&&l.xcard){
 ui.desc(x,'Cartão tocado às '+new Date(l.xcard).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'.')
 ui.action(x,'Cena ajustada · esconder o aviso',()=>send({action:'lendasXClear'}))
 }

 const warn=detailsBox(body,'Avisos de conteúdo',true)
 if(l.warnings?.length){const ul=ui.el(warn,'ul');for(const w of l.warnings)ui.el(ul,'li',w)}
 else ui.desc(warn,'Nenhum aviso cadastrado.')
 if(state.gm){
 const area=ui.input(warn,'Um aviso por linha (ex.: aranhas, tortura sugerida, morte de animais)',(l.warnings||[]).join('\n'),'area')
 ui.action(warn,'Salvar avisos',()=>send({action:'lendasWarnings',warnings:area.value}))
 }

 const zero=detailsBox(body,'Sessão zero · limites e preferências',!l.zero?.mine)
 ui.desc(zero,'Linhas são temas que não devem aparecer. Véus são temas que podem acontecer fora de cena, sem detalhes. O mestre vê as respostas misturadas e sem nomes.')
 const mine=l.zero?.mine||{lines:[],veils:[],tone:{},note:''}
 const zc=ui.cols(zero)
 const lines=ui.input(zc,'Linhas · uma por linha',mine.lines.join('\n'),'area')
 const veils=ui.input(zc,'Véus · uma por linha',mine.veils.join('\n'),'area')
 const tone={}
 const tc=ui.cols(zero)
 for(const [k,label] of Object.entries(TONES)){
 tone[k]=ui.input(tc,label+' · 1 a 5',mine.tone?.[k]||3,'range');tone[k].min=1;tone[k].max=5
 }
 const note=ui.input(zero,'Outra observação para o mestre (opcional)',mine.note||'')
 const zr=ui.row(zero)
 ui.action(zr,l.zero?.mine?'Atualizar minhas respostas':'Enviar respostas',()=>send({action:'lendasZero',lines:lines.value,veils:veils.value,note:note.value,tone:Object.fromEntries(Object.entries(tone).map(([k,el])=>[k,+el.value]))}))
 if(l.zero?.mine)button(zr,'Apagar minhas respostas',()=>send({action:'lendasZero',clear:true}))
 if(state.gm&&l.zero?.summary){
 const s=l.zero.summary
 heading(zero,'Resumo do grupo · '+l.zero.count+' resposta(s)')
 const sum=ui.el(zero,'div',null,'lendasOdds')
 for(const [k,label] of Object.entries(TONES)){const c=ui.el(sum,'div');ui.el(c,'small',label);ui.el(c,'strong',s.tone[k]?s.tone[k]+' / 5':'—')}
 ui.el(zero,'p','Linhas: '+(s.lines.join(' · ')||'nenhuma'))
 ui.el(zero,'p','Véus: '+(s.veils.join(' · ')||'nenhum'))
 if(s.notes.length)ui.el(zero,'p','Observações: '+s.notes.join(' · '))
 }

 const fb=detailsBox(body,'Avaliação anônima da sessão')
 ui.desc(fb,l.feedback?.voted?'Você já avaliou esta rodada. Pode mudar a nota se quiser.':'Conte como foi a sessão. O mestre vê só a média e os comentários, sem nomes.')
 const fr=ui.cols(fb)
 const score=ui.select(fr,'Nota',[['5','5 · Incrível'],['4','4 · Muito boa'],['3','3 · Boa'],['2','2 · Fraca'],['1','1 · Ruim']],'4')
 const comment=ui.input(fr,'Comentário (opcional)','')
 ui.action(fb,'Enviar avaliação',()=>send({action:'lendasFeedback',score:+score.value,text:comment.value}))
 if(state.gm&&l.feedback?.summary){
 const s=l.feedback.summary
 heading(fb,'Rodada '+l.feedback.round+' · '+l.feedback.count+' avaliação(ões) · média '+(s.average||'—'))
 const bars=ui.el(fb,'div',null,'lendasBars')
 const top=Math.max(1,...s.spread)
 s.spread.forEach((n,i)=>{const b=ui.el(bars,'div');ui.el(b,'small',String(i+1));const f=ui.el(b,'i');f.style.height=(n/top*100)+'%';ui.el(b,'span',String(n))})
 for(const c of s.comments)ui.el(fb,'p','“'+c+'”')
 button(fb,'Começar nova rodada de avaliação',()=>{if(confirm('Arquivar as notas atuais e abrir uma nova rodada?'))send({action:'lendasFeedbackReset'})})
 }
}

// ───────────── Memórias da campanha ─────────────
const FATES=['Caído','Aposentado','Desaparecido','Ascendido']
function statsRows(){
 const rows=[]
 for(const [who,dice] of Object.entries(L().stats||{})){
 const d20=dice.d20||{rolls:0,sum:0,max:0,min:0}
 const other=Object.entries(dice).filter(([k])=>k!=='d20').map(([k,v])=>v.rolls+'×'+k+' (média '+(v.sum/v.rolls).toFixed(1)+')').join(', ')
 rows.push({who,d20,other,total:Object.values(dice).reduce((n,v)=>n+v.rolls,0)})
 }
 return rows.sort((a,b)=>b.total-a.total)
}
function memoriesPanel(){
 const {body}=box('Memórias da campanha')
 const l=L()

 const mom=detailsBox(body,'Momentos memoráveis',true)
 const moments=l.moments||[]
 if(!moments.length)ui.desc(mom,'Nenhum momento guardado ainda. Aquela jogada épica merece ficar aqui.')
 for(const m of [...moments].reverse()){
 const card=ui.el(mom,'blockquote',null,'lendasMoment'+(m.approved?'':' pending'))
 ui.el(card,'p',m.text)
 ui.el(card,'small',(m.who?m.who+' · ':'')+fmtDate(m.at)+(m.approved?'':' · aguardando o mestre'))
 if(state.gm){
 const r=ui.row(card)
 if(!m.approved)button(r,'Aprovar',()=>send({action:'lendasMomentReview',moment:m.id}))
 button(r,'Retirar',()=>{if(confirm('Retirar este momento?'))send({action:'lendasMomentReview',moment:m.id,remove:true})})
 }
 }
 const add=ui.el(mom,'div')
 const text=ui.input(add,'Novo momento','','area');text.rows=2;text.maxLength=300
 const who=ui.select(add,'Protagonista',[['','Grupo todo'],...state.party.map(t=>[t.name,t.name])])
 const r=ui.row(add)
 button(r,'Usar a última fala do diário',()=>{
 const row=[...(state.log||[])].reverse().find(x=>x[1]&&!x[5])
 if(row){text.value=row[0]+': '+row[1];who.value=state.party.some(t=>t.name===row[0])?row[0]:''}
 })
 ui.action(r,state.gm?'Guardar momento':'Sugerir ao mestre',()=>send({action:'lendasMoment',text:text.value,who:who.value}))

 const mem=detailsBox(body,'Memorial dos heróis',!!(l.memorial||[]).length)
 const wall=ui.el(mem,'div',null,'lendasMemorial')
 if(!(l.memorial||[]).length)ui.desc(wall,'Ninguém tombou ou se aposentou ainda.')
 for(const h of l.memorial||[]){
 const card=ui.el(wall,'article')
 if(h.portrait){const img=ui.el(card,'img');img.src=h.portrait;img.alt=''}
 ui.el(card,'strong',h.name)
 ui.el(card,'small',[h.fate,h.role,h.level?'nível '+h.level:'',fmtDate(h.at)].filter(Boolean).join(' · '))
 if(h.epitaph)ui.el(card,'p','“'+h.epitaph+'”')
 if(state.gm)button(card,'Remover',()=>{if(confirm('Remover '+h.name+' do memorial?'))send({action:'lendasMemorial',remove:true,entry:h.id})})
 }
 if(state.gm){
 const f=ui.el(mem,'fieldset');ui.el(f,'legend','Registrar no memorial')
 const g=ui.cols(f)
 const target=ui.select(g,'Personagem',state.party.filter(t=>!t.npc).map(t=>[t.id,t.name]))
 const fate=ui.select(g,'Destino',FATES)
 const epitaph=ui.input(f,'Epitáfio','');epitaph.maxLength=300
 const retire=ui.input(f,'Retirar a peça da mesa','','checkbox')
 ui.action(f,'Registrar',()=>send({action:'lendasMemorial',target:target.value,fate:fate.value,epitaph:epitaph.value,retire:retire.checked}))
 }

 const st=detailsBox(body,'Estatísticas dos dados')
 const rows=statsRows()
 if(!rows.length)ui.desc(st,'As rolagens públicas feitas a partir de agora entram aqui.')
 else{
 const t=ui.el(st,'table',null,'lendasTable'),h=ui.el(ui.el(t,'thead'),'tr')
 for(const c of ['Quem','d20','Média d20','20 naturais','1 naturais','Outros dados'])ui.el(h,'th',c)
 const tb=ui.el(t,'tbody')
 for(const r of rows){
 const tr=ui.el(tb,'tr')
 for(const v of [r.who,r.d20.rolls,r.d20.rolls?(r.d20.sum/r.d20.rolls).toFixed(1):'—',r.d20.max,r.d20.min,r.other||'—'])ui.el(tr,'td',String(v))
 }
 }
 const pref=ui.select(st,'Efeito no seu crítico e na falha crítica (só neste navegador)',[['fogo','Fogo'],['gelo','Gelo'],['raio','Raio'],['sombra','Sombra'],['arcano','Arcano'],['nenhum','Sem efeito']],localStorage.getItem('lendas-crit')||'fogo')
 pref.onchange=()=>{localStorage.setItem('lendas-crit',pref.value);burst(20,'Prévia',pref.value)}
 if(state.gm&&rows.length)button(st,'Zerar estatísticas',()=>{if(confirm('Zerar as estatísticas de todos?'))send({action:'lendasStatsReset'})})

 const book=detailsBox(body,'Livro da campanha')
 ui.desc(book,'Gera uma página com as crônicas públicas, os momentos aprovados, o memorial e as estatísticas. Na janela de impressão, escolha Salvar como PDF.')
 ui.action(book,'Gerar livro',()=>printBook())
}
function printBook(){
 const l=L(),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
 const pages=(state.ext?.pages||[]).filter(p=>!p.secret)
 const sections=[]
 sections.push('<h1>'+esc(state.title)+'</h1><p class="sub">Livro da campanha · '+esc(state.edition)+' · '+fmtDate(Date.now())+'</p>')
 if(state.ext?.mission)sections.push('<h2>Missão</h2><p>'+esc(state.ext.mission)+'</p>')
 if(pages.length)sections.push('<h2>Crônicas</h2>'+pages.map(p=>'<h3>'+esc(p.kind)+' · '+esc(p.title)+'</h3><p>'+esc(p.text)+'</p>').join(''))
 const moments=(l.moments||[]).filter(m=>m.approved)
 if(moments.length)sections.push('<h2>Momentos memoráveis</h2>'+moments.map(m=>'<blockquote>'+esc(m.text)+'<cite>'+esc(m.who||'O grupo')+' · '+fmtDate(m.at)+'</cite></blockquote>').join(''))
 if((l.memorial||[]).length)sections.push('<h2>Memorial dos heróis</h2>'+l.memorial.map(h=>'<div class="hero">'+(h.portrait?'<img src="'+esc(h.portrait)+'">':'')+'<b>'+esc(h.name)+'</b> · '+esc(h.fate)+(h.role?' · '+esc(h.role):'')+(h.epitaph?'<p>“'+esc(h.epitaph)+'”</p>':'')+'</div>').join(''))
 const rows=statsRows()
 if(rows.length)sections.push('<h2>Os dados não mentem</h2><table><tr><th>Quem</th><th>d20</th><th>Média</th><th>20</th><th>1</th></tr>'+rows.map(r=>'<tr><td>'+esc(r.who)+'</td><td>'+r.d20.rolls+'</td><td>'+(r.d20.rolls?(r.d20.sum/r.d20.rolls).toFixed(1):'—')+'</td><td>'+r.d20.max+'</td><td>'+r.d20.min+'</td></tr>').join('')+'</table>')
 const heroes=state.party.filter(t=>!t.npc)
 if(heroes.length)sections.push('<h2>O grupo</h2><ul>'+heroes.map(t=>'<li>'+esc(t.name)+(t.role?' · '+esc(t.role):'')+(t.fields?.level?' · nível '+esc(t.fields.level):'')+'</li>').join('')+'</ul>')
 const w=window.open('','_blank')
 if(!w)return alert('Permita a abertura de janelas para gerar o livro.')
 w.document.write('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>'+esc(state.title)+' · Livro da campanha</title><style>body{font:15px/1.6 Georgia,serif;color:#2a1d12;background:#f4ead3;max-width:760px;margin:40px auto;padding:0 28px}h1{font-family:Cinzel,Georgia;font-size:42px;margin:0;color:#5a2d0c;text-align:center}.sub{text-align:center;font-style:italic;margin-bottom:40px}h2{font-family:Cinzel,Georgia;border-bottom:2px solid #8a5a2b;margin-top:36px;color:#5a2d0c;page-break-after:avoid}blockquote{border-left:4px solid #8a5a2b;margin:14px 0;padding:4px 14px;font-style:italic}cite{display:block;font-size:.85em;color:#6b4a2b}table{border-collapse:collapse;width:100%}td,th{border:1px solid #b89466;padding:4px 8px;text-align:left}.hero{margin:12px 0;overflow:hidden}.hero img{float:left;width:64px;height:64px;object-fit:cover;border-radius:50%;margin-right:12px}@media print{body{background:white;margin:0}}</style><body>'+sections.join('')+'<script>setTimeout(()=>print(),400)<\/script></body></html>')
 w.document.close()
}

// ───────────── Guia do turno e glossário ─────────────
const TURN5=[
 ['Movimento','Ande até o seu deslocamento. Dá para dividir: andar, agir e andar de novo.'],
 ['Uma ação','Atacar, Conjurar uma magia, Disparada (dobra o movimento), Desengajar (sem ataques de oportunidade), Esquivar, Ajudar, Esconder, Preparar uma ação, Procurar ou Usar um objeto.'],
 ['Ação bônus','Só existe se algo na sua ficha conceder, como algumas magias e habilidades de classe.'],
 ['Reação','Uma por rodada, até mesmo no turno dos outros. O exemplo clássico é o ataque de oportunidade.'],
 ['De graça','Interagir com um objeto simples (sacar a espada, abrir uma porta) e falar algumas palavras.']
]
const TURN35=[
 ['Ação padrão + ação de movimento','Por exemplo, atacar uma vez e andar até o seu deslocamento. Você pode trocar a ação padrão por outra de movimento.'],
 ['Ou uma ação de rodada completa','Ataque total (todos os seus ataques), corrida (4× o deslocamento) ou retirada.'],
 ['Passo de 1,5 m','Se não andar mais nada no turno, pode dar um passo sem provocar ataques de oportunidade.'],
 ['Ação rápida e imediata','Uma por rodada no total, quando alguma habilidade permitir.'],
 ['Ações livres','Falar, largar um item. Quantas o mestre achar razoáveis.']
]
const GLOSSARY=[
 ['CA · Classe de Armadura','Quão difícil é acertar você. O ataque precisa igualar ou passar a CA.'],
 ['PV · Pontos de Vida','A sua resistência. Em 0 você cai inconsciente (ou morre, dependendo da edição e do dano).'],
 ['PV temporários','Uma camada extra que absorve dano primeiro. Não somam com outros PV temporários.'],
 ['CD · Classe de Dificuldade','O número que o teste precisa alcançar para dar certo.'],
 ['d20, d6, 2d6+3','“d” é dado. 2d6+3 é rolar dois dados de seis lados e somar 3.'],
 ['kh / kl','Manter o maior (keep high) ou o menor (keep low). 2d20kh1 é rolar com vantagem.'],
 ['Vantagem','Role dois d20 e use o maior. Desvantagem: use o menor. Elas se anulam.'],
 ['Iniciativa','Teste de Destreza no começo do combate. Define a ordem dos turnos.'],
 ['Salvaguarda','Teste de resistência contra um efeito, como veneno ou uma magia. Na 3.5: Fortitude, Reflexos e Vontade.'],
 ['Modificador de atributo','(atributo − 10) ÷ 2, arredondado para baixo. Força 16 dá +3.'],
 ['Bônus de proficiência','Somado a tudo em que você é treinado. Começa em +2 e cresce com o nível.'],
 ['Ação bônus','Uma ação curta extra, só quando algo concede.'],
 ['Reação','Uma resposta instantânea, uma vez por rodada, mesmo fora do seu turno.'],
 ['Ataque de oportunidade','Quando um inimigo sai do seu alcance, você pode gastar a reação para atacá-lo.'],
 ['Concentração','Algumas magias exigem foco. Ao levar dano, faça uma salvaguarda de Constituição para mantê-las.'],
 ['Crítico','Um 20 natural no ataque. Na 5e os dados de dano dobram. Na 3.5 é preciso confirmar.'],
 ['Testes de morte','Na 5e, em 0 PV role um d20 por turno: 10 ou mais é sucesso. Três sucessos estabilizam, três falhas matam.'],
 ['Descanso curto e longo','Pausas de 1 hora e de 8 horas que recuperam PV e recursos.'],
 ['Dados de vida','Dados que você gasta no descanso curto para recuperar PV.'],
 ['Espaço de magia','A “energia” que os conjuradores gastam. Truques não gastam espaços.'],
 ['Ritual','Algumas magias podem ser feitas em 10 minutos a mais sem gastar espaço.'],
 ['Cobertura','Estar atrás de algo aumenta a sua CA: meia (+2), três quartos (+5) ou total (não pode ser alvo).'],
 ['Terreno difícil','Cada 1,5 m custa o dobro do movimento.'],
 ['Surpresa','Quem é pego desprevenido perde o primeiro turno do combate.'],
 ['Exaustão','Cansaço acumulado em níveis. Cada nível piora os seus testes.'],
 ['Inspiração','Um prêmio do mestre por boa interpretação. Use para ganhar vantagem (ou rerrolar, na 2024).'],
 ['Maestria em arma (2024)','Efeito extra de uma arma que você domina, como derrubar ou empurrar.'],
 ['BBA (3.5)','Bônus base de ataque. Cresce com o nível e dá ataques extras: +6/+1.'],
 ['Ataque de toque (3.5)','Ignora armadura e escudo. Usa a CA de toque.'],
 ['CA surpresa (3.5)','A sua CA sem o bônus de Destreza, antes de você agir no combate.'],
 ['ND · Nível de Desafio','O poder de uma criatura. Um grupo de quatro de nível igual ao ND costuma vencer.'],
 ['XP · Experiência','Pontos que fazem o personagem subir de nível.'],
 ['PdM · Personagem do Mestre','Qualquer personagem controlado pelo mestre (NPC, em inglês).'],
 ['Mestre','Quem narra o mundo, interpreta os PdMs e aplica as regras.'],
 ['Sessão zero','Conversa antes da campanha sobre tom, limites e expectativas.'],
 ['Cartão X','Ferramenta anônima para pular uma cena que incomoda alguém.']
]
function guidePanel(){
 const {body}=box('Guia do turno')
 const third=state.edition==='3.5'
 const me=state.party.find(t=>t.id===selected)||state.party.find(t=>t.edit&&!t.npc)
 if(me){
 const card=ui.el(body,'div',null,'lendasMe')
 ui.el(card,'strong',me.name+(me.role?' · '+me.role:''))
 const stats=ui.el(card,'div',null,'lendasOdds')
 for(const [k,v] of [['PV',me.hp+(me.fields?.bio4?' / '+me.fields.bio4:'')],['CA',me.ac],['Deslocamento',me.fields?.bio6||'9 m'],['Iniciativa',(me.init>=0?'+':'')+(me.init||0)]]){const c=ui.el(stats,'div');ui.el(c,'small',k);ui.el(c,'strong',String(v))}
 if(state.turn===me.id)ui.el(card,'p','É a sua vez!','lendasNow')
 }
 heading(body,'No seu turno você pode'+(third?' · D&D 3.5':' · D&D 5e e 5.5e'))
 const list=ui.el(body,'dl',null,'lendasTurn')
 for(const [k,v] of third?TURN35:TURN5){ui.el(list,'dt',k);ui.el(list,'dd',v)}
 heading(body,'Glossário')
 const search=ui.input(body,'Procurar termo','');search.type='search'
 const out=ui.el(body,'dl',null,'lendasGloss')
 const fill=()=>{
 const q=search.value.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()
 out.replaceChildren()
 for(const [k,v] of GLOSSARY){
 if(q&&!(k+' '+v).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().includes(q))continue
 ui.el(out,'dt',k);ui.el(out,'dd',v)
 }
 if(!out.children.length)ui.desc(out,'Nenhum termo encontrado. Tente o Compêndio.')
 }
 search.oninput=fill;fill()
}

// ───────────── Efeito de crítico ─────────────
const seen=new Set();let primed=false
function natural(row){
 const t=row[5]?.terms?.[0]
 if(!t||t.sides!==20||!t.faces?.length||row[5].audience)return 0
 const used=t.faces.filter(f=>f.used)
 return used.length===1?used[0].n:0
}
function burst(n,who,style=localStorage.getItem('lendas-crit')||'fogo'){
 if(style==='nenhum')return
 const fx=document.createElement('div')
 fx.className='lendasBurst '+style+(n===20?' crit':' fumble')+(still()?' still':'')
 fx.setAttribute('role','status')
 const title=document.createElement('strong');title.textContent=n===20?'20 natural!':'1 natural…'
 const sub=document.createElement('small');sub.textContent=who
 fx.append(title,sub)
 if(!still())for(let i=0;i<26;i++){const s=document.createElement('i');s.style.setProperty('--a',Math.random()*360+'deg');s.style.setProperty('--d',40+Math.random()*60+'%');s.style.animationDelay=Math.random()*.2+'s';fx.append(s)}
 ;(board.parentElement||document.body).append(fx)
 setTimeout(()=>fx.remove(),2600)
}
function watchCrits(){
 for(const row of state.log||[]){
 const id=row[4]
 if(!id||seen.has(id))continue
 seen.add(id)
 if(!primed)continue
 const n=natural(row)
 if(n===20||n===1)burst(n,row[0]+(row[1]?' · '+row[1]:''))
 }
 primed=true
}

// ───────────── Painel da mesa (avisos, cartão X, TV) ─────────────
const banner=document.createElement('div');banner.id='lendasBanner'
function applyBanner(){
 const l=L()
 banner.replaceChildren()
 if(l.xcard){const x=ui.el(banner,'p','✕ Cartão X tocado · a cena será ajustada','lendasXOn');if(state.gm){const b=button(x,'Esconder',()=>send({action:'lendasXClear'}));b.className='push'}}
 if(l.warnings?.length&&!tvMode)ui.el(banner,'p','Avisos de conteúdo: '+l.warnings.join(' · '),'lendasChips')
 board.parentElement?.before(banner)
}
const tvInfo=document.createElement('div');tvInfo.id='tvInfo'
function applyTV(){
 if(!tvMode)return
 tvInfo.replaceChildren()
 ui.el(tvInfo,'h1',state.title)
 const w=L().weather
 if(w&&w.kind!=='clear')ui.el(tvInfo,'p',WEATHER[w.kind]+' · '+TIME[w.time],'tvWeather')
 const order=state.party.filter(t=>t.initiative!=null).sort((a,b)=>b.initiative-a.initiative)
 if(state.round&&order.length){
 ui.el(tvInfo,'h2','Rodada '+state.round)
 const ol=ui.el(tvInfo,'ol')
 for(const t of order){const li=ui.el(ol,'li',t.name+' · '+t.initiative);if(t.id===state.turn)li.className='now'}
 }
 const lastRoll=[...(state.log||[])].reverse().find(r=>r[5]?.terms)
 if(lastRoll){const r=ui.el(tvInfo,'div',null,'tvRoll');ui.el(r,'small',lastRoll[0]+' · '+(lastRoll[1]||'Rolagem'));ui.el(r,'strong',String(lastRoll[2]))}
 if(L().xcard)ui.el(tvInfo,'p','✕ Cartão X tocado','lendasXOn')
 document.body.append(tvInfo)
}

window.LendasFx={burst}
// ───────────── Botões e ligação com a mesa ─────────────
const gmOnly=[launch('Clima e luz',weatherPanel),launch('Escudo',shieldPanel)]
launch('Segurança',safetyPanel)
launch('Memórias',memoriesPanel)
launch('Guia do turno',guidePanel)
launch('Modo TV',()=>window.open('/?tv=1#'+room,'taverna-tv','noopener'))
const xQuick=launch('✕ Cartão X',async()=>{if(confirm('Tocar o cartão X de forma anônima? Ninguém saberá quem foi.'))await send({action:'lendasXCard'})})
xQuick.className='lendasX';xQuick.title='Anônimo. Pede ao mestre para ajustar ou pular a cena.'
for(const b of gmOnly)b.hidden=true

// Organiza a barra de ferramentas em grupos, para não mostrar 27 botões de uma vez.
const GROUPS={
 'Jogo':['Combate','Reações','Apoio','Encontros','Área de magia','Régua','Guia do turno','Assistente'],
 'Mapa':['Ambiente','Pintar mapa','Masmorra','Clima e luz','Modo TV'],
 'Mundo':['Mundo','Crônicas','Mercado','Memórias','Idiomas'],
 'Sessão':['Conselho','Pedir pausa','Disponibilidade','Voz','Segurança'],
 'Mestre':['Ferramentas do mestre','Escudo']
}
const groupOf=label=>Object.keys(GROUPS).find(g=>GROUPS[g].some(name=>label===name||label.startsWith(name+' ')))
const chips=document.createElement('div');chips.id='toolGroups';chips.setAttribute('role','tablist');chips.setAttribute('aria-label','Grupos de ferramentas')
studioBar.before(chips)
for(const b of studioBar.querySelectorAll(':scope>button')){const g=groupOf(b.textContent.trim());if(g)b.dataset.group=g}
let currentGroup=localStorage.getItem('lendas-grupo')||'Jogo'
function showGroup(g){
 currentGroup=g;localStorage.setItem('lendas-grupo',g)
 for(const c of chips.children){c.setAttribute('aria-selected',String(c.dataset.group===g));c.classList.toggle('active',c.dataset.group===g)}
 for(const b of studioBar.querySelectorAll(':scope>button[data-group]'))b.classList.toggle('offGroup',g!=='Todas'&&b.dataset.group!==g)
}
for(const g of [...Object.keys(GROUPS),'Todas']){
 const c=button(chips,g,()=>showGroup(g));c.dataset.group=g;c.setAttribute('role','tab')
}
const mestreChip=chips.querySelector('[data-group="Mestre"]')
showGroup(GROUPS[currentGroup]||currentGroup==='Todas'?currentGroup:'Jogo')

const baseRender=render
render=function(){
 baseRender()
 for(const b of gmOnly)b.hidden=!state.gm
 mestreChip.hidden=!state.gm
 if(!state.gm&&currentGroup==='Mestre')showGroup('Jogo')
 try{applyWeather();applyBanner();watchCrits();applyTV()}catch(e){console.error(e)}
}
})()
