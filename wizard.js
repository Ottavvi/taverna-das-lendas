'use strict'
const ui={
 el(parent,tag,txt,cls){
 const el=document.createElement(tag)
 if(txt!=null)el.textContent=txt
 if(cls)el.className=cls
 if(parent)parent.append(el)
 return el
 },
 row:p=>ui.el(p,'div',null,'row'),
 cols:p=>ui.el(p,'div',null,'studioCols'),
 desc:(p,t)=>ui.el(p,'p',t,'muted'),
 input(p,label,v='',type='text'){
 const l=ui.el(p,'label',label),el=ui.el(l,type==='area'?'textarea':'input')
 if(type!=='area')el.type=type
 el.value=v;return el
 },
 select(p,label,items,v){
 const el=ui.el(ui.el(p,'label',label),'select')
 for(const item of items)el.add(Array.isArray(item)?new Option(item[1],item[0]):new Option(item,item))
 if(v!=null)el.value=v
 return el
 },
 dialog(title){
 const d=ui.el(document.body,'dialog',null,'studio'),top=ui.row(d)
 ui.el(top,'h2',title)
 button(top,'Fechar',()=>d.close()).className='push'
 d.onclose=()=>d.remove()
 const body=ui.el(d,'div',null,'studioBody')
 d.showModal();return {d,body}
 },
 action(p,t,fn){
 const b=button(p,t,async()=>{b.disabled=true;try{await fn()}catch(e){alert(e.message)}finally{b.disabled=false}})
 b.className='gold';return b
 },
 data:()=>Object.fromEntries(Object.entries(vals).map(([k,v])=>[k,v.value]))
}
const classData={
 'Bárbaro':[12,0,2],'Bardo':[8,1,5,5],'Bruxo':[8,4,5,5],'Clérigo':[8,4,5,4],'Druida':[8,3,4,4],'Feiticeiro':[6,2,5,5],'Guerreiro':[10,0,2],'Ladino':[8,1,3],'Mago':[6,3,4,3],'Monge':[8,0,1],'Paladino':[10,4,5,5],'Patrulheiro':[10,0,1,4]
}
const statMod=x=>Math.floor((Number(x)-10)/2)
const signed=n=>n>=0?'+'+n:String(n)
const rand=(n=20)=>crypto.getRandomValues(new Uint32Array(1))[0]%n+1
const pick=arr=>arr[rand(arr.length)-1]
const slotsTable=['2','3','42','43','432','433','4331','4332','43331','43332','433321','433321','4333211','4333211','43332111','43332111','433321111','433331111','433332111','433332211']
function spellSlots(job,n,ed){
 if(job==='Bruxo'){
 const list=Array(5).fill(0)
 list[Math.min(4,Math.floor((n-1)/2))]=n>=17?4:n>=11?3:n>=2?2:1
 return list
 }
 if(['Paladino','Patrulheiro'].includes(job))n=n===1&&ed==='5e'?0:Math.ceil(n/2)
 return Array.from(slotsTable[n-1]||'',Number)
}
function spellData(f,job,n,ed){
 const i=classData[job]?.[3]
 if(i==null)return
 const bonus=statMod(f['a'+i])+2+Math.floor((n-1)/4)
 f.magic0=attrs[i];f.magic1=8+bonus;f.magic2=signed(bonus)
 spellSlots(job,n,ed).forEach((v,k)=>{if(v)f['slots'+(k+1)]='0 / '+v})
}
function wizard(personal){
 const {d,body}=ui.dialog('Criar personagem')
 const heading=ui.el(body,'h3'),parts=[0,1,2].map(()=>ui.el(body,'div'))
 const grid=ui.cols(parts[0])
 const name=ui.input(grid,'Nome'),ed=ui.select(grid,'Edição',Object.entries(systems),state?.edition||'5e')
 name.maxLength=32;name.required=true
 const job=ui.select(grid,'Classe',Object.keys(classData),'Guerreiro'),level=ui.input(grid,'Nível',1,'number')
 level.min=1;level.max=20
 const species=ui.input(grid,'Espécie','Humano'),origin=ui.input(grid,'Antecedente','Viajante')
 const sub=ui.input(grid,'Subclasse'),bonusClass=ui.input(grid,'Multiclasse · ex. Mago 2')
 ui.desc(parts[0],'5.5e, 5e e 3.5 usam cálculos automáticos. Informe o nível total incluindo as classes adicionais. Confira a aba Regras antes de salvar.')
 const sublist=ui.el(grid,'datalist');sublist.id='wizardPaths';sub.setAttribute('list',sublist.id)
 const suggest=()=>{sublist.replaceChildren(...Options.list(ed.value,job.value).map(k=>new Option(k,k)))}
 job.addEventListener('change',()=>{sub.value='';suggest()})
 ed.addEventListener('change',()=>{sub.value='';suggest()})
 const updateClass=()=>{suggest();[...job.options].find(o=>o.value==='Bruxo').disabled=ed.value==='3.5';if(ed.value==='3.5'&&job.value==='Bruxo')job.value='Guerreiro'}
 ed.onchange=updateClass;updateClass()
 // Origem da 5.5e (SRD 5.2.1): antecedente, espécie e equipamento inicial preenchem a ficha.
 const spList=ui.el(grid,'datalist'),bgList=ui.el(grid,'datalist')
 spList.id='wizardSpecies';bgList.id='wizardBackgrounds';species.setAttribute('list',spList.id);origin.setAttribute('list',bgList.id)
 for(const k of Object.keys(Origens.SPECIES))spList.append(new Option(k,k))
 for(const k of Object.keys(Origens.BACKGROUNDS))bgList.append(new Option(k,k))
 const kits=ui.cols(parts[0])
 const bgKit=ui.select(kits,'Equipamento do antecedente',[['A','Pacote do antecedente'],['B','50 PO'],['','Não aplicar']],'A')
 const classKit=ui.select(kits,'Equipamento da classe',[['A','Pacote da classe'],['B','Só as peças de ouro'],['','Não aplicar']],'A')
 const originInfo=ui.el(parts[0],'div','','originInfo')
 function originHelp(){
  const rev=ed.value==='2024',bg=Origens.BACKGROUNDS[Origens.find(Origens.BACKGROUNDS,origin.value)],sp=Origens.SPECIES[Origens.find(Origens.SPECIES,species.value)],kit=Origens.KITS[job.value]
  kits.hidden=!rev;originInfo.replaceChildren()
  if(!rev){ui.desc(originInfo,'Na 5e e na 3.5, espécie e antecedente ficam livres. Use Bônus de origem na ficha depois.');return}
  if(bg)ui.desc(originInfo,origin.value+': atributos '+bg[0].map(i=>Origens.ATTR[i]).join(', ')+' · talento '+bg[1]+(bg[2]?' ('+bg[2]+')':'')+' · '+bg[3].join(' e ')+' · '+bg[4])
  else if(origin.value.trim())ui.desc(originInfo,'Antecedente fora do SRD: escolha talento, perícias e bônus à mão na ficha.')
  if(sp)ui.desc(originInfo,species.value+': '+sp[0]+' · '+String(sp[1]).replace('.',',')+' m'+(sp[2]?' · visão no escuro '+sp[2]+' m':'')+' · '+sp[3].map(x=>x.split(':')[0]).join(', '))
  if(kit)ui.desc(originInfo,job.value+' · opção A: '+kit[0]+' e '+kit[1]+' PO · opção B: '+kit[2]+' PO')
 }
 for(const el of [origin,species,job,ed])el.addEventListener('input',originHelp)
 for(const el of [job,ed])el.addEventListener('change',originHelp)
 originHelp()
 const method=ui.select(parts[1],'Método',['Conjunto padrão','27 pontos','4d6, descarte o menor','Manual'])
 const desc=ui.desc(parts[1],''),abilities=ui.cols(parts[1])
 const scores=attrs.map(t=>ui.input(abilities,t,10,'number'))
 const points=ui.el(parts[1],'b'),cost=[0,1,2,3,4,5,7,9]
 const rolls=button(parts[1],'Rolar outra vez',generate)
 // Bônus do antecedente (5.5e): +2 e +1 ou três +1 entre os atributos do antecedente.
 const bonusBox=ui.el(parts[1],'div'),bonusIn=[]
 function bonusFields(){
  const bg=Origens.BACKGROUNDS[Origens.find(Origens.BACKGROUNDS,origin.value)]
  bonusBox.replaceChildren();bonusIn.length=0
  if(ed.value!=='2024'||!bg)return
  ui.el(bonusBox,'h3','Bônus do antecedente')
  ui.desc(bonusBox,'Some +2 a um atributo e +1 a outro, ou +1 aos três. Nenhum passa de 20.')
  const g=ui.cols(bonusBox)
  bg[0].forEach((i,k)=>{const el=ui.input(g,Origens.ATTR[i],[2,1,0][k],'number');el.min=0;el.max=2;el.dataset.attr=i;bonusIn.push(el)})
 }
 const bonusVector=()=>{if(!bonusIn.length)return null;const v=[0,0,0,0,0,0];for(const el of bonusIn)v[+el.dataset.attr]=Number(el.value);return v}
 let allowed=[],phase=0
 function generate(){
 const mode=method.selectedIndex
 allowed=mode===0?[15,14,13,12,10,8]:mode===2?attrs.map(()=>Array.from({length:4},()=>rand(6)).sort((a,b)=>a-b).slice(1).reduce((a,b)=>a+b)):[]
 scores.forEach((el,i)=>el.value=allowed[i]??(mode===1?8:10))
 rolls.hidden=mode!==2;desc.textContent=allowed.length?'Distribua os valores '+allowed.join(', ')+'. Edite os números para trocar as posições.':mode===1?'Cada atributo começa em 8 e pode ir até 15.':'Inclua aqui os bônus que desejar.'
 validate()
 }
 function validate(){
 const a=scores.map(el=>Number(el.value))
 let err=a.some(v=>!Number.isInteger(v)||v<1||v>30)?'Use valores inteiros de 1 a 30.':''
 if(allowed.length&&[...a].sort().join()!==[...allowed].sort().join())err='Use cada valor disponível uma vez.'
 const left=27-a.reduce((sum,v)=>sum+(cost[v-8]??100),0)
 if(method.selectedIndex===1&&left<0)err='Revise a distribuição de pontos.'
 points.textContent=err||(method.selectedIndex===1?left+' pontos restantes':'Distribuição válida')
 return !err
 }
 abilities.oninput=validate;method.onchange=generate;generate()
 function draft(){
 const n=Number(level.value),[hit,r1,r2]=classData[job.value],f={edition:ed.value,level:n,bio0:species.value,bio1:origin.value,baseJob:job.value,subclass:sub.value,otherJob:bonusClass.value}
 scores.forEach((el,i)=>f['a'+i]=+el.value)
 let notes=''
 if(ed.value==='2024')notes=Origens.apply(f,{background:origin.value,species:species.value,job:job.value,bonus:bonusVector(),bgKit:bgKit.value,classKit:classKit.value}).join('\n\n')
 const t={name:name.value.trim(),role:job.value,fields:f,notes,hp:'',ac:'',init:0}
 if(['5e','2024'].includes(ed.value)){
 const dex=statMod(f.a1),con=statMod(f.a2)
 t.hp=Math.max(1,hit+con)+(n-1)*Math.max(1,hit/2+1+con)
 t.ac=10+dex+(job.value==='Bárbaro'?con:job.value==='Monge'?statMod(f.a4):0)
 t.init=dex;f.bio4=t.hp;f.bio7=n+'d'+hit;f['res'+r1]=f['res'+r2]='1'
 spellData(f,job.value,n,ed.value)
 }
 if(['5e','2024','3.5'].includes(ed.value)){
 const result=Rules.calc(f,job.value)
 if(ed.value!=='3.5')f.classSaves=[r1,r2].join(',');f.auto='on';t.hp=result.hp;t.ac=result.ac;t.init=result.init;f.bio4=result.hp;f.bio7=result.dice
 }
 return t
 }
 const nav=ui.row(body),back=button(nav,'Voltar',()=>{phase--;show()})
 const forward=ui.action(nav,'Continuar',()=>{
 if(phase===0&&(!name.value.trim()||!level.reportValidity()||!+level.value))return name.reportValidity()
 if(phase===1&&!validate())return
 if(phase===2){d.close();edit(draft(),personal);return}
 if(phase===0)bonusFields()
 if(phase===1)draft();phase++;show()
 })
 function show(){
 heading.textContent=(phase+1)+' / 3 · '+['Origem','Atributos','Resumo'][phase]
 parts.forEach((el,i)=>el.hidden=phase!==i);back.hidden=!phase;forward.textContent=phase===2?'Revisar ficha':'Continuar'
 if(phase===2){
 const t=draft(),p=parts[2];p.replaceChildren()
 const preview=t.fields.auto==='on'?Rules.calc(t.fields,t.role):null
 ui.el(p,'h3',t.name+' · '+(preview?preview.classes.map(x=>x.job+' '+x.n).join(' + '):t.role+' '+t.fields.level))
 for(const warning of preview?.warnings||[])ui.desc(p,warning)
 ui.desc(p,systems[ed.value]+' · '+species.value+' · '+origin.value)
 if(t.hp)ui.el(p,'b',t.hp+' PV · CA '+t.ac+' sem armadura · Iniciativa '+signed(t.init))
 ui.desc(p,attrs.map((v,i)=>v+' '+t.fields['a'+i]).join(' · '))
 if(t.notes)for(const line of t.notes.split('\n\n'))ui.desc(p,line)
 if(t.fields.coinPO)ui.desc(p,'Peças de ouro iniciais: '+t.fields.coinPO+' PO')
 ui.desc(p,'Ajuste os dados na próxima tela e salve a ficha para concluir.')
 }
 }
 show()
}
const growth=group('Progressão e retrato')
for(const [k,l] of [['baseJob','Classe base'],['subclass','Subclasse'],['otherJob','Multiclasse'],['advances','Histórico de níveis']])field(growth,k,l,k==='advances'?'area':'text')
vals.portrait=document.createElement('input')
const portraitFile=ui.input(growth,'Retrato local','','file');portraitFile.accept='image/png,image/jpeg,image/webp'
const headshot=ui.el(growth,'img',null,'headshot')
function showPortrait(){
 const v=vals.portrait.value
 headshot.hidden=!v.startsWith('data:image/jpeg;base64,')
 if(!headshot.hidden)headshot.src=v;fiche.summary()
 if(!vals.tokenStyle.value)vals.tokenStyle.value='Medalhão'
}
portraitFile.onchange=async()=>{
 if(!portraitFile.files[0])return
 try{
 const img=await createImageBitmap(portraitFile.files[0]),canvas=document.createElement('canvas')
 canvas.width=canvas.height=144
 const s=Math.min(img.width,img.height)
 canvas.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,144,144)
 img.close();vals.portrait.value=canvas.toDataURL('image/jpeg',.77);showPortrait()
 }catch{alert('Escolha uma imagem válida.')}
}
button(growth,'Remover retrato',()=>{vals.portrait.value='';showPortrait()})
button(growth,'Subir um nível',()=>{
 if(['5e','2024','3.5'].includes(edition.value)){fiche.show(4);return}
 const job=vals.baseJob.value||sheet.elements.role.value,n=Number(lvl.value)+1
 if(!modern()||!Object.hasOwn(classData,job)||!Number.isInteger(n)||n<2||n>20||vals.otherJob.value)return alert('Use uma classe base da 5e ou 5.5e, nível 1 a 19. Ajuste multiclasse e outras edições manualmente.')
 const hit=classData[job][0],gain=Math.max(1,hit/2+1+statMod(vals.a2.value))
 if(!confirm('Subir para o nível '+n+' com +'+gain+' PV e recalcular recursos de classe? Revise talentos e novas habilidades após a mudança.'))return
 const f=ui.data();spellData(f,job,n,edition.value)
 for(const k of Object.keys(f))if(k.startsWith('magic')||k.startsWith('slots')){
 if(k.startsWith('slots')&&f[k].includes('/'))f[k]=(parseInt(vals[k].value)||0)+' / '+f[k].split('/').pop().trim()
 vals[k].value=f[k]
 }
 lvl.value=n;vals.bio4.value=(Number(vals.bio4.value)||+sheet.elements.hp.value)+gain
 sheet.elements.hp.value=+sheet.elements.hp.value+gain;vals.bio7.value=n+'d'+hit
 vals.advances.value+='\n'+job+' '+n+' · +'+gain+' PV';compute();fiche.summary()
})
for(let i=1;i<=9;i++){
 const el=vals['slots'+i],row=ui.row(el.parentElement)
 for(const change of [1,-1])button(row,change>0?'Gastar':'Recuperar',()=>{
 const [used,max]=el.value.split('/').map(Number)
 if(!Number.isInteger(max)||!Number.isInteger(used))return alert('Preencha usados / total, por exemplo 0 / 3.')
 el.value=Math.min(max,Math.max(0,used+change))+' / '+max
 })
}
button(magic,'Recuperar espaços',()=>{for(let i=1;i<=9;i++){const el=vals['slots'+i];if(el.value.includes('/'))el.value='0 / '+el.value.split('/').pop().trim()}})
button(sheet.querySelector('.row'),'Imprimir / PDF',()=>{
 const page=ui.el(document.body,'div',null,'paper')
 ui.el(page,'h1',sheet.elements.name.value||'Personagem')
 ui.el(page,'p',[systems[edition.value],sheet.elements.role.value,'Nível '+lvl.value,'PV '+sheet.elements.hp.value,'CA '+sheet.elements.ac.value,'Iniciativa '+sheet.elements.init.value].join(' · '))
 for(const k of Object.keys(vals)){
 const el=vals[k]
 if(!el.value||['portrait','gear','macros','edition','sourceId'].includes(k)||!el.closest('label')||el.closest('details'))continue
 ui.el(page,'p',el.closest('label').firstChild.textContent+' · '+el.value)
 }
 for(const group of sheet.querySelectorAll('details:not([hidden])')){
 const entries=[]
 for(const el of group.querySelectorAll('input,textarea,select')){
 if(!el.value||el.type==='file'||el.closest('[hidden]')||el.type==='hidden'||(el.tagName==='SELECT'&&!+el.value))continue
 entries.push(el.parentElement.firstChild.textContent+' · '+(el.selectedOptions?el.selectedOptions[0].text:el.value))
 }
 if(entries.length){ui.el(page,'h3',group.querySelector('summary').textContent);ui.el(page,'p',entries.join('\n'))}
 }
 for(const item of equipment())ui.el(page,'p',item.qty+' × '+item.name+' ('+item.weight+' lb)')
 ui.el(page,'p',sheet.elements.notes.value)
 window.print();page.remove()
})
newHero.onclick=()=>wizard(true);add.onclick=()=>wizard(false)
button(newHero.parentElement,'Ficha em branco',()=>edit(null,true))
