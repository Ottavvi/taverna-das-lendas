'use strict'
const studioBar=ui.row(main.querySelector('section'))
studioBar.id='studioBar';$('tools').after(studioBar)
const launch=(label,fn)=>button(studioBar,label,fn)
function box(title){
 const {d,body}=ui.dialog(title)
 const send=async(data,stay=false)=>{
 const ok=await sync({id:'',...data})
 if(ok&&!stay)d.close()
 return ok
 }
 return {d,body,send}
}
const heading=(p,t)=>ui.el(p,'h3',t)
function orderNames(){
 return state.party.map(t=>[t.id,t.name+' · '+t.hp+' PV'])
}
function detailsBox(p,t,open=false){
 const el=ui.el(p,'details');el.open=open;ui.el(el,'summary',t);return el
}
function showFight(){
 const turnKey=state.turnKey
 const {body,send}=box('Combate')
 const me=state.party.filter(t=>t.edit)
 if(!me.length){ui.desc(body,'Crie um personagem ou use um da sua área.');return}
 const is5=['5e','2024'].includes(state.edition)
 const line=ui.row(body)
 if(state.gm){
 ui.action(line,state.round?'Rolar novamente':'Rolar iniciativa',()=>send({action:'begin'}))
 if(state.round){
 button(line,'Próximo turno',()=>send({action:'next',turnKey}))
 button(line,'Encerrar combate',()=>{if(confirm('Encerrar as rodadas e limpar condições temporárias?'))send({action:'finish'})})
 }
 }
 ui.desc(body,'Rodada '+state.round+' · '+[...state.party].sort((a,b)=>(b.initiative??b.init)-(a.initiative??a.init)).map(t=>(t.id===state.turn?'◆ ':'')+t.name+' ('+(t.initiative??t.init??'–')+')').join('   /   '))
 const top=ui.cols(body),who=ui.select(top,'Personagem',me.map(t=>[t.id,t.name]),selected||me[0].id)
 const target=ui.select(top,'Alvo',orderNames(),state.party.find(t=>t.id!==who.value)?.id||who.value)
 const mode=ui.select(top,'Rolagem',[['normal','Normal'],['adv','Vantagem'],['dis','Desvantagem']])
 const info=ui.desc(body,''),vitals=ui.row(body),amount=ui.input(vitals,'Pontos de vida',1,'number')
 const dispatch=(action,v={})=>{selected=who.value;return send({action,id:who.value,...v})}
 for(const sign of [-1,1])button(vitals,sign===1?'Curar':'Aplicar dano',()=>dispatch('health',{delta:sign*Math.abs(+amount.value)}))
 const checks=ui.cols(body),bonus=ui.input(checks,'Bônus do d20',0,'number'),dc=ui.input(checks,'CD de concentração',10,'number')
 const derivedActions=ui.row(body)
 let source=''
 bonus.oninput=()=>{source=''}
 let effectsUI=()=>{},refreshRange=()=>{},setAttackType=()=>{}
 const actions=ui.row(body)
 for(const [kind,label] of [['check','Testar d20'],['death','Contra a morte'],['focus','Concentração por dano']])if(is5||kind==='check')button(actions,label,()=>dispatch('check',{source,kind,mode:mode.value,bonus:bonus.value,dc:dc.value}))
 if(is5||state.edition==='3.5'){
 const third=state.edition==='3.5'
 const attack=detailsBox(body,third?'Ataque e confirmação · 3.5':'Ataque e dano · 5e / 5.5e',true)
 const threat=third?ui.input(attack,'Ameaça a partir de',20,'number'):null
 const critical=third?ui.input(attack,'Multiplicador crítico',2,'number'):null
 const reduction=third?ui.input(attack,'Redução de dano',0,'number'):null
 const g=ui.cols(attack)
 const count=ui.input(g,'Quantidade',1,'number'),sides=ui.select(g,'Dado',[4,6,8,10,12,20],6),extraDamage=ui.input(g,'Bônus de dano',0,'number'),factor=ui.select(g,'Defesa do alvo',[[1,'Normal'],[.5,'Resistência'],[2,'Vulnerabilidade'],[0,'Imunidade']])
 const damageType=third?null:ui.select(g,'Tipo de dano',[['','Manual'],'Fogo','Frio','Ácido','Elétrico','Veneno','Trovejante','Radiante','Psíquico','Átrofico','Contundente','Perfurante','Cortante','Força'])
 if(!third)ui.desc(attack,'Ao informar o tipo, a resistência registrada do alvo entra no cálculo do mestre. Use Manual para danos mistos.')
 const elemental=third?null:ui.input(attack,'Magia elegível para Adepto Elemental','','checkbox')
 const conditional=detailsBox(attack,'Efeitos da ficha',true)
 let toggles=[],penalty,twoHanded
 effectsUI=(f,r)=>{
 conditional.replaceChildren();toggles=[];penalty=twoHanded=null
 const available=r?Situational.effects(f,r):[]
 conditional.hidden=!available.length
 if(available.length)ui.desc(conditional,'Marque os efeitos aplicáveis a este ataque. A manobra gasta um dado ao acertar. Destruir o bem gasta um uso na tentativa.')
 for(const e of available){
 const input=ui.input(conditional,[e.name,e.hit?'ataque '+signed(e.hit):'',e.damage?'dano '+signed(e.damage):'',e.dice].filter(Boolean).join(' · '),'','checkbox')
 toggles.push([input,e.name])
 if(e.power){penalty=ui.input(conditional,'Penalidade de 1 a '+e.power,1,'number');twoHanded=ui.input(conditional,'Bônus dobrado elegível','','checkbox')}
 }
 }
 const melee=ui.input(attack,'Corpo a corpo a até 1,5 m','','checkbox')
 const useMap=ui.input(attack,'Conferir alcance e linha de visão no mapa','','checkbox')
 useMap.checked=true
 const range=ui.input(attack,'Alcance em casas de 1,5 m',6,'number')
 range.min=1;range.max=200
 const previewRange=ui.desc(attack,'')
 refreshRange=()=>{
 const from=state.party.find(x=>x.id===who.value),to=state.party.find(x=>x.id===target.value)
 range.disabled=melee.checked||!useMap.checked
 if(!from||!to||!useMap.checked){previewRange.textContent='Distância sob controle manual.';return}
 const dist=Cartography.dist(from,to,state.ext)
 previewRange.textContent=dist*1.5+' m · '+(Cartography.obstructed(from,to,state.ext,false)?'Linha bloqueada':dist>(melee.checked?1:+range.value)?'Fora de alcance':'Dentro do alcance')
 }
 for(const el of [useMap,melee,range,target])el.addEventListener('input',refreshRange)
 const spellSlot=ui.select(attack,'Espaço de magia',[['','Sem gasto']])
 const oldEffects=effectsUI
 effectsUI=(f,r)=>{
 oldEffects(f,r)
 spellSlot.replaceChildren(new Option('Sem gasto',''))
 if(!r)return
 const spent=Options.json(f.poolSpent)
 for(const pool of Progression.summary(f,r).resources.filter(x=>x.spell)){
 const left=Math.max(0,pool.max-Number(spent[pool.key]||0))
 const option=new Option(pool.name+' · '+left+' de '+pool.max,pool.key)
 option.disabled=!left;spellSlot.add(option)
 }
 }
 ui.desc(attack,'O espaço selecionado é gasto na tentativa, inclusive em caso de erro. Confira a magia e o círculo antes de rolar.')
 setAttackType=close=>{melee.checked=close;refreshRange()}
 const opportunity=ui.input(attack,'Ataque de oportunidade · consumir recurso do turno','','checkbox')
 opportunity.parentElement.hidden=!state.round
 const classCrit=third?null:ui.input(attack,'Ataque elegível para crítico do Campeão','','checkbox')
 const apply=ui.input(attack,'Aplicar dano no alvo ','','checkbox');apply.parentElement.hidden=!state.gm
 ui.desc(attack,third?'A ameaça exige confirmação com um novo d20. A redução se aplica após o multiplicador.':'Use o bônus do d20 acima. O 20 natural dobra os dados. O mestre decide se aplica o resultado.')
 ui.action(attack,'Resolver ataque',()=>dispatch('attack',{rangeCells:useMap.checked?range.value:undefined,spellSlot:spellSlot.value,source,elemental:elemental?.checked,turnKey,melee:melee.checked,opportunity:opportunity.checked,damageType:damageType?.value,effects:toggles.filter(([x])=>x.checked).map(([,k])=>k),penalty:penalty?.value,twoHanded:twoHanded?.checked,classCrit:classCrit?.checked,target:target.value,mode:mode.value,count:count.value,sides:sides.value,extra:extraDamage.value,factor:factor.value,bonus:bonus.value,apply:apply.checked,critical:critical?.value,threat:threat?.value,reduction:reduction?.value}))
 }
 function update(){
 const c=me.find(t=>t.id===who.value)
 derivedActions.replaceChildren();effectsUI();refreshRange()
 if(c.fields?.auto==='on'&&c.fields.edition===state.edition){
 try{
 const f=c.fields,r=Rules.calc(f,c.role);effectsUI(f,r)
 for(const [name,values] of [['Corpo a corpo',r.melee],['Distância',r.range]]){
 for(const value of values.split('/'))button(derivedActions,name+' '+value,()=>{bonus.value=Number(value)
 const close=name==='Corpo a corpo';setAttackType(close);const attr=Rules.mod(r.stats[close?0:1]),base=is5?r.prof:r.bab
 const rest=Number(value)-attr-base
 source=name+' · '+(close?'FOR ':'DES ')+signed(attr)+(is5?' · Proficiência ':' · BBA ')+signed(base)+(rest?' · Outros ajustes '+signed(rest):'')
 })
 }
 if(state.edition==='3.5'){
 for(const caster of r.casters){
 const dc=10+Rules.mod(r.stats[caster.attr])
 ui.desc(derivedActions,caster.job+' · '+caster.daily.map((n,i)=>n?i+'º CD '+(dc+i):'').filter(Boolean).join(' · '))
 }
 }
 if(is5){
 for(const caster of r.casters){
 const m=Rules.mod(r.stats[caster.attr])+r.prof
 button(derivedActions,caster.job+' · magia '+signed(m),()=>{setAttackType(false);bonus.value=m;source=caster.job+' · '+attrs[caster.attr]+' '+signed(m-r.prof)+' · Proficiência '+signed(r.prof)})
 }
 const focus=Rules.saveBonus(c,state.edition,2)
 ui.desc(derivedActions,'Concentração automática '+signed(focus)+(r.activeFeats.includes('Conjurador de Guerra')?' · vantagem por dano':'')+'. Os atalhos preenchem o bônus de ataque. Confira o dano separadamente.')
 }
 }catch(e){ui.desc(derivedActions,e.message)}
 }
 info.textContent=c.hp+' / '+(c.fields.bio4||'—')+' PV · Temporários '+(c.fields.bio5||0)+' · CA '+c.ac+' · '+(c.conditions||[]).map(k=>k.label+' ('+k.rounds+')').join(', ')
 }
 who.onchange=()=>{source='';bonus.value=0;update()};update()
 if(state.gm){
 const xp=detailsBox(body,'Distribuir experiência')
 const recipient=ui.select(xp,'Participantes',[['','Todos, exceto criaturas'],...orderNames()])
 const amountXP=ui.input(xp,'XP por participante',100,'number')
 button(xp,'Conceder XP',()=>send({action:'xp',target:recipient.value,amount:amountXP.value}))
 const panel=detailsBox(body,'Condições do alvo')
 const label=ui.input(panel,'Condição','Envenenado'),rounds=ui.input(panel,'Rodadas',2,'number')
 const phase=ui.select(panel,'Descontar duração',[['round','Virada da rodada'],['start','Início do turno do alvo'],['end','Fim do turno do alvo']])
 const effect=ui.select(panel,'Efeito em combate',[['','Apenas registro'],['prone','Caído'],['stunned','Atordoado'],['unconscious','Inconsciente'],['paralyzed','Paralisado'],['incapacitated','Incapacitado'],...(state.edition==='3.5'?[['shaken','Abalado'],['sickened','Enjoado']]:[['poisoned','Envenenado'],['blinded','Cego'],['restrained','Contido']])])
 const save=ui.select(panel,'Salvaguarda para encerrar',[['','Sem teste'],...(state.edition==='3.5'?['Fortitude','Reflexos','Vontade']:['FOR','DES','CON','INT','SAB','CAR']).map((v,i)=>[String(i),v])])
 const saveDC=ui.input(panel,'CD da condição',12,'number');saveDC.min=1;saveDC.max=99
 ui.desc(panel,'A cada contagem, o servidor testa a salvaguarda se ainda houver duração. O último passo encerra o efeito automaticamente. O resultado aparece para o dono da ficha e o mestre.')
 button(panel,'Adicionar',()=>send({action:'status',turnKey,save:save.value,dc:saveDC.value,target:target.value,label:effect.value?effect.selectedOptions[0].text:label.value,rounds:rounds.value,phase:phase.value,effect:effect.value}))
 button(panel,'Limpar condições',()=>send({action:'status',target:target.value,clear:true}))
 }
}
launch('Combate',showFight)
const kinds=['Missão','Reino','Cidade','Local','Personagem','Facção','Religião','Evento histórico','Geografia','Economia','Item','Magia','Propriedade','Fortaleza','Regra da casa','Resumo de sessão']
function chronicle(){
 const {body,send}=box('Mundo e campanha')
 const e=state.ext
 heading(body,'Próxima sessão')
 ui.desc(body,[e.session?new Date(e.session).toLocaleString('pt-BR'):'Sem data marcada',e.day,e.weather].filter(Boolean).join(' · '))
 ui.desc(body,e.mission||'Ainda não há uma missão em destaque.')
 if(state.gm){
 const setup=detailsBox(body,'Escudo do mestre')
 const g=ui.cols(setup)
 const day=ui.input(g,'Data no mundo',e.day||'Dia 1'),weather=ui.select(g,'Clima',['Céu aberto','Chuva','Neve','Névoa','Tempestade'],e.weather||'Céu aberto')
 const session=ui.input(g,'Próxima sessão · horário local',e.session?.slice(0,16)||'','datetime-local')
 const capacity=ui.input(g,'Limite de participantes em mesa pública · 0 sem limite',e.capacity||0,'number')
 capacity.min=0;capacity.max=60
 const mission=ui.input(setup,'Missão visível à mesa',e.mission,'area')
 const secret=ui.input(setup,'Notas privadas do mestre',e.secret,'area')
 ui.action(setup,'Salvar campanha',()=>send({action:'campaign',capacity:capacity.value,day:day.value,weather:weather.value,session:session.value,mission:mission.value,secret:secret.value}))
 }
 heading(body,'Enciclopédia')
 const row=ui.row(body),q=ui.input(row,'Pesquisar'),kind=ui.select(row,'Categoria',['Todas',...kinds])
 const out=ui.el(body,'div')
 function editor(page={}){
 const {body:p,d}=ui.dialog('Registro do mundo')
 const k=ui.select(p,'Categoria',kinds,page.kind||kinds[0]),t=ui.input(p,'Título',page.title),desc=ui.input(p,'Descrição e relações',page.text,'area'),privatePage=ui.input(p,'Somente o mestre ','','checkbox')
 privatePage.checked=!!page.secret
 ui.action(p,'Guardar registro',async()=>{if(await send({action:'page',entry:page.id,title:t.value,kind:k.value,text:desc.value,secret:privatePage.checked},true)){d.close();list()}})
 }
 if(state.gm)button(row,'+ Registro',()=>editor())
 function list(){
 out.replaceChildren()
 for(const page of [...state.ext.pages].reverse()){
 if(kind.selectedIndex&&kind.value!==page.kind||!normalizeText(page.title+' '+page.text).includes(normalizeText(q.value)))continue
 const item=detailsBox(out,(page.secret?'Privado · ':'')+page.kind+' · '+page.title)
 ui.el(item,'p',page.text)
 if(state.gm)button(item,'Editar',()=>editor(page))
 }
 if(!out.children.length)ui.desc(out,'Nenhum registro encontrado.')
 }
 q.oninput=kind.onchange=list;list()
}
launch('Mundo',chronicle)
function market(){
 const {body,send}=box('Mercado e tesouro')
 const e=state.ext
 const controlled=state.party.filter(c=>c.edit)
 ui.desc(body,'Tesouro coletivo · '+(e.chest||0)+' PO')
 if(state.gm){
 const panel=detailsBox(body,'Administrar loja e saldos',!e.stock?.length)
 const row=ui.cols(panel),dest=ui.select(row,'Saldo de',[['','Tesouro coletivo'],...orderNames()]),delta=ui.input(row,'Ajuste de PO',10,'number')
 button(panel,'Registrar ajuste',()=>send({action:'gold',target:dest.value,delta:delta.value}))
 const params=ui.cols(panel),label=ui.input(params,'Produto'),price=ui.input(params,'Preço em PO',5,'number'),qty=ui.input(params,'Estoque',1,'number'),weight=ui.input(params,'Peso em gramas',100,'number')
 ui.action(panel,'Adicionar à loja',()=>send({action:'stock',label:label.value,price:price.value,qty:qty.value,weight:weight.value}))
 }
 if(!controlled.length)return
 const who=ui.select(body,'Comprador',controlled.map(t=>[t.id,t.name]),selected||controlled[0].id)
 const info=ui.el(body,'div')
 function draw(){
 info.replaceChildren()
 const t=controlled.find(t=>t.id===who.value),items=e.stock||[],weight=items.reduce((s,i)=>s+(t.bag?.[i.id]||0)*i.weight,0)
 heading(info,(e.funds[t.id]||0)+' PO · '+(weight/1000).toLocaleString('pt-BR')+' kg em compras')
 ui.desc(info,'A mochila e o saldo são exclusivos desta campanha. A loja recompra por metade do preço, arredondando para baixo.')
 const bank=detailsBox(info,'Banco · '+(t.bank||0)+' PO depositadas')
 const qty=ui.input(bank,'Quantidade em PO',1,'number')
 for(const withdraw of [false,true])ui.action(bank,withdraw?'Sacar':'Depositar',()=>send({action:'bank',id:t.id,amount:qty.value,withdraw}))
 const journal=detailsBox(info,'Descobertas e propriedades')
 ui.desc(journal,'Visível para o dono da ficha e os mestres. Registros usam a região ativa em Crônicas.')
 for(const [key,title] of [['discoveries','Descoberta'],['estates','Propriedade']])for(const item of t[key]||[])ui.desc(journal,[title,item.label,item.region,'Dia '+item.day].filter(Boolean).join(' · '))
 const label=ui.input(journal,'Local, descoberta ou propriedade')
 ui.action(journal,'Registrar descoberta',()=>send({action:'discovery',id:t.id,label:label.value}))
 if(state.gm)ui.action(journal,'Registrar propriedade',()=>send({action:'estate',id:t.id,label:label.value}))
 if(state.gm&&controlled.length>1){
 const heir=ui.select(journal,'Herdeiro',orderNames().filter(([id])=>id!==t.id))
 ui.action(journal,'Transferir herança',()=>{
 if(confirm('Transferir todos os saldos, propriedades e itens da loja de '+t.name+' para '+heir.selectedOptions[0].text+'?'))return send({action:'legacy',id:t.id,target:heir.value})
 })
 }
 ui.desc(info,'Em regiões com mercado, as duas últimas unidades têm acréscimo de 20%, já incluído no preço.')
 storeExtras(info,send,t,e)
 for(const item of items){
 const row=ui.row(info),owned=t.bag?.[item.id]||0
 ui.el(row,'span',item.label+' · '+item.price+' PO · '+item.qty+' disponíveis · '+owned+' na mochila')
 const buy=button(row,'Comprar',()=>send({action:'buy',id:t.id,entry:item.id,quote:item.price}));buy.disabled=!item.qty
 if(owned)button(row,'Vender · '+Math.floor(item.price/2)+' PO',()=>send({action:'sell',id:t.id,entry:item.id,quote:item.price}))
 }
 if(state.party.length>1){
 const row=ui.row(info),target=ui.select(row,'Transferir PO para',orderNames().filter(([id])=>id!==t.id)),amount=ui.input(row,'Quantidade',1,'number')
 button(row,'Transferir',()=>{if(confirm('Transferir '+amount.value+' PO para '+target.selectedOptions[0].text+'?'))send({action:'give',id:t.id,target:target.value,amount:amount.value})})
 }
 }
 who.onchange=draw;draw()
}
launch('Mercado',market)
const promptSet={
 npc:()=>pick(['Iria','Doran','Neris','Karo','Yara','Bren'])+', '+pick(['cartógrafa','artesão','guarda','intérprete','mensageiro'])+', '+pick(['tem uma dívida antiga com a guilda.','reconheceu um rosto que viu em sonho.','precisa tirar a família da cidade antes do amanhecer.']),
 quest:()=>pick(['Sob a ponte','Nas ruínas','Na costa ao norte','No templo abandonado'])+', '+pick(['um sino toca sem ninguém por perto','a água começa a correr para cima','alguém deixou um mapa do futuro'])+'. '+pick(['Quem apagou os nomes do mapa?','Por que a guarda impede a passagem?','O que muda quando o sol se põe?']),
 loot:()=>Array.from({length:4},()=>rand(6)).reduce((n,v)=>n+v)+' PO e '+pick(['um selo de prata','um relicário com uma chave minúscula','um mapa de couro','uma pedra que pulsa sob a lua']),
 solo:()=>pick(['Sim, mas há um custo.','Não, e a situação piora.','Sim, e surge um aliado.','Não, mas aparece outra saída.','Sim.','Não.'])+' '+pick(['Alguém ouve a conversa.','A luz começa a sumir.','Uma passagem se abre.','O tempo está acabando.'])
}
function assistantPanel(){
 const {body,send}=box('Assistente local')
 ui.desc(body,'Use os sorteios rápidos ou peça uma ideia ao narrador. O texto só entra no diário se você enviá-lo.')
 const row=ui.row(body),output=ui.input(body,'Rascunho editável','','area');output.rows=8;attachNarrator(body,output)
 for(const [k,label] of Object.entries({npc:'NPC',quest:'Aventura',loot:'Tesouro',solo:'Oráculo solo'}))button(row,label,()=>output.value=promptSet[k]())
 button(row,'Resumo da sessão',()=>{
 const lines=state.log.filter(x=>x[2]==null&&x[1].length>12).map(([u,t])=>u+' — '+t)
 const words=t=>normalizeText(t).match(/[a-z]{5,}/g)||[]
 const counts=new Map()
 for(const line of lines)for(const w of new Set(words(line)))counts.set(w,(counts.get(w)||0)+1)
 const ranked=lines.map((line,i)=>({line,i,score:words(line).reduce((n,w)=>n+counts.get(w),0)/Math.sqrt(line.length)}))
 output.value=ranked.sort((a,b)=>b.score-a.score).slice(0,7).sort((a,b)=>a.i-b.i).map(t=>t.line).join('\n')
 })
 const encounter=detailsBox(body,'Montar encontro · SRD 2014')
 const g=ui.cols(encounter),nd=ui.input(g,'ND máximo',1,'number'),count=ui.input(g,'Criaturas',3,'number')
 ui.action(encounter,'Sortear grupo',async()=>{
 const options=(await collection('Monsters')).filter(m=>m.challenge_rating<=+nd.value&&m.challenge_rating>=+nd.value/4)
 if(!options.length)throw Error('Ajuste o ND.')
 const team=Array.from({length:Math.min(20,+count.value)},()=>pick(options))
 output.value=team.map(t=>displayName(t)+' · ND '+t.challenge_rating).join('\n')+'\nXP base '+team.reduce((n,t)=>n+t.xp,0)
 })
 if(state.gm){
 const title=ui.input(body,'Título do registro','Diário de aventura')
 ui.action(body,'Guardar como nota privada',()=>send({action:'page',kind:'Resumo de sessão',title:title.value,text:output.value,secret:true}))
 }
 button(body,'Levar ao chat para revisar',()=>{msg.value=output.value.slice(0,800);body.closest('dialog').close();msg.focus()})
}
launch('Assistente',assistantPanel)
let mapMode='',firstPoint,markRadius=1,markLabel='',loadedImage='',imageUrl='',mapRead=0
const modeBar=ui.el(studioBar,'span','','modeHint')
function setMode(mode,msg=''){
 mapMode=mode;firstPoint=null;window.clearAreaPreview?.();window.refreshPaint?.();modeBar.textContent=msg
 if(painting&&mode)brush.click()
 board.querySelectorAll('.token').forEach(t=>t.style.pointerEvents=mode||painting?'none':'auto')
 board.querySelectorAll('.measure').forEach(t=>t.remove())
}
function coords(ev){
 const b=board.getBoundingClientRect()
 return Cartography.locate((ev.clientX-b.left)/b.width,(ev.clientY-b.top)/b.height,state.ext)
}
function onGrid(p,r,text,cls){
 const el=ui.el(board,'span',text,cls)
 Object.assign(el.style,{left:(p.x+.5)*100/18+'%',top:(p.y+.5)*100/12+'%',width:(r*2+1)*100/18+'%'})
 positionGrid(el,p.x,p.y,state.ext);return el
}
board.addEventListener('click',ev=>{
 if(!mapMode)return
 ev.stopImmediatePropagation()
 const p=coords(ev)
 if(mapMode==='area'){showAreaPreview(p);return}
 if(mapMode==='tiles'){paintCell(p);return}
 if(mapMode==='measure'){
 if(!firstPoint){firstPoint=p;onGrid(p,0,'A','measure');modeBar.textContent='Escolha o destino';return}
 const cells=Cartography.dist(p,firstPoint,state.ext)
 onGrid(p,0,'B','measure')
 modeBar.textContent=cells+' casas · '+(cells*1.5).toLocaleString('pt-BR')+' m · clique em Régua para sair'
 firstPoint=null
 }else if(['door','wall','secret','reveal'].includes(mapMode)){sync({action:'block',cell:p.x+18*p.y,type:mapMode})}else{
 sync({action:'mark',...p,radius:markRadius,label:markLabel})
 setMode('')
 }
},true)
launch('Régua',()=>setMode(mapMode==='measure'?'':'measure',mapMode==='measure'?'':'Selecione dois pontos · 1,5 m por casa'))
function dragging(t,c){
 if(!c.edit)return
 t.draggable=true
 t.ondragstart=e=>{if(mapMode||painting)return e.preventDefault();e.dataTransfer.setData('text/plain',c.id)}
}
board.ondragover=e=>e.preventDefault()
board.ondrop=e=>{
 e.preventDefault()
 const id=e.dataTransfer.getData('text/plain')
 if(mapMode||painting||!state.party.some(c=>c.id===id&&c.edit))return
 selected=id;sync({action:'move',id,...coords(e)})
}
function mapTools(){
 const {body,d,send}=box('Mapa e ambiente')
 const e=state.ext
 if(state.gm){
 addAtlasTools(body,d,send)
 const panel=detailsBox(body,'Cenário e áreas de efeito',true)
 const file=ui.input(panel,'Enviar cenário para esta mesa · até 8 MB','','file')
 file.accept='image/jpeg,image/webp,image/png,image/gif'
 ui.desc(panel,'A imagem substitui o fundo e remove a névoa e as marcas. Proporção recomendada de 3 por 2. GIFs animados são aceitos.')
 ui.action(panel,'Aplicar imagem',async()=>{
 const f=file.files[0];if(!f||f.size>8*1024*1024)throw Error('Selecione uma imagem de até 8 MB.')
 const image=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(f)})
 const img=new Image();img.src=image;await img.decode()
 await send({action:'mapImage',image})
 })
 const row=ui.row(panel),radius=ui.input(row,'Raio em casas',1,'number'),label=ui.input(row,'Legenda','Área')
 button(row,'Marcar no mapa',()=>{markRadius=+radius.value;markLabel=label.value;d.close();setMode('mark','Clique no centro da área')})
 button(row,'Limpar marcas',()=>send({action:'mark',clear:true}))
 const line=ui.cols(panel),light=ui.select(line,'Iluminação',['Dia','Penumbra','Noite'],e.display||'Dia'),sound=ui.select(line,'Som da cena',['Silêncio','Floresta','Chuva','Caverna'],e.sound||'Silêncio')
 ui.action(panel,'Atualizar ambiente',()=>send({action:'campaign',display:light.value,sound:sound.value}))
 }
 heading(body,'Preferências deste aparelho')
 const g=ui.cols(body),theme=ui.select(g,'Tema',['Medieval','Sombrio','Arcano','Clássico'],document.body.dataset.theme||'Medieval')
 theme.onchange=()=>{document.body.dataset.theme=theme.value;localStorage.setItem('darkus-look',theme.value)}
 const color=ui.input(g,'Cor dos dados',localStorage.getItem('darkus-dice')||'#347aa3','color')
 color.onchange=()=>{localStorage.setItem('darkus-dice',color.value);animateDie(20,20)}
 const vol=ui.input(g,'Volume do ambiente',Math.round(audioLevel*100),'range')
 vol.oninput=()=>{audioLevel=vol.value/100;playRoomSound()}
 ui.desc(body,'Som da cena · '+(e.sound||'Silêncio')+'. O áudio começa desligado. Para tocar uma trilha só neste aparelho, escolha um arquivo abaixo.')
 const localTrack=ui.input(body,'Trilha local','','file');localTrack.accept='audio/*'
 localTrack.onchange=()=>{if(localTrack.files[0]){stopTrack();track.src=URL.createObjectURL(localTrack.files[0]);track.loop=true;track.volume=.25;track.play()}}
 button(body,'Parar trilha',stopTrack)
 button(body,'Alternar modo cinematográfico',()=>{d.close();document.body.classList.toggle('cinema')})
}
launch('Ambiente',mapTools)
const track=new Audio()
function stopTrack(){track.pause();if(track.src.startsWith('blob:'))URL.revokeObjectURL(track.src);track.removeAttribute('src')}
let audioLevel=0,audioCtx,noise,lastSound=''
function playRoomSound(){
 const name=state?.ext?.sound||'Silêncio';lastSound=name
 if(noise){noise.stop();noise=null}
 if(!audioLevel||name==='Silêncio')return
 audioCtx??=new AudioContext()
 const ctx=audioCtx,b=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate),a=b.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(.7+.25*Math.sin(i*2*Math.PI/a.length))
 noise=ctx.createBufferSource();noise.buffer=b;noise.loop=true
 const filter=ctx.createBiquadFilter(),gain=ctx.createGain()
 filter.frequency.value=name==='Caverna'?210:name==='Chuva'?3900:850
 gain.gain.value=audioLevel*.23;noise.connect(filter).connect(gain).connect(ctx.destination);noise.start()
}
document.body.dataset.theme=localStorage.getItem('darkus-look')||'Medieval'
function renderExtras(s){
 const e=s.ext
 paintAtlas(s)
 board.dataset.light=e.display||'Dia';board.dataset.sky=e.weather||''
 if(lastSound!==e.sound&&audioLevel)playRoomSound()
 for(const m of e.marks)onGrid(m,m.r,m.label,'markArea')
 if(s.round&&s.turn)turn.textContent='R'+s.round+' · '+turn.textContent
 if(e.image){
 if(e.image===loadedImage&&imageUrl)board.style.backgroundImage='url('+imageUrl+')'
 else{
 const serial=++mapRead
 fetch(url,{headers:{'X-Map':e.image,'X-Invite':token||''}}).then(r=>{if(!r.ok)throw Error();return r.blob()}).then(blob=>{
 if(serial!==mapRead||state?.ext?.image!==e.image)return
 if(imageUrl)URL.revokeObjectURL(imageUrl)
 imageUrl=URL.createObjectURL(blob);loadedImage=e.image;board.style.backgroundImage='url('+imageUrl+')'
 }).catch(()=>{modeBar.textContent='Não foi possível carregar o cenário.'})
 }
 }
}
function portraitOn(el,v){
 if(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v)){
 el.style.backgroundImage='url('+v+')';el.style.backgroundSize='cover';el.style.color='transparent'
 }
}
const hubButton=button(document.querySelector('header'),'Comunidade',friendsHub)
hubButton.hidden=true
async function friendsHub(){
 const {d,body}=ui.dialog('Comunidade local')
 async function draw(action){
 try{
 const data=await request('/community',action)
 body.replaceChildren()
 const me=data.profiles.find(p=>p.name===data.user)
 const settings=detailsBox(body,'Meu perfil · '+data.user,!me)
 const bio=ui.input(settings,'Apresentação',me?.bio||'','area')
 const visible=ui.input(settings,'Mostrar meu perfil neste servidor ','','checkbox')
 visible.checked=!!me?.public
 ui.desc(settings,'Amigos podem ver sua apresentação. Só amigos podem trocar mensagens. O administrador local tem acesso aos arquivos do servidor.')
 ui.action(settings,'Salvar perfil',()=>draw({action:'profile',bio:bio.value,public:visible.checked}))
 for(const r of data.requests){
 const incoming=r.to===data.user,to=incoming?r.from:r.to,line=ui.row(body)
 ui.el(line,'b',incoming?'Convite de '+to:'Convite enviado para '+to)
 if(incoming)button(line,'Aceitar',()=>draw({action:'accept',to}))
 button(line,incoming?'Recusar':'Cancelar',()=>draw({action:'remove',to}))
 }
 heading(body,'Pessoas no servidor')
 for(const p of data.profiles.filter(v=>v.name!==data.user)){
 const panel=detailsBox(body,p.name+(data.friends.includes(p.name)?' · Amigo':''))
 ui.desc(panel,p.bio)
 const to=p.name
 if(data.friends.includes(to)){
 for(const m of data.messages.filter(m=>m.from===to||m.to===to).slice(-25))ui.el(panel,'p',m.from+' · '+m.text)
 const text=ui.input(panel,'Mensagem')
 button(panel,'Enviar',()=>draw({action:'message',to,text:text.value}))
 button(panel,'Remover contato',()=>draw({action:'remove',to}))
 }else if(!data.requests.some(r=>[r.from,r.to].includes(to)))button(panel,'Adicionar amigo',()=>draw({action:'friend',to}))
 }
 if(!data.profiles.some(v=>v.name!==data.user))ui.desc(body,'Nenhum outro perfil visível por enquanto.')
 button(body,'Atualizar',()=>draw())
 }catch(e){d.close();report(e)}
 }
 await draw()
}
function globalSearch(){
 const {body,d}=ui.dialog('Busca no compêndio')
 const editionFilter=ui.select(body,'Filtrar por edição',[['','Todas as edições do índice'],['3.5','3.5'],['5e','5e · 2014'],['2024','5.5e · 2024']])
 const q=ui.input(body,'Nome, regra ou descrição'),out=ui.el(body,'div')
 const favoriteKey='darkus-stars-'+(state?.user||account.textContent.split(' · ')[0]||'visitante')
 const favs=new Set(JSON.parse(localStorage.getItem(favoriteKey)||'[]'))
 let serial=0
 async function search(){
 const n=++serial,term=normalizeText(q.value.trim())
 out.textContent='Buscando…'
 const rows=[]
 for(const k of Object.keys(shelves).filter(k=>!['Custom','Books'].includes(k))){
 const ed=k==='Revised'?'2024':k==='Legacy35'?'3.5':'5e'
 if(editionFilter.value&&editionFilter.value!==ed)continue
 const data=await collection(k)
 if(serial!==n)return
 for(const item of data){
 const ref=k+'|'+item.index,name=displayName(item)
 const score=!term?(favs.has(ref)?3:0):normalizeText(name).includes(term)?2:normalizeText(fmt(item.desc)).includes(term)?1:0
 if(score)rows.push({k,item,name,score,ref})
 }
 }
 out.replaceChildren()
 ui.desc(out,term?rows.length+' resultados · exibindo até 60':'Favoritos deste navegador. Pesquise e marque uma estrela para guardar.')
 for(const v of rows.sort((a,b)=>b.score-a.score).slice(0,60)){
 const line=ui.row(out)
 button(line,favs.has(v.ref)?'★':'☆',ev=>{
 if(favs.has(v.ref))favs.delete(v.ref);else favs.add(v.ref)
 localStorage.setItem(favoriteKey,JSON.stringify([...favs]));ev.currentTarget.textContent=favs.has(v.ref)?'★':'☆'
 })
 button(line,v.name+' · '+shelves[v.k],()=>{d.close();shelf.value=v.k;changeShelf(v.item.index)})
 }
 }
 editionFilter.onchange=search;q.oninput=search;search();q.focus()
}
button(shelf.parentElement,'Buscar em tudo',globalSearch)
async function attachNarrator(p,output){
 const panel=detailsBox(p,'Narrador de IA local · Qwen3',true)
 const modes=['Narrar aventura solo','Criar cena','Preparar aventura','Revisar inconsistências','Avaliar encontro','Resumir sessão','Explicar regra','Criar personagem','Traduzir para português']
 const npcs=state.party.filter(t=>t.npc)
 if(state.gm&&npcs.length)modes.push('Interpretar NPC')
 const mode=ui.select(panel,'Tarefa',modes)
 const actor=ui.select(panel,'NPC da mesa',npcs.map(t=>[t.id,t.name]))
 const input=ui.input(panel,'Pedido ou trecho de referência','','area')
 input.maxLength=1300
 const history=ui.input(panel,'Incluir mensagens públicas recentes','','checkbox')
 const scope=()=>mode.value==='Interpretar NPC'?'npc':mode.selectedIndex===0?'solo':mode.value.startsWith('Traduzir')?'none':'campaign'
 const target=()=>({scope:scope(),actor:actor.value})
 const memory=detailsBox(panel,'Memória persistente',false)
 const note=ui.desc(memory,'')
 const list=ui.el(memory,'div')
 const fact=ui.input(memory,'Fato revisado para guardar','','area')
 fact.maxLength=280
 const share=ui.input(memory,'Compartilhar este fato com os jogadores','','checkbox')
 const store=ui.action(memory,'Guardar fato revisado',async()=>{
 if(!fact.value.trim())throw Error('Escreva um fato primeiro.')
 if(scope()==='campaign'&&share.checked&&!confirm('Tornar este fato visível para o grupo?'))return
 if(await sync({action:'remember',id:'',...target(),text:fact.value,shared:share.checked})){fact.value='';await refresh()}
 })
 let seq=0
 async function refresh(){
 const n=++seq,k=scope(),canWrite=k==='solo'||state.gm
 actor.parentElement.hidden=k!=='npc'
 history.parentElement.hidden=k==='npc'||k==='none';history.checked=false
 memory.hidden=k==='none'
 fact.value='';share.checked=false
 share.parentElement.hidden=k!=='campaign'||!state.gm
 fact.parentElement.hidden=store.hidden=!canWrite
 list.replaceChildren()
 if(k==='none')return
 note.textContent=k==='solo'?'Só sua conta nesta campanha.':k==='npc'?'Somente fatos deste NPC, acessíveis aos mestres.':'Fatos da campanha e até dois registros relacionados que você pode ler.'
 ui.desc(list,'A IA recebe os cinco fatos mais recentes. Só guarde informações que você revisou.')
 try{
 const data=await request(url,{action:'recall',...target()})
 if(n!==seq)return
 for(const m of data.items.reverse()){
 const row=ui.row(list)
 ui.desc(row,(m.secret?'Restrito · ':'Grupo · ')+m.text)
 if(canWrite)button(row,'Remover',async()=>{
 if(n===seq&&confirm('Remover este fato da memória?')&&await sync({action:'remember',id:'',...target(),remove:m.id}))refresh()
 })
 }
 }catch(e){if(n===seq)ui.desc(list,e.message)}
 }
 let previousSolo=''
 mode.onchange=actor.onchange=()=>{previousSolo='';refresh()}
 refresh()
 const refs=detailsBox(panel,'Consultar fonte autorizada')
 const source=ui.select(refs,'Fonte',['Sem fonte','PDF pessoal','Revised','Monsters','Spells','Rule-Sections','Conditions'])
 const file=ui.input(refs,'PDF com texto selecionável','','file')
 file.accept='.pdf'
 const page=ui.input(refs,'Página física do PDF',1,'number')
 const editionRef=ui.input(refs,'Edição do livro',state.edition)
 const query=ui.input(refs,'Nome ou termo do compêndio')
 const preview=ui.el(refs,'p','')
 let reference=''
 function clear(){
 reference='';preview.textContent=''
 for(const field of [file,page,editionRef])field.parentElement.hidden=source.selectedIndex!==1
 query.parentElement.hidden=source.selectedIndex<2
 }
 source.onchange=file.onchange=page.oninput=query.oninput=editionRef.oninput=clear;clear()
 ui.desc(refs,'Apenas o trecho exibido será enviado ao computador do mestre com o pedido. A página corresponde ao arquivo.')
 ui.action(refs,'Conferir trecho',async()=>{
 clear()
 if(!source.selectedIndex)return
 let label,excerpt
 if(source.selectedIndex===1){
 const f=file.files[0]
 if(!f)throw Error('Escolha um PDF.')
 const pdf=await openPdf(f)
 try{
 const i=Number(page.value)
 if(!Number.isInteger(i)||i<1||i>pdf.numPages)throw Error('Escolha uma página entre 1 e '+pdf.numPages)
 excerpt=(await pageText(await pdf.getPage(i))).trim()
 label=f.name+' · '+editionRef.value+' · p. '+i
 }finally{await pdf.destroy()}
 }else{
 const key=source.value,needle=query.value.trim().toLowerCase()
 const data=await collection(key)
 const entry=needle&&data.find(t=>displayName(t).toLowerCase().includes(needle))
 if(!entry)throw Error('Informe um nome encontrado no compêndio.')
 label=(key==='Revised'?'SRD 5.2.1 · 2024':'SRD 5.1 · 2014')+' · '+displayName(entry)+(entry.page?' · p. '+entry.page:' · sem paginação')
 excerpt=JSON.stringify(entry.desc||entry)
 }
 if(!excerpt)throw Error('Não foi encontrado texto nesta página.')
 reference=(label+' — '+excerpt).slice(0,850);preview.textContent=reference
 })
 const notice=ui.el(panel,'small')
 ui.action(panel,'Gerar resposta',async()=>{
 const lines=history.checked?state.log.filter(r=>!r[5]?.audience).slice(-12).map(r=>r[0]+' — '+r[1]).join('\n').slice(-600):''
 if(!input.value.trim()&&!lines&&!reference)throw Error('Faça um pedido ou selecione uma referência.')
 const args=target(),stamp=seq,ref=reference
 const prior=args.scope==='solo'?previousSolo:''
 const requestText=[mode.value,input.value,prior,lines].filter(Boolean).join('\n')
 notice.textContent='Preparando resposta local…'
 try{
 const reply=await request(url,{action:'narrator',...args,input:requestText,reference:ref})
 if(stamp!==seq){notice.textContent='Contexto alterado. Gere a resposta novamente.';return}
 output.value=reply.answer
 if(args.scope==='solo')previousSolo=reply.answer.slice(-400)
 notice.textContent=['Rascunho privado',reply.count+' fatos consultados',...reply.sources,ref.split(' — ')[0]].filter(Boolean).join(' · ')
 output.focus()
 }catch(e){notice.textContent='';throw e}
 })
}

