'use strict'
// Os controles originais continuam dentro do mesmo formulário e preservam o formato das fichas.
const fiche=(()=>{
 const nm=sheet.elements
 const first=sheet.firstElementChild,editionLine=first.nextElementSibling,foot=sheet.lastElementChild
 const top=ui.el(null,'div',null,'identity'),portrait=ui.el(top,'button','✦','portraitBtn')
 portrait.type='button';portrait.title='Alterar retrato';portrait.onclick=()=>portraitFile.click()
 const headline=ui.el(top,'div',null,'headline')
 const info=ui.el(top,'div',null,'identityFields')
 const move=(el,p)=>p.append(el.closest('label'))
 const strip=ui.el(null,'div',null,'summaryStrip')
 first.after(top);top.after(strip)
 move(nm.name,headline);headline.append(editionLine)
 for(const el of [nm.role,lvl,vals.bio1,vals.bio0,vals.bio2,vals.bio3])move(el,info)
 const oldrow=nm.hp.closest('.row')
 for(const el of [nm.ac,nm.init])move(el,strip)
 const prof=ui.el(strip,'label','Proficiência'),profValue=ui.el(prof,'b')
 move(vals.bio6,strip);move(vals.bio8,strip)
 const nav=ui.el(null,'nav',null,'sheetTabs')
 strip.after(nav)
 const columns=ui.el(null,'div',null,'sheetColumns');extra.before(columns)
 const left=ui.el(columns,'div'),middle=ui.el(columns,'div'),right=ui.el(columns,'div')
 const panel=(p,title)=>{
 const section=ui.el(p,'div',null,'statPanel')
 ui.el(section,'h3',title);return section
 }
 left.append(stats.parentElement)
 stats.parentElement.classList.add('statPanel','statScores')
 const saves=panel(left,'Salvaguardas')
 for(const t of tests){
 if(t.kind==='save')saves.append(t.el.parentElement)
 if(t.kind!=='attr'){
 t.el.parentElement.classList.add('skillLine')
 t.el.title='Grau de proficiência';t.el.setAttribute('aria-label',t.el.parentElement.firstChild.textContent)
 }
 }
 const life=panel(middle,'Pontos de vida')
 const lifeLabel=ui.el(life,'b'),hpBar=ui.el(life,'progress'),hp=ui.el(life,'div',null,'vitalInputs')
 for(const el of [nm.hp,vals.bio4,vals.bio5])move(el,hp)
 oldrow.remove()
 const resources=panel(middle,'Recursos e salvaguardas contra a morte')
 const meters=ui.el(resources,'div',null,'vitalInputs')
 for(const el of [vals.bio7,vals.bio9,vals.bio10,vals.bio11])move(el,meters)
 bio.parentElement.hidden=true
 const cash=panel(middle,'Moedas'),coins=ui.el(cash,'div',null,'coins')
 for(const k of ['PC','PP','PE','PO','PL']){const el=field(coins,'coin'+k,k,'number',0);el.min=0}
 middle.append(equipmentGroup.parentElement);equipmentGroup.parentElement.open=true
 const macros=panel(middle,'Rolagens salvas')
 vals.macros=document.createElement('input')
 const saved=ui.el(macros,'div')
 const spellBook=vals.spells0.closest('details'),background=vals.story0.closest('details'),combat=vals.combat0.closest('details')
 right.append(checks.parentElement);checks.parentElement.open=true;checks.parentElement.classList.add('statPanel','skillGrid')
 right.append(derived,combat);combat.open=true
 middle.append(classic.parentElement);classic.parentElement.open=true
 const notes=nm.notes.parentElement
 middle.append(notes)
 const story=group('Ideais, vínculos e fraquezas',true)
 list(story,'Ideais|Vínculos|Fraquezas','belief','area')
 const panels=[columns,ui.el(extra,'div'),ui.el(extra,'div'),ui.el(extra,'div')]
 panels[1].append(background,story.parentElement,growth.parentElement,styleGroup.parentElement)
 panels[2].append(magic.parentElement,spellBook)
 panels[3].append(sourceText.parentElement)
 for(const p of panels.slice(1))for(const det of p.children)det.open=true
 panels.push(ui.el(extra,'div',null,'rulePage'))
 const tabs=['Ficha principal','História e aparência','Magias','Importação','Regras'].map((label,i)=>button(nav,label,()=>show(i)))
 button(nav,'Compêndio',()=>codex.showModal())
 function show(i){
 tabs.forEach((b,j)=>{b.classList.toggle('active',i===j);panels[j].hidden=i!==j})
 modal.scrollTop=0
 }
 function summary(){
 const max=Number(vals.bio4.value)||0,now=+nm.hp.value
 hpBar.max=max||Math.max(now,1);hpBar.value=now
 lifeLabel.textContent=now+' / '+(max||'—')+' PV'
 profValue.textContent=modern()?signed(2+Math.floor((Math.max(1,+lvl.value)-1)/4)):'—'
 saves.hidden=!modern();stats.parentElement.querySelector('summary').textContent='Atributos'
 portrait.style.backgroundImage='none';portrait.style.color='var(--gold)';portrait.textContent=nm.name.value[0]?.toUpperCase()||'✦'
 portraitOn(portrait,vals.portrait.value)
 for(const test of tests)if(test.kind!=='attr')test.el.dataset.rank=test.el.value
 }
 function rolls(){
 saved.replaceChildren()
 let list=[]
 try{const items=JSON.parse(vals.macros.value);if(Array.isArray(items))list=items.filter(m=>typeof m?.expr==='string')}catch{}
 for(const [index,m] of list.entries()){
 const row=ui.row(saved),b=button(row,m.label+' · '+m.expr,async()=>{
 if(privateSheet)return
 if(await saveSheet())await sync({action:'roll',label:m.label,formula:m.expr})
 })
 b.disabled=privateSheet
 button(row,'×',()=>{list.splice(index,1);vals.macros.value=JSON.stringify(list);rolls()}).title='Retirar rolagem'
 }
 button(saved,'+ Rolagem',()=>{
 const {d,body}=ui.dialog('Rolagem personalizada')
 const label=ui.input(body,'Nome da rolagem'),expr=ui.input(body,'Fórmula','1d20+3')
 ui.action(body,'Adicionar',()=>{
 const formula=expr.value.replaceAll(' ','').toLowerCase()
 Rolling.roll(formula)
 if(!label.value.trim())throw Error('Informe o nome da rolagem.')
 if(list.length>=30)throw Error('Limite de 30 fórmulas.')
 list.push({label:label.value.trim().slice(0,50),expr:formula});vals.macros.value=JSON.stringify(list);d.close();rolls()
 })
 })
 }
 sheet.addEventListener('input',summary);edition.addEventListener('change',summary)
 sheet.addEventListener('invalid',ev=>{const i=panels.findIndex(p=>p.contains(ev.target));if(i>=0)show(i)},true)
 return {rules:panels[4],show,right,middle,summary,reset(){show(0);summary();rolls();stats.parentElement.open=true}}
})()
function dashboard(data){
 const hour=new Date().getHours()
 lobby.querySelector('h1').textContent=(hour<12?'Bom dia':hour<18?'Boa tarde':'Boa noite')+', '+data.user
 account.textContent=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})
 $('welcome')?.remove()
 const wrapper=ui.el(null,'div',null,'welcome');wrapper.id='welcome';myRoster.before(wrapper)
 const personal=data.rooms.filter(r=>r.joined||r.gm===data.user)
 const agenda=personal.filter(r=>r.session&&new Date(r.session)>=new Date()).sort((a,b)=>new Date(a.session)-new Date(b.session))
 const current=agenda[0]||personal.find(r=>r.id===localStorage.getItem('darkus-recent-'+data.user))||personal[0]
 const hero=ui.el(wrapper,'div',null,'feature')
 ui.el(hero,'small',current?'Sua campanha':'Sua primeira aventura')
 ui.el(hero,'h2',current?.title||'Comece uma jornada')
 ui.desc(hero,current?(systems[current.edition]||current.edition)+' · '+(current.gm===data.user?'Mestre':'Jogador')+' · '+(current.count||1)+' participantes':'Crie uma mesa para o seu grupo ou entre com um convite.')
 ui.action(hero,current?'Entrar na mesa':'Criar uma campanha',()=>current?go(current.id):create.elements.title.focus())
 const calendar=ui.el(wrapper,'div',null,'agenda')
 ui.el(calendar,'h2','Agenda')
 if(!agenda.length)ui.desc(calendar,'Nenhuma sessão marcada. O mestre pode agendar uma em Mundo.')
 for(const r of agenda.slice(0,5)){
 const date=new Date(r.session),b=button(calendar,'',()=>go(r.id))
 b.className='scheduled'
 ui.el(b,'strong',date.toLocaleDateString('pt-BR',{day:'numeric',month:'short'}))
 ui.el(b,'span',r.title)
 ui.el(b,'time',date.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}))
 }
 const key='darkus-layout-'+data.user
 const controls=ui.row(calendar)
 const swap=button(controls,'',()=>{localStorage.setItem(key,wrapper.classList.contains('flipped')?'normal':'agenda');layout()})
 function layout(){
 const flipped=localStorage.getItem(key)==='agenda'
 wrapper.classList.toggle('flipped',flipped)
 wrapper.prepend(flipped?calendar:hero)
 swap.textContent=flipped?'Campanha primeiro':'Agenda primeiro'
 }
 layout()
 for(const panel of [calendar,hero]){
 panel.draggable=true
 panel.ondragstart=ev=>ev.dataTransfer.setData('text/plain',panel.className)
 panel.ondragover=ev=>ev.preventDefault()
 panel.ondrop=ev=>{ev.preventDefault();const other=ev.dataTransfer.getData('text/plain');if(['agenda','feature'].includes(other)&&other!==panel.className)swap.click()}
 }
 ui.el(calendar,'h3','Acesso rápido')
 button(calendar,'Compêndio',()=>codex.showModal());button(calendar,'Amigos e mensagens',friendsHub)
 const h=ui.el(wrapper,'h2','Seus personagens');h.style.gridColumn='1 / -1'
}
