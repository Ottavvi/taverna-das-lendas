'use strict'
// Companheiros, familiares e montarias: peças da mesa ligadas à ficha do dono.
;(()=>{
const KINDS=['Familiar','Montaria','Companheiro animal','Invocação','Ajudante']
const SIZE={Tiny:'Miúdo',Small:'Pequeno',Medium:'Médio',Large:'Grande',Huge:'Enorme',Gargantuan:'Imenso'}
const SUGGEST={Familiar:['bat','cat','crab','frog','hawk','lizard','octopus','owl','poisonous-snake','quipper','rat','raven','sea-horse','spider','weasel','imp','pseudodragon','quasit','sprite'],
 Montaria:['riding-horse','warhorse','draft-horse','pony','mule','camel','mastiff','elephant','giant-eagle','griffon','hippogriff','pegasus'],
 'Companheiro animal':['wolf','mastiff','panther','black-bear','boar','giant-badger','hawk','blood-hawk','giant-spider','ape','brown-bear','lion','tiger','giant-wolf-spider'],
 'Invocação':[],'Ajudante':[]}
const modOf=v=>Math.floor(((+v||10)-10)/2)
const feetToMetres=t=>{const n=parseFloat(t);return Number.isFinite(n)?(Math.round(n*0.3*10)/10).toLocaleString('pt-BR')+' m':''}
let bestiary=null
async function loadBestiary(){bestiary??=await (await fetch('/acervo/Monsters.json')).json();return bestiary}

const box=group('Companheiros, familiares e montarias')
const list=ui.el(box,'div',null,'petList');list.style.gridColumn='1 / -1'
const tools=ui.row(box);tools.style.gridColumn='1 / -1'
const addBtn=button(tools,'+ Companheiro do bestiário',()=>chooser())

function owner(){return state?.party.find(t=>t.id===editing)}
function linked(){return (state?.party||[]).filter(t=>t.fields?.companionOf&&t.fields.companionOf===editing)}

function draw(){
 list.replaceChildren()
 const me=owner()
 addBtn.disabled=!me||privateSheet
 if(privateSheet){ui.desc(list,'Companheiros ficam na mesa. Abra a ficha da mesa para ligá-los.');return}
 if(!me){ui.desc(list,'Salve a ficha na mesa antes de ligar companheiros.');return}
 const pets=linked()
 if(!pets.length)ui.desc(list,'Nenhum companheiro ligado. Escolha um do bestiário: ele vira uma peça na mesa, controlada por quem controla esta ficha.')
 for(const p of pets){
 const row=ui.el(list,'div',null,'petRow')
 const info=ui.el(row,'div')
 ui.el(info,'strong',p.name)
 const f=p.fields||{}
 ui.el(info,'small',[f.companionKind,p.hp+' PV',p.ac!=null?'CA '+p.ac:'',f.bio6].filter(Boolean).join(' · '))
 if(f.companionKind==='Montaria'&&f.a0){
 const load=Encumbrance.calc({edition:f.edition||edition.value,str:f.a0,size:f.size,quadruped:true,weight:0})
 ui.el(info,'small','Como montaria carrega até '+Encumbrance.lbs(load.capacity))
 }
 const acts=ui.row(row)
 button(acts,'Abrir ficha',()=>{if(confirm('Fechar esta ficha sem salvar e abrir '+p.name+'?')){modal.close();edit(p)}})
 button(acts,'Trazer para perto',()=>place(p.id))
 button(acts,'Desligar',async()=>{
 if(!confirm(p.name+' continua na mesa, mas deixa de aparecer nesta ficha. Continuar?'))return
 const fields={...p.fields};delete fields.companionOf
 await sync({id:p.id,action:'save',name:p.name,role:p.role,hp:p.hp,ac:p.ac,init:p.init,notes:p.notes,npc:p.npc,fields,baseVersion:p.baseVersion});draw()
 })
 }
}

// Primeira casa livre em volta do dono.
function freeCellNear(me){
 const busy=new Set(state.party.map(t=>t.x+','+t.y))
 for(let r=1;r<4;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
 const x=me.x+dx,y=me.y+dy
 if(Cartography.inside({x,y},state.ext)&&!busy.has(x+','+y))return {x,y}
 }
 return {x:me.x,y:me.y}
}
async function place(id){
 const me=owner();if(!me)return
 const {x,y}=freeCellNear(me)
 await sync({id,action:'move',x,y})
}

async function create(m,kind,name){
 const me=owner()
 if(!me)throw Error('Salve a ficha na mesa primeiro.')
 const ed=me.fields?.edition||edition.value
 const stats=['strength','dexterity','constitution','intelligence','wisdom','charisma'].map(k=>m[k]??10)
 const speed=Object.entries(m.speed||{}).map(([k,v])=>({walk:'',fly:'voo ',swim:'natação ',climb:'escalada ',burrow:'escavação '}[k]??k+' ')+feetToMetres(v)).join(', ')
 const fields={edition:ed,companionOf:me.id,companionKind:kind,sourceId:m.index,level:'1',bio4:String(m.hit_points),bio6:speed,size:SIZE[m.size]||'',
 quadruped:m.type==='beast'&&!['Tiny'].includes(m.size)?'1':'0',auto:'manual'}
 stats.forEach((v,i)=>fields['a'+i]=String(v))
 const before=new Set(state.party.map(t=>t.id))
 const notes=(kind+' de '+me.name+'. '+displayName(m)+' do SRD 5.1 · ND '+m.challenge_rating+'.').slice(0,3000)
 await sync({id:'',action:'save',name:name.slice(0,32),role:kind+' · '+displayName(m).split(' · ')[0],hp:m.hit_points,ac:m.armor_class?.[0]?.value??10,init:modOf(m.dexterity),npc:false,notes,fields})
 const fresh=state.party.find(t=>!before.has(t.id)&&t.fields?.companionOf===me.id)
 if(fresh)await place(fresh.id)
 draw()
}

async function chooser(){
 const me=owner()
 if(!me)return alert('Salve a ficha na mesa primeiro.')
 const {body,d}=ui.dialog('Novo companheiro de '+me.name)
 const g=ui.cols(body)
 const kind=ui.select(g,'Tipo',KINDS)
 const q=ui.input(g,'Procurar no bestiário','')
 q.type='search'
 const results=ui.el(body,'div',null,'petPick')
 ui.desc(body,'Dados do SRD 5.1 (2014). Na 5.5e e na 3.5, confira PV, CA e ataques na ficha do companheiro. A peça fica com quem controla esta ficha.')
 const all=await loadBestiary()
 const fill=()=>{
 results.replaceChildren()
 const text=q.value.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim()
 let found
 if(text)found=all.filter(m=>displayName(m).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().includes(text))
 else{const ids=SUGGEST[kind.value];found=ids.length?ids.map(i=>all.find(m=>m.index===i)).filter(Boolean):all.filter(m=>m.challenge_rating<=1)}
 found=found.slice(0,30)
 if(!found.length)ui.desc(results,'Nada encontrado.')
 for(const m of found){
 const row=ui.row(results)
 ui.el(row,'span',displayName(m)+' · ND '+m.challenge_rating+' · '+m.hit_points+' PV · CA '+(m.armor_class?.[0]?.value??'?')+' · '+(SIZE[m.size]||m.size)).style.flex=1
 button(row,'Escolher',async()=>{
 const name=prompt('Nome da peça',displayName(m).split(' · ')[0]+' de '+me.name.split(' ')[0])
 if(!name?.trim())return
 await create(m,kind.value,name.trim());d.close()
 })
 }
 }
 q.oninput=fill;kind.onchange=fill;fill()
}

// ───────────── Formas alternativas ─────────────
const shapeBox=group('Formas alternativas')
const shapeView=ui.el(shapeBox,'div',null,'petList');shapeView.style.gridColumn='1 / -1'
const RULES={'2014':'5e de 2014 · PV da forma; ao cair a 0, o dano que sobrar passa para você','2024':'5.5e · mantém seus PV e ganha PV temporários','3.5':'3.5 · FOR, DES e CON da forma; PV mudam com a nova CON'}
function defaultMode(){const ed=edition.value;return ed==='3.5'?'3.5':ed==='2024'?'2024':'2014'}
function druidLevel(){
 const f=owner()?.fields||{},lvl=Number(f.level)||1
 if(/druid/i.test(f.baseJob||owner()?.role||''))return lvl-((String(f.otherJob||'').match(/\d+/g)||[]).reduce((n,v)=>n+ +v,0))
 const m=String(f.otherJob||'').match(/druida\s*:?\s*(\d+)/i);return m?+m[1]:0
}
function drawShape(){
 shapeView.replaceChildren()
 const me=owner()
 if(privateSheet||!me){ui.desc(shapeView,privateSheet?'As formas são usadas na mesa.':'Salve a ficha na mesa primeiro.');return}
 if(me.fields?.shape){
 const {form}=JSON.parse(me.fields.shape)
 shapeBox.parentElement.open=true
 const row=ui.el(shapeView,'div',null,'petRow shaped')
 const info=ui.el(row,'div')
 ui.el(info,'strong','Em forma de '+form.name)
 ui.el(info,'small',me.hp+' PV · CA '+me.ac+' · '+form.speed+' · regra '+RULES[form.mode].split(' · ')[0])
 ui.el(info,'small','Para testes físicos use FOR '+form.str+', DES '+form.dex+', CON '+form.con+'. A ficha só pode ser salva depois de voltar à forma normal.')
 button(row,'Voltar à forma normal',async()=>{if(await sync({id:me.id,action:'lendasShapeEnd'})){modal.close();alert(me.name+' voltou à forma normal.')}})
 return
 }
 ui.desc(shapeView,'Forma selvagem, metamorfose e efeitos parecidos. Seus valores originais ficam guardados e voltam ao encerrar.')
 button(shapeView,'Assumir forma do bestiário',()=>shapeChooser())
}
async function shapeChooser(){
 const me=owner();if(!me)return
 const {body,d}=ui.dialog('Forma alternativa de '+me.name)
 const g=ui.cols(body)
 const mode=ui.select(g,'Regra',Object.entries(RULES).map(([k,v])=>[k,v.split(' · ')[0]]),defaultMode())
 const dl=druidLevel()
 const maxCr=ui.input(g,'ND máximo',dl?(dl<4?0.25:dl<8?0.5:Math.floor(dl/3)):1,'number');maxCr.step='0.125';maxCr.min=0
 const temp=ui.input(g,'PV temporários (5.5e)',dl||0,'number');temp.min=0
 const q=ui.input(g,'Procurar fera','');q.type='search'
 const help=ui.desc(body,'')
 const results=ui.el(body,'div',null,'petPick')
 const all=await loadBestiary()
 const fill=()=>{
 help.textContent=RULES[mode.value]+'.'
 temp.parentElement.hidden=mode.value!=='2024'
 results.replaceChildren()
 const text=q.value.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim()
 const found=all.filter(m=>m.type==='beast'&&m.challenge_rating<=(+maxCr.value||0)&&(!text||displayName(m).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().includes(text))).slice(0,40)
 if(!found.length)ui.desc(results,'Nenhuma fera com esses filtros.')
 for(const m of found){
 const row=ui.row(results)
 ui.el(row,'span',displayName(m)+' · ND '+m.challenge_rating+' · '+m.hit_points+' PV · CA '+(m.armor_class?.[0]?.value??'?')).style.flex=1
 button(row,'Assumir',async()=>{
 const speed=Object.entries(m.speed||{}).map(([k,v])=>({walk:'',fly:'voo ',swim:'natação ',climb:'escalada ',burrow:'escavação '}[k]??k+' ')+feetToMetres(v)).join(', ')
 const ok=await sync({id:me.id,action:'lendasShape',mode:mode.value,name:displayName(m).split(' · ')[0],sourceId:m.index,hp:m.hit_points,ac:m.armor_class?.[0]?.value??10,init:modOf(m.dexterity),str:m.strength,dex:m.dexterity,con:m.constitution,speed,temp:+temp.value||0})
 if(ok){d.close();modal.close();alert(me.name+' assumiu a forma de '+displayName(m).split(' · ')[0]+'.')}
 })
 }
 }
 for(const el of [mode,maxCr,q])el.oninput=el.onchange=fill
 fill()
}

window.Companions={draw,linked}
// Redesenha ao abrir a ficha e quando a mesa muda.
const baseEdit=edit
edit=function(...args){baseEdit(...args);draw();drawShape()}
const baseRender=render
render=function(){baseRender();if(modal.open){draw();drawShape()}}
})()
