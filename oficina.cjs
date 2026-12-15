'use strict'
// Blocos 15 a 20: magias próprias (homebrew) no grimório, notas do escudo, câmera e efeitos no mapa,
// cenário destrutível, personalidade de PdM para a IA, trocas de itens, cofre do grupo e itens
// não identificados ou amaldiçoados.
const crypto=require('node:crypto')
const G=require('./grimorio.js')
const trim=(v,n=80)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n)
const text=(v,n=400)=>String(v??'').trim().slice(0,n)
function must(ok,msg='Ação reservada ao mestre'){if(!ok)throw Error(msg)}
function int(v,min,max){const n=Number(v);must(Number.isInteger(n)&&n>=min&&n<=max,'Valor fora dos limites');return n}
const ABILITY=['str','dex','con','int','wis','cha']
const PT_CLASS=Object.fromEntries(Object.entries(G.CLASSES).map(([k,v])=>[v,k]))
function data(l){l.homebrew??={spells:[]};l.shieldNotes??=[];l.npcs??={};l.itemSecrets??={};return l}

// Monta uma magia no mesmo formato do acervo SRD, para o grimório usar sem diferença.
function buildSpell(a,old){
 const level=int(a.level,0,9),name=trim(a.name,50)
 must(name,'Dê um nome à magia.')
 const feet=Math.round(int(a.rangeM??18,0,1500)/1.5)*5
 const x={index:old?.index||'hb-'+crypto.randomUUID().slice(0,8),name,level,homebrew:true,
 range:a.self?'Self':feet===5?'Touch':feet+' feet',casting_time:trim(a.castingTime,30)||'1 action',duration:trim(a.duration,40)||'Instantaneous',
 concentration:!!a.concentration,ritual:!!a.ritual,school:{name:trim(a.school,20)||'Própria'},desc:[text(a.desc,1500)],
 classes:(Array.isArray(a.classes)?a.classes:[]).map(c=>PT_CLASS[c]).filter(Boolean).map(index=>({index}))}
 if(a.areaShape){must(['sphere','cube','cone','line'].includes(a.areaShape),'Área inválida.');x.area_of_effect={type:a.areaShape,size:Math.round(int(a.areaM,1,60)/1.5)*5}}
 if(a.attack){must(['melee','ranged'].includes(a.attack),'Ataque inválido.');x.attack_type=a.attack}
 if(a.save!==''&&a.save!=null)x.dc={dc_type:{index:ABILITY[int(a.save,0,5)]},dc_success:a.half?'half':'none'}
 const base=String(a.formula||'').replace(/\s/g,'')
 if(base){
 require('./rolling.js').roll(base.replace(/MOD/g,'0'),()=>1)
 const m=base.match(/^(\d+)d(\d+)(.*)$/),step=String(a.perSlot||'').replace(/\s/g,'')
 const grow=(n)=>m?(+m[1]+n*(Number(step.match(/^(\d+)d/)?.[1])||0))+'d'+m[2]+m[3]:base
 const table={}
 if(level)for(let s=level;s<=9;s++)table[s]=step?grow(s-level):base
 else for(const [lv,n] of [[1,0],[5,1],[11,2],[17,3]])table[lv]=m?(+m[1]*(n+1))+'d'+m[2]+m[3]:base
 if(a.heal)x.heal_at_slot_level=table
 else{
 const type=Object.keys(G.DAMAGE).find(k=>G.DAMAGE[k]===a.type)
 must(type,'Escolha o tipo de dano.')
 x.damage=[{damage_type:{index:type,name:a.type},[level?'damage_at_slot_level':'damage_at_character_level']:table}]
 }
 }
 return x
}
function homebrew(s){return s.lendas?.homebrew?.spells||[]}
function readGear(t){try{const v=JSON.parse(t.fields?.gear||'[]');return Array.isArray(v)?v:[]}catch{return []}}
function writeGear(t,list){
 const json=JSON.stringify(list)
 must(json.length<=4000,'A mochila de '+t.name+' está cheia de anotações. Junte itens antes de receber mais.')
 t.fields??={};t.fields.gear=json
}
function take(t,name,qty){
 const list=readGear(t),item=list.find(i=>i.name===name)
 must(item,'Item não encontrado na mochila de '+t.name+'.')
 must(qty<=(Number(item.qty)||1),'Quantidade maior que a da mochila.')
 must(!item.on||qty<(Number(item.qty)||1),'Desequipe '+name+' antes de passar adiante.')
 item.qty=(Number(item.qty)||1)-qty
 writeGear(t,list.filter(i=>i.qty>0))
 // O recipiente vai com a capacidade; o que estava dentro dele fica solto com quem deu (o "in" aponta para um id que sumiu).
 const out={name:item.name,qty,weight:Number(item.weight)||0,ac:Number(item.ac)||0,on:false}
 if(Number(item.cap)>0){out.cap=Number(item.cap);if(item.fixed)out.fixed=true}
 return out
}
function put(t,item){
 const list=readGear(t),same=list.find(i=>i.name===item.name&&!i.on)
 if(same)same.qty=(Number(same.qty)||1)+item.qty;else list.push({...item,on:false})
 must(list.length<=60,'A mochila de '+t.name+' tem itens demais.')
 writeGear(t,list)
}

