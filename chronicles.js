'use strict'
function chroniclePanel(body,v,tab,save,date){
 const entries=v.entries,gm=state.gm
 const byId=new Map(entries.map(x=>[x.id,x]))
 const types=['Capítulo','Sessão','Cena','Missão','Decisão','NPC','Personagem','Lugar','Facção','Evento','Carta','Pergaminho','Diário','Crônica','Propriedade']
 const stamp=x=>x.created||x.time
 const lineage=x=>{
 const chain=[],visited=new Set([x.id])
 while(byId.has(x.parent)&&!visited.has(x.parent)){
 x=byId.get(x.parent);chain.unshift(x);visited.add(x.id)
 }
 return chain
 }
 function editor(x={}){
 const {d,body:p}=ui.dialog(x.id?'Editar registro':'Novo registro')
 const group=ui.cols(p)
 const kind=ui.select(group,'Categoria',gm?[...new Set([...types,x.type].filter(Boolean))]:['Diário'],x.type||'Diário')
 kind.disabled=!!x.id
 const title=ui.input(group,'Título',x.title||'')
 title.maxLength=90
 const text=ui.input(p,'Descrição, decisões e consequências',x.text||'','area')
 text.maxLength=6000
 const mission=detailsBox(p,'Objetivos e caminhos',true)
 const goals=ui.input(mission,'Objetivos · um por linha',(x.goals||[]).map(g=>g.label).join('\n'),'area')
 const paths=ui.input(mission,'Caminhos possíveis · um por linha',(x.paths||[]).join('\n'),'area')
 const choice=ui.select(mission,'Decisão do grupo',[])
 function options(){
 const old=choice.options.length?choice.value:x.choice
 choice.replaceChildren(new Option('Ainda não decidiu',''))
 for(const line of paths.value.split('\n').map(t=>t.trim()).filter(Boolean))choice.add(new Option(line,line))
 choice.value=old||''
 if(choice.selectedIndex<0)choice.selectedIndex=0
 }
 paths.onchange=options;options()
 goals.maxLength=paths.maxLength=2000
 const reward=ui.input(mission,'Recompensa combinada',x.reward||'')
 reward.maxLength=500
 ui.desc(mission,'Até 30 linhas por campo. Alterar um objetivo reinicia sua marcação. A recompensa é um registro e não muda saldos.')
 kind.onchange=()=>{mission.hidden=kind.value!=='Missão'}
 kind.onchange()
 const other=entries.filter(t=>t.id!==x.id)
 const parent=gm?ui.select(p,'Organizar dentro de',[['','Campanha'],...other.map(t=>[t.id,t.type+' · '+t.title])],x.parent||''):null
 const links=gm?ui.select(p,'Vínculos adicionais',other.map(t=>[t.id,t.type+' · '+t.title])):null
 if(links){
 links.multiple=true;links.size=Math.min(5,Math.max(2,other.length))
 for(const o of links.options)o.selected=!!x.links?.includes(o.value)
 }
 const visibility=gm?ui.select(p,'Leitura',[['gm','Mestres'],['all','Grupo'],...v.recipients.map(u=>['@'+u,'Mestres e '+u])],x.private===false?'all':x.recipient?'@'+x.recipient:'gm'):null
 if(!gm)ui.desc(p,'Somente você e os mestres podem ler este diário.')
 ui.action(p,'Salvar registro',async()=>{
 if(visibility&&!visibility.value)throw Error('Escolha quem pode ler o registro.')
 if(x.private&&visibility?.value==='all'&&!confirm('Compartilhar este texto com todo o grupo?'))return
 await save({action:'note',entry:x.id,revision:x.revision||0,type:kind.value,title:title.value,text:text.value,parent:parent?.value,links:links?[...links.selectedOptions].map(o=>o.value):[],private:visibility?.value!=='all',recipient:visibility?.value.startsWith('@')?visibility.value.slice(1):'',goals:goals.value,paths:paths.value,choice:choice.value,reward:reward.value})
 d.close()
 })
 }
 const top=ui.row(body)
 button(top,'Novo registro',()=>editor({type:tab==='Missões'?'Missão':tab==='Linha do tempo'?'Sessão':'Diário'}))
 if(tab==='Linha do tempo'){
 const last=entries.filter(t=>t.type==='Sessão').sort((a,b)=>stamp(b)-stamp(a))[0]
 if(last){
 heading(body,'Retomar · '+last.title)
 ui.desc(body,last.text||'Sessão sem resumo.')
 const children=entries.filter(t=>lineage(t).some(y=>y.id===last.id)).sort((a,b)=>stamp(a)-stamp(b))
 ui.desc(body,children.filter(t=>!t.done).map(t=>t.title).join(' · ')||'Nenhuma pendência vinculada.')
 if(gm)button(body,'Criar rascunho da sessão',()=>editor({type:'Crônica',title:'Crônica · '+last.title,parent:last.id,private:true,text:[last,...children.filter(t=>!t.private&&t.type!=='Crônica')].map(t=>t.title+'\n'+t.text).join('\n\n').slice(0,6000)}))
 }
 }
 const query=ui.input(body,'Pesquisar registros')
 const list=ui.el(body,'div')
 query.oninput=()=>{
 list.replaceChildren()
 const sorted=entries.filter(x=>tab==='Diário'||(tab==='Missões'?x.type==='Missão':['Capítulo','Sessão','Cena','Decisão','Evento','Crônica'].includes(x.type))).sort((a,b)=>tab==='Linha do tempo'?stamp(a)-stamp(b):b.time-a.time)
 for(const x of sorted){
 const path=lineage(x).map(y=>y.title).join(' › ')
 if(![x.type,x.title,x.text,path,x.reward,x.choice,...(x.goals||[]).map(g=>g.label)].join(' ').toLowerCase().includes(query.value.toLowerCase()))continue
 const row=detailsBox(list,(x.done?'✓ ':'')+x.type+' · '+x.title+(x.private?' · Restrito':''))
 ui.desc(row,[x.author,date(stamp(x)),path].filter(Boolean).join(' · '))
 ui.el(row,'p',x.text).style.whiteSpace='pre-wrap'
 for(const [index,g] of (x.goals||[]).entries()){
 const line=(g.done?'✓ ':'○ ')+g.label
 if(gm&&!x.done)ui.action(row,line,()=>save({action:'objective',entry:x.id,index,revision:x.revision||0}))
 else ui.desc(row,line)
 }
 for(const option of x.paths||[])ui.desc(row,(option===x.choice?'Escolhido · ':'Caminho · ')+option)
 if(x.reward)ui.desc(row,'Recompensa · '+x.reward)
 const related=entries.filter(t=>t.parent===x.id||x.links?.includes(t.id)||t.links?.includes(x.id))
 if(related.length)ui.desc(row,'Relacionados · '+related.map(t=>t.title).join(' · '))
 const actions=ui.row(row)
 if(gm&&!(x.done&&x.type==='Missão')||x.author===state.user&&x.type==='Diário'&&x.recipient===state.user)button(actions,'Editar',()=>editor(x))
 if(gm){
 if(['Capítulo','Sessão'].includes(x.type))button(actions,x.type==='Capítulo'?'Nova sessão':'Nova cena',()=>editor({type:x.type==='Capítulo'?'Sessão':'Cena',parent:x.id,private:x.private,recipient:x.recipient}))
 ui.action(actions,x.done?'Reabrir':'Concluir',()=>save({action:'resolve',entry:x.id,revision:x.revision||0}))
 }
 }
 if(!list.children.length)ui.desc(list,'Nenhum registro encontrado.')
 }
 query.oninput()
}
