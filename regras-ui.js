'use strict'
// Taverna das Lendas · painel "Regras do livro": exaustão por níveis, Inspiração Heroica
// (rolar de novo), Metamagia do feiticeiro e consulta rápida das origens da 5.5e (SRD 5.2.1).
;(()=>{
const send=data=>sync({id:'',...data})
const reopen=()=>{document.querySelector('dialog.studio[open]')?.close();rulesPanel()}
const ed=()=>state.edition==='2024'?'2024':'5e'
const modern=()=>['2024','5e'].includes(state.edition)

function sorcery(t){
 try{
  const f=t.fields
  if(f?.auto!=='on'||f.edition!==state.edition)return null
  const r=Rules.calc(f,t.role),item=Progression.summary(f,r).resources.find(x=>x.key==='sorcery')
  const level=r.classes.find(x=>x.job==='Feiticeiro')?.n||0
  if(!item||level<2)return null
  const used=Number(Options.json(f.poolSpent).sorcery||0)
  return {left:Math.max(0,item.max-used),max:item.max,level}
 }catch{return null}
}

function rulesPanel(){
 const {body}=box('Regras do livro')
 if(!modern()){ui.desc(body,'Este painel segue as regras da 5e e da 5.5e. Troque a edição da mesa para usar.');return}
 const rev=ed()==='2024'

 // Exaustão
 const ex=detailsBox(body,'Exaustão',true)
 ui.desc(ex,rev?'Cada nível tira 2 de todo teste de d20 (aplicado sozinho nas rolagens da ficha) e 1,5 m do deslocamento. No nível 6 a criatura morre. Um descanso longo tira 1 nível.':'Os efeitos se acumulam pela tabela: 1 desvantagem em testes de atributo, 2 deslocamento pela metade, 3 desvantagem em ataques e salvaguardas, 4 PV máximos pela metade, 5 deslocamento 0, 6 morte. Um descanso longo tira 1 nível.')
 for(const t of state.party){
  const lv=Number(t.exhaustion||0),info=Origens.exhaustion(ed(),lv),r=ui.row(ex)
  const label=ui.el(r,'span',t.name+' · nível '+lv+(lv?' · '+info.text:''));label.style.flex=1
  if(state.gm||t.edit){
   const up=button(r,'+1',()=>send({action:'lendasExaustao',target:t.id,delta:1}).then(ok=>ok&&reopen()))
   const down=button(r,'−1',()=>send({action:'lendasExaustao',target:t.id,delta:-1}).then(ok=>ok&&reopen()))
   const rest=button(r,'Descanso longo',()=>send({action:'lendasExaustao',target:t.id,delta:-1,rest:true}).then(ok=>ok&&reopen()))
   up.disabled=lv>=6;down.disabled=rest.disabled=!lv
   up.setAttribute('aria-label','Aumentar exaustão de '+t.name);down.setAttribute('aria-label','Diminuir exaustão de '+t.name)
  }
 }

 // Inspiração Heroica
 const hi=detailsBox(body,rev?'Inspiração Heroica':'Inspiração',true)
 ui.desc(hi,rev?'Quem tem Inspiração Heroica pode gastá-la logo depois de rolar para rolar de novo; vale o novo resultado. Humanos recebem uma a cada descanso longo. O mestre dá e tira em Sobrevivência.':'Na 5e, a inspiração dá vantagem em um teste. Use em Sobrevivência → Inspiração antes de rolar.')
 const mine=state.party.filter(t=>t.edit&&!t.npc)
 if(!mine.length)ui.desc(hi,'Nenhuma ficha sua na mesa.')
 for(const t of mine){
  const r=ui.row(hi);ui.el(r,'span',(t.inspired?'✦ ':'')+t.name+(t.inspired?' tem inspiração':' sem inspiração')).style.flex=1
  if(rev&&t.inspired)button(r,'Rolar de novo o último d20',()=>send({action:'lendasRelancar',id:t.id}).then(ok=>ok&&document.querySelector('dialog.studio[open]')?.close()))
 }

 // Metamagia
 const casters=state.party.filter(t=>t.edit).map(t=>[t,sorcery(t)]).filter(([,p])=>p)
 const mm=detailsBox(body,'Metamagia',!!casters.length)
 if(!casters.length)ui.desc(mm,'Aparece para fichas de Feiticeiro nível 2 ou mais com cálculo automático ligado. Os pontos gastos saem dos recursos da ficha e voltam no descanso longo.')
 for(const [t,pool] of casters){
  ui.el(mm,'h3',t.name+' · '+pool.left+' de '+pool.max+' pontos de feitiçaria')
  ui.desc(mm,'Conhece '+Origens.metamagicKnown(ed(),pool.level)+' opções neste nível. '+(rev?'Só uma opção por magia, salvo Potencializada e Buscadora.':'Só uma opção por magia, salvo Potencializada.'))
  const g=ui.cols(mm)
  const opt=ui.select(g,'Opção',Origens.METAMAGIC[ed()].map(([n,c])=>[n,n+' · '+c+(c>1?' pontos':' ponto')]))
  const spell=ui.input(g,'Magia (opcional)')
  const circle=ui.input(g,'Círculo da magia',1,'number');circle.min=0;circle.max=9
  const help=ui.desc(mm,'')
  const update=()=>{const o=Origens.METAMAGIC[ed()].find(x=>x[0]===opt.value);help.textContent=o?.[2]||'';circle.parentElement.hidden=!(ed()==='5e'&&opt.value==='Magia Gêmea')}
  opt.onchange=update;update()
  ui.action(mm,'Gastar pontos',async()=>{if(await send({action:'lendasMetamagia',id:t.id,option:opt.value,spell:spell.value,circle:+circle.value}))reopen()})
 }

 // Origens da 5.5e
 if(rev){
  const og=detailsBox(body,'Origens da 5.5e (SRD)')
  ui.desc(og,'A criação de personagem preenche talento, perícias, bônus e equipamento destes antecedentes. Antecedentes e espécies de outros livros ficam livres na ficha.')
  for(const [k,[attrs,feat,variant,skills,tool]] of Object.entries(Origens.BACKGROUNDS))ui.desc(og,k+' · '+attrs.map(i=>Origens.ATTR[i]).join(', ')+' · '+feat+(variant?' ('+variant+')':'')+' · '+skills.join(' e ')+' · '+tool)
  for(const [k,[size,speed,dark,traits]] of Object.entries(Origens.SPECIES)){
   const d=detailsBox(og,k+' · '+size+' · '+String(speed).replace('.',',')+' m'+(dark?' · visão no escuro '+dark+' m':''))
   for(const x of traits)ui.desc(d,x)
  }
 }
}

const b=launch('Regras do livro',rulesPanel);b.dataset.group='Jogo'
document.querySelector('#toolGroups button.active')?.click()
})()