function storeExtras(p,send,t,e){
 const items=e.stock||[],list=items.map(i=>[i.id,i.label])
 const cash=detailsBox(p,'Tesouro e transferências')
 const line=ui.row(cash),value=ui.input(line,'Quantidade de PO',1,'number')
 button(line,'Depositar',()=>send({action:'treasury',id:t.id,amount:value.value}))
 if(state.gm)button(line,'Entregar ao personagem',()=>send({action:'treasury',id:t.id,amount:value.value,withdraw:true}))
 if(list.some(([id])=>t.bag?.[id]>0)&&state.party.length>1){
 const g=ui.cols(cash),item=ui.select(g,'Item a entregar',list.filter(([id])=>t.bag?.[id]>0)),other=ui.select(g,'Destinatário',orderNames().filter(([id])=>id!==t.id))
 button(cash,'Entregar uma unidade',()=>{if(confirm('Transferir o item selecionado?'))send({action:'gift',id:t.id,entry:item.value,target:other.value})})
 }
 if(items.length<2)return
 const panel=detailsBox(p,'Oficina, alquimia e encantamentos')
 for(const r of e.recipes||[]){
 const l=ui.row(panel),lookup=k=>items.find(v=>v.id===k)?.label
 ui.el(l,'span',r.qty+' × '+lookup(r.material)+' + '+r.cost+' PO → '+lookup(r.product))
 button(l,'Produzir',()=>send({action:'craft',entry:r.id,id:t.id}))
 }
 if(state.gm){
 const g=ui.cols(panel)
 const mat=ui.select(g,'Material',list),qty=ui.input(g,'Unidades',1,'number'),product=ui.select(g,'Resultado',list,items[1].id),cost=ui.input(g,'Custo em PO',0,'number')
 button(panel,'Cadastrar receita',()=>send({action:'recipe',material:mat.value,product:product.value,qty:qty.value,cost:cost.value}))
 }
}

