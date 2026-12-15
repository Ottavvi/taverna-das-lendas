'use strict';
(()=>{
 const date=t=>new Date(t).toLocaleString('pt-BR')
 const openCopy=id=>location.assign('/#'+id)
 ui.action(heroes.querySelector('.heroTop'),'Histórico e lixeira',async()=>{
 const {list}=await request('/characters',{action:'trash'})
 const {body,d}=ui.dialog('Últimas 18 edições e exclusões')
 if(!list.length)ui.desc(body,'Nenhuma versão anterior nesta conta.')
 for(const v of list)ui.action(body,v.action+' · '+date(v.time)+' · Recuperar cópia',async()=>{
 personalList=(await request('/characters',{action:'recover',version:v.id})).characters
 heroQuery.value='';renderHeroes();d.close()
 })
 })
 launch('Masmorra',()=>{
 if(!state.gm)return alert('A geração de mapas é reservada aos mestres.')
 const {body,send}=box('Gerar masmorra')
 ui.desc(body,'Seis salas com corredores e portas. As peças serão reposicionadas e a névoa será limpa. A cena atual ficará salva antes da troca.')
 const seed=ui.input(body,'Semente opcional para repetir o mapa')
 ui.action(body,'Salvar cena e gerar',()=>send({action:'dungeon',seed:seed.value}))
 })
 launch('Crônicas',async()=>{
 const {body}=ui.dialog('Crônicas · '+state.title)
 async function draw(tab='Diário'){
 const v=await request(url,{action:'ledger'})
 body.replaceChildren()
 const nav=ui.row(body)
 for(const label of ['Diário','Linha do tempo','Missões','Mundo',...(v.chief?['Acesso','Backups','Atividade']:[])])button(nav,label,()=>draw(label)).className=label===tab?'gold':''
 async function save(data){await request(url,data);await sync();await draw(tab)}
 if(['Diário','Linha do tempo','Missões'].includes(tab))chroniclePanel(body,v,tab,save,date)
 if(tab==='Mundo'){
 const w=v.world
 heading(body,v.linked?'Dia '+w.day+(w.region?' · '+w.region:''):'Mundo independente')
 if(v.linked)ui.desc(body,'Calendário, eventos publicados, reputação e preços são comuns a todas as mesas deste mundo. O clima é narrativo. Saldos e descobertas ficam na campanha.')
 if(v.chief){
 ui.desc(body,'Código desta campanha · '+room)
 const code=ui.input(body,'Código de outra campanha sua com mundo ativo')
 ui.action(body,'Vincular mundo',()=>{if(code.value&&confirm('Usar o calendário e a economia da outra campanha?'))return save({action:'link',code:code.value.trim()})})
 if(!v.linked)ui.action(body,'Criar mundo',()=>save({action:'link'}))
 else{
 const row=ui.cols(body),kind=ui.select(row,'Ação',[['day','Avançar um dia'],['market','Definir região'],['reputation','Ajustar reputação'],['event','Registrar evento'],['schedule','Agendar evento']])
 const title=ui.input(row,'Evento, região ou facção'),change=ui.input(row,'Ajuste de reputação',0,'number'),text=ui.input(body,'Relato público','','area')
 const schedule=ui.cols(body)
 const day=ui.input(schedule,'Dia do evento',w.day+1,'number'),impact=ui.input(schedule,'Ajuste de preços na região (−50 a +50)',0,'number')
 kind.onchange=()=>{schedule.hidden=kind.value!=='schedule';change.parentElement.hidden=kind.value!=='reputation'}
 kind.onchange()
 ui.action(body,'Aplicar ao mundo',()=>save({action:'world',kind:kind.value,title:title.value,change:change.value,text:text.value,day:day.value,impact:impact.value,current:w.day}))
 if(w.schedule.length)heading(body,'Agenda · somente o titular')
 for(const event of w.schedule){
 const r=ui.row(body)
 ui.desc(r,'Dia '+event.day+' · '+event.name+' · '+event.region+' · '+event.text)
 ui.action(r,'Cancelar evento',()=>{if(confirm('Cancelar o evento '+event.name+'?'))return save({action:'world',kind:'cancel',entry:event.id})})
 }
 }
 }
 for(const x of w.reputation)ui.desc(body,[x.name,x.region].filter(Boolean).join(' · ')+' · reputação '+x.value)
 for(const x of w.markets)ui.desc(body,x.name+' · índice de preços '+x.rate+'% · '+(x.weather||'Clima ainda não definido'))
 for(const x of w.events)ui.desc(body,'Dia '+x.day+' · '+x.name+' '+x.text)
 }
 if(tab==='Atividade'){
 ui.desc(body,'Últimas 150 alterações de fichas, acessos, registros e configuração da mesa. Somente o mestre titular pode consultar.')
 if(!v.audit?.length)ui.desc(body,'Ainda não há alterações registradas.')
 for(const x of v.audit||[]){
 const row=ui.el(body,'div',null,'compareLine')
 ui.el(row,'strong',x.event)
 ui.el(row,'div',[date(x.time),x.user,x.target,x.role].filter(Boolean).join(' · '))
 }
 }
 if(tab==='Acesso'){
 ui.desc(body,'Mestres auxiliares podem ver segredos e editar a mesa. Apenas o titular gerencia o acesso e as cópias.')
 for(const member of v.members){
 const row=ui.row(body),assistant=v.assistants?.includes(member)
 ui.el(row,'strong',member)
 ui.action(row,assistant?'Voltar a jogador':'Tornar auxiliar',()=>save({action:'access',member,role:assistant?'player':'assistant'}))
 ui.action(row,'Bloquear',()=>{if(confirm('Bloquear '+member+'?'))return save({action:'access',member,role:'block'})})
 }
 for(const member of v.blocked||[])ui.action(body,'Desbloquear '+member,()=>save({action:'unblock',member}))
 }
 if(tab==='Backups'){
 ui.desc(body,'Últimos 18 pontos da mesa. A recuperação cria uma campanha privada. Mundo compartilhado e contas ficam fora da cópia. Guarde o arquivo em local seguro. A restauração exige esta instalação e sua chave local.')
 const title=ui.input(body,'Nome da versão')
 ui.action(body,'Salvar versão',()=>save({action:'snapshot',title:title.value}))
 ui.action(body,'Baixar campanha',async()=>{
 const data=await request(url,{action:'backup'}),a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
 a.download='taverna-das-lendas-'+room+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 })
 const file=ui.input(body,'Arquivo local','','file')
 ui.action(body,'Importar como cópia',async()=>{
 if(!file.files.length)throw Error('Escolha o arquivo de backup.')
 openCopy((await request('/restore',JSON.parse(await file.files[0].text()))).id)
 })
 for(const x of v.versions)ui.action(body,date(x.time)+' · '+x.action+' · '+x.user+' · Recuperar cópia',async()=>openCopy((await request(url,{action:'recover',version:x.id})).id))
 }
 }
 draw().catch(report)
 })
})()
