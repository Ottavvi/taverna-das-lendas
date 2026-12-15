const fs=require('fs')
function edit(f,from,to){const s=fs.readFileSync(f,'utf8');if(!s.includes(from))throw Error(from);fs.writeFileSync(f,s.replace(from,()=>to))}
edit('catalog-ui.js','const active=()=>',`const ref=detailsBox(panel,'Características liberadas · SRD 2014')
 const entries=ui.el(ref,'div')
 let features=[]
 const sources={Berserker:'berserker',Conhecimento:'lore',Vida:'life',Terra:'land','Campeão':'champion','Mão Aberta':'open-hand','Devoção':'devotion','Caçador':'hunter','Ladrão':'thief','Linhagem Dracônica':'draconic',Corruptor:'fiend','Evocação':'evocation'}
 function featuresFor(r){
 entries.replaceChildren()
 ref.hidden=!r||edition.value!=='5e'
 if(ref.hidden)return
 for(const {job,n} of r.classes){
 const path=Options.path(ui.data(),job,n,r.first)
 const id=path==='Conhecimento'&&job!=='Bardo'?null:sources[path]
 if(!id)continue
 for(const item of features.filter(x=>x.subclass?.index===id&&x.level<=n)){
 const card=detailsBox(entries,job+' '+item.level+' · '+item.name)
 ui.desc(card,item.desc.join('\\n'))
 }
 }
 if(!entries.children.length)ui.desc(entries,'Sem registros do SRD local para esta escolha e nível.')
 }
 fetch('/acervo/Features.json').then(r=>r.json()).then(v=>{features=v;featuresFor(current)}).catch(()=>{ui.desc(entries,'Acervo local indisponível.')})
 const active=()=>`)
edit('catalog-ui.js','current=r','current=r;featuresFor(r)')
edit('catalog-ui.js','const reason=Benefits.check(f,key,current)',"const reason=Benefits.check(f,key,current)")
edit('benefits.js',"if(old&&job==='Mago')effect.push", "if(old&&job==='Mago')result.specialist=true\n if(old&&job==='Mago')effect.push")
edit('progression.js',"r.benefits.lines.some(v=>v.includes('espaços de especialista'))","r.benefits.specialist")
edit('catalog-ui.js','const title=ui.el(panel',`const meta=detailsBox(panel,'Metamagia · 3.5')
 const form=ui.cols(meta)
 const circle=ui.input(form,'Círculo inicial',1,'number')
 circle.min=0;circle.max=9
 const metabox=ui.row(meta),cost=ui.desc(meta,'')
 const adjustment={'Potencializar Magia':2,'Ampliar Magia':1,'Estender Magia':1,'Maximizar Magia':3,'Acelerar Magia':4,'Magia Silenciosa':1,'Magia sem Gestos':1,'Alargar Magia':3}
 let metaKey=''
 function metamagic(){
 meta.hidden=edition.value!=='3.5'
 const enabled=active().filter(x=>Object.hasOwn(adjustment,x))
 if(meta.hidden||metaKey===enabled.join('|')&&metabox.children.length)return
 metaKey=enabled.join('|')
 metabox.replaceChildren()
 const boxes=enabled.map(k=>[ui.input(metabox,k+' +'+adjustment[k],'','checkbox'),adjustment[k]])
 function refresh(){
 const total=Number(circle.value)+boxes.reduce((sum,[x,n])=>sum+(x.checked?n:0),0)
 cost.textContent=!boxes.length?'Escolha um talento de metamagia com custo fixo.':total>9?'Excede o 9º círculo.':'Espaço necessário · '+total+'º círculo. Escolha o conjurador e desconte o espaço em Recursos.'
 }
 meta.oninput=e=>{e.stopPropagation();refresh()};refresh()
 }
 const title=ui.el(panel`)
edit('catalog-ui.js','current=r;featuresFor(r)','current=r;featuresFor(r);metamagic()')
edit('pools.js','vals.poolSpent.value=JSON.stringify(used)',"vals.poolSpent.value=JSON.stringify(used)")
edit('sheet-rules.js','const f=read(),r=Rules.calc', 'const f=read(),r=Rules.calc')