;(()=>{
 const send=data=>sync({id:'',...data})
 const pause=launch('Pedir pausa',()=>send({action:'sessionPause'}))
 pause.title='Sinalizar uma pausa ao grupo sem mostrar seu nome'
 const council=launch('Conselho',open)
 const dateLabel=t=>new Date(t).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})
 const agenda=launch('Disponibilidade',()=>{
 const {body,d}=ui.dialog('Horários do grupo')
 const {schedule,scheduledFor}=state.sessionTools
 if(scheduledFor){
 heading(body,'Sessão marcada · '+dateLabel(scheduledFor))
 for(const {member,status} of state.sessionTools.attendance){
 const row=ui.row(body)
 ui.el(row,'span',member+' · '+status)
 const actions=member===state.user&&!['Presente','Faltou'].includes(status)?['Confirmado','Não vou']:[]
 if(state.gm)actions.push('Presente','Faltou')
 for(const label of actions)button(row,label,()=>submit({action:'sessionAttendance',date:scheduledFor,member,status:label}))
 }
 }
 ui.desc(body,'Horários no seu fuso local. Reabra para atualizar os totais. Cada conta pode revisar a própria resposta.')
 async function submit(data){if(await send(data))d.close()}
 if(!schedule){
 if(!state.gm)return ui.desc(body,'Nenhuma consulta aberta.')
 const grid=ui.cols(body),dates=[]
 function add(){dates.push(ui.input(grid,'Horário '+(dates.length+1),'','datetime-local'))}
 add();add()
 button(body,'Mais um horário',()=>{if(dates.length<8)add()})
 ui.action(body,'Consultar grupo',()=>submit({action:'sessionDates',dates:dates.filter(t=>t.value).map(t=>Date.parse(t.value))}))
 return
 }
 const best=Math.max(...schedule.dates.map(v=>v.total))
 heading(body,schedule.count+' respostas')
 const picks=[]
 for(const {date,total} of schedule.dates){
 const row=ui.row(body)
 const pick=ui.input(row,dateLabel(date)+' · '+total+' disponíveis'+(total&&total===best?' · melhor horário':''),'','checkbox')
 pick.checked=schedule.mine.includes(date);picks.push({date,pick})
 if(state.gm)button(row,'Marcar sessão',()=>{if(confirm('Marcar para '+dateLabel(date)+' e encerrar a consulta?'))submit({action:'sessionDateClose',schedule:schedule.id,date})})
 }
 ui.action(body,'Salvar disponibilidade',()=>submit({action:'sessionSlots',schedule:schedule.id,slots:picks.filter(v=>v.pick.checked).map(v=>v.date)}))
 if(state.gm)button(body,'Cancelar consulta',()=>{if(confirm('Encerrar sem agendar?'))submit({action:'sessionDateClose',schedule:schedule.id})})
 })
 const clock=ui.el(studioBar,'strong')
 const resume=launch('Retomar',()=>send({action:'sessionResume'}))
 resume.hidden=true
 let current
 function tick(){
 const x=state?.sessionTools
 const left=Math.ceil(((x?.until||0)-Date.now()-(window.sessionOffset||0))/1000)
 const text=x?.until?left>0?Math.floor(left/60)+' min '+left%60+' s':'Tempo esgotado':''
 if(clock.textContent!==text)clock.textContent=text
 }
 setInterval(tick,500)
 window.refreshCouncil=()=>{
 const x=state.sessionTools||{}
 agenda.textContent=x.schedule?'Disponibilidade · '+x.schedule.count:x.scheduledFor>Date.now()?'Sessão · '+dateLabel(x.scheduledFor):'Disponibilidade'
 pause.textContent=x.pause?'Pausa solicitada':'Pedir pausa'
 pause.disabled=!!x.pause
 pause.classList.toggle('gold',!!x.pause)
 resume.hidden=!state.gm||!x.pause
 council.textContent=x.poll?'Votação · '+x.poll.count:'Conselho'
 tick()
 if(current?.d.open&&current.key!==JSON.stringify(x.poll)){
 current.d.close();open()
 }
 }
 function open(){
 const {d,body}=ui.dialog('Conselho da mesa')
 const p=state.sessionTools?.poll
 current={d,key:JSON.stringify(p)}
 ui.desc(body,'O pedido de pausa é um aviso sem nome. O mestre sinaliza a retomada. Votos em andamento e cronômetro duram até o servidor reiniciar.')
 if(p){
 heading(body,p.title)
 ui.desc(body,p.count+' votos · '+(p.secret?'Só os totais serão publicados.':'Os nomes serão publicados com os resultados.')+' Você pode mudar seu voto até o encerramento.')
 p.choices.forEach((choice,index)=>button(body,(p.mine===index?'✓ ':'')+choice,()=>send({action:'sessionVote',pollId:p.id,index})))
 if(state.gm)ui.action(body,'Encerrar e publicar resultado',()=>send({action:'sessionClose',pollId:p.id}))
 }else if(state.gm){
 const title=ui.input(body,'Pergunta')
 const choices=ui.input(body,'Opções, uma por linha','Sim\nNão','area')
 const secret=ui.input(body,'Votação secreta','','checkbox');secret.checked=true
 ui.action(body,'Abrir votação',()=>send({action:'sessionPoll',title:title.value,choices:choices.value,secret:secret.checked}))
 }else ui.desc(body,'Nenhuma votação aberta.')
 if(state.gm){
 heading(body,'Cronômetro compartilhado')
 const seconds=ui.input(body,'Segundos',60,'number')
 button(body,'Iniciar',async()=>{if(await send({action:'sessionTimer',seconds:+seconds.value}))d.close()})
 button(body,'Limpar tempo',()=>send({action:'sessionTimer',seconds:0}))
 }
 heading(body,'Resultados do d20')
 const totals=new Map()
 for(const [name,,,,,info] of state.log){
 for(const term of info?.terms||[]){
 if(term.sides!==20)continue
 const t=totals.get(name)||{count:0,sum:0,high:0,low:0}
 for(const face of term.faces)if(face.used){t.count++;t.sum+=face.n;t.high+=Number(face.n===20);t.low+=Number(face.n===1)}
 totals.set(name,t)
 }
 }
 ui.desc(body,'Apenas dados mantidos no histórico visível recente, antes de modificadores.')
 for(const [name,t] of totals)if(t.count)ui.desc(body,name+' · '+t.count+' dados · média '+(t.sum/t.count).toFixed(1)+' · 20 natural × '+t.high+' · 1 natural × '+t.low)
 }
})()