function act(s,a,c,gm,user,l){
 data(l)
 const ext=s.ext??={}
 const own=t=>t&&(gm||t.owner===user)
 switch(a.action){
 // ── Bloco 15 · magias próprias ──
 case 'lendasHomebrewSpell':{
 must(gm)
 const list=l.homebrew.spells
 if(a.remove){l.homebrew.spells=list.filter(x=>x.index!==a.index);break}
 const old=a.index&&list.find(x=>x.index===a.index)
 const x=buildSpell(a,old)
 must(!require('./grimorio.cjs').book().byIndex.has(x.index),'Nome reservado.')
 if(old)Object.assign(old,x);else{must(list.length<120,'Limite de 120 magias próprias.');list.push(x)}
 break}
 // ── Bloco 16 · notas do escudo ──
 case 'lendasShieldNote':{
 must(gm)
 if(a.remove){l.shieldNotes=l.shieldNotes.filter(x=>x.id!==a.note);break}
 const body=text(a.text,1500),title=trim(a.title,60);must(title||body,'Escreva a nota.')
 const old=a.note&&l.shieldNotes.find(x=>x.id===a.note)
 if(old)Object.assign(old,{title,text:body,pinned:!!a.pinned})
 else{must(l.shieldNotes.length<60,'Limite de 60 notas.');l.shieldNotes.push({id:crypto.randomUUID(),title,text:body,pinned:!!a.pinned})}
 break}
 // ── Bloco 17 · câmera e cenário destrutível ──
 case 'lendasCamera':
 must(gm);l.camera={x:int(a.x,0,require('./geometry.js').cols(ext)-1),y:int(a.y,0,require('./geometry.js').rows(ext)-1),at:Date.now()};break
 case 'lendasBreak':{
 must(gm)
 const cell=int(a.cell,0,require('./geometry.js').size(ext)-1),b=(ext.blocks||[]).find(x=>x.cell===cell)
 must(b,'Não há parede ou porta nesta casa.')
 ext.blocks=ext.blocks.filter(x=>x!==b)
 ext.features??={};ext.features.terrain=[...(ext.features.terrain||[]).filter(x=>x.cell!==cell),{cell,kind:'dificil'}]
 s.log.push(['Mapa',(b.type==='wall'?'A parede':b.type==='door'||b.type==='open'?'A porta':'O obstáculo')+' desaba · escombros viram terreno difícil'])
 break}
 // ── Bloco 19 · personalidade dos PdM ──
 case 'lendasNpcProfile':{
 must(gm)
 const t=s.party.find(x=>x.id===a.target&&x.npc);must(t,'Escolha um PdM da mesa.')
 const p={personality:text(a.personality,400),voice:text(a.voice,200),goals:text(a.goals,400),fears:text(a.fears,300)}
 if(!Object.values(p).some(Boolean))delete l.npcs[t.id];else l.npcs[t.id]=p
 break}
 // ── Bloco 20 · trocas, cofre e itens misteriosos ──
 case 'lendasGive':{
 must(own(c),'Escolha um personagem seu.')
 const to=s.party.find(x=>x.id===a.to);must(to&&to!==c,'Escolha quem recebe.')
 must(gm||require('./geometry.js').dist(c,to,ext)<=1||!s.round,'Em combate, só para quem está ao lado.')
 const item=take(c,String(a.item||''),int(a.qty??1,1,999))
 put(to,item)
 s.log.push([c.name,'Entrega '+(item.qty>1?item.qty+'× ':'')+item.name+' para '+to.name])
 break}
 case 'lendasVaultPut':{
 must(own(c),'Escolha um personagem seu.')
 const item=take(c,String(a.item||''),int(a.qty??1,1,999))
 ext.vault??=[]
 const same=ext.vault.find(i=>i.name===item.name)
 if(same)same.qty+=item.qty;else{must(ext.vault.length<100,'O cofre do grupo está cheio.');ext.vault.push({name:item.name,qty:item.qty,weight:item.weight,ac:item.ac})}
 s.log.push([c.name,'Guarda '+(item.qty>1?item.qty+'× ':'')+item.name+' no cofre do grupo'])
 break}
 case 'lendasVaultTake':{
 must(own(c),'Escolha um personagem seu.')
 const v=(ext.vault||[]).find(i=>i.name===a.item);must(v,'Item não está no cofre.')
 const qty=int(a.qty??1,1,v.qty)
 put(c,{name:v.name,qty,weight:v.weight,ac:v.ac})
 v.qty-=qty;ext.vault=ext.vault.filter(i=>i.qty>0)
 s.log.push([c.name,'Pega '+(qty>1?qty+'× ':'')+v.name+' do cofre do grupo'])
 break}
 case 'lendasItemSecret':{
 must(gm)
 const t=s.party.find(x=>x.id===a.target);must(t,'Escolha a ficha.')
 const name=trim(a.item,60);must(readGear(t).some(i=>i.name===name),'Item não está na mochila.')
 const bag=l.itemSecrets[t.id]??={}
 if(a.remove){delete bag[name];break}
 bag[name]={real:trim(a.real,60),curse:text(a.curse,300),quality:trim(a.quality,30),uses:a.uses===''||a.uses==null?null:int(a.uses,0,999)}
 break}
 case 'lendasIdentify':{
 must(gm)
 const t=s.party.find(x=>x.id===a.target);must(t,'Escolha a ficha.')
 const bag=l.itemSecrets[t.id]||{},name=String(a.item||''),secret=bag[name];must(secret,'Este item não tem segredo cadastrado.')
 if(secret.real&&secret.real!==name){const list=readGear(t);for(const i of list)if(i.name===name)i.name=secret.real;writeGear(t,list)}
 delete bag[name]
 s.log.push([t.name,name+' identificado'+(secret.real&&secret.real!==name?' · é '+secret.real:'')+(secret.quality?' · '+secret.quality:'')+(secret.uses!=null?' · '+secret.uses+' usos restantes':'')+(secret.curse?' · MALDIÇÃO: '+secret.curse:'')])
 break}
 default:return require('./vida.cjs').act(s,a,c,gm,user,l)
 }
 return true
}
// Efeito visual de ataque ou magia: o navegador desenha uma vez quando "at" muda.
function fx(s,from,targets,kind,type){
 const l=s.lendas;if(!l||!from)return
 l.fx={at:Date.now(),from:{x:from.x,y:from.y},to:targets.slice(0,12).map(t=>({x:t.x,y:t.y})),kind,type:type||''}
}
function view(s,l,gm,user){
 data(l)
 return {homebrew:l.homebrew,camera:l.camera||null,fx:l.fx||null,
 shieldNotes:gm?l.shieldNotes:undefined,npcs:gm?l.npcs:undefined,
 itemSecrets:gm?l.itemSecrets:undefined,vault:s.ext?.vault||[]}
}
module.exports={act,view,fx,homebrew,buildSpell}