launch('Idiomas',()=>{
 const actors=state.party.filter(t=>t.edit)
 if(!actors.length)return alert('Adicione um personagem à mesa.')
 const {body,send}=box('Idiomas e telepatia')
 const choices=actors.map(t=>[t.id,t.name])
 const who=ui.select(body,'Quem fala',choices,actors.some(t=>t.id===selected)?selected:actors[0].id)
 const mode=ui.select(body,'Canal',[['languageMessage','Idioma'],['mindMessage','Telepatia']])
 const lang=ui.input(body,'Idioma')
 const target=ui.select(body,'Destinatário',orderNames())
 const note=ui.desc(body,'')
 const message=ui.input(body,'Mensagem','','area');message.maxLength=800
 mode.onchange=()=>{
 const mind=mode.value==='mindMessage'
 target.parentElement.hidden=!mind;lang.parentElement.hidden=mind
 note.textContent=mind?'O autor, o dono do destinatário e o mestre titular recebem o texto. Combine o uso de telepatia com o mestre.':'Em Proficiências e idiomas, separe os idiomas por vírgula. Cada conta entende os idiomas de suas fichas da mesa. O mestre titular recebe o texto e os demais veem apenas o nome do idioma.'
 }
 mode.onchange()
 ui.action(body,'Enviar mensagem',()=>send({action:mode.value,id:who.value,language:lang.value,target:target.value,msg:message.value}))
})
