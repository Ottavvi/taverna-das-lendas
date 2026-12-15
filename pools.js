'use strict'
function characterPools(panel,quick){
 const details=detailsBox(panel,'Recursos, magias e dados de vida',true)
 const summary=ui.desc(details,''),grid=ui.el(details,'div',null,'poolGrid')
 const choose=ui.select(quick,'Dado para descanso',[])
 vals.poolSpent=document.createElement('input')
 vals.originApplied=document.createElement('input')
 vals.classSaves=document.createElement('input')
 const state=()=>{try{return JSON.parse(vals.poolSpent.value||'{}')||{}}catch{return {}}}
 let items=[],used={},links={}
 function write(){
 vals.poolSpent.value=JSON.stringify({...state(),...used})
 vals.hdUsed.value=items.filter(x=>x.key.startsWith('hd')).reduce((n,x)=>n+used[x.key],0)
 for(const [k,id] of Object.entries(links)){
 const item=items.find(x=>x.key===k)
 if(item)vals[id].value=used[k]+' / '+item.max
 }
 }
 function draw(){
 grid.replaceChildren()
 for(const x of items){
 const line=ui.row(grid)
 ui.el(line,'span',x.name)
 const counter=ui.el(line,'strong',x.max-used[x.key]+' / '+x.max)
 const change=n=>{used[x.key]+=n;write();draw()}
 button(line,'−',()=>change(1)).disabled=used[x.key]>=x.max
 button(line,'+',()=>change(-1)).disabled=used[x.key]<=0
 counter.title='Restantes / total'
 }
 }
 function render(f,r,on){
 details.hidden=choose.parentElement.hidden=!on
 vals.hdUsed.readOnly=on
 for(const k of ['slotZero','pactSlots',...Array.from({length:9},(_,i)=>'slots'+(i+1))])vals[k].readOnly=on
 if(!on){items=[];return}
 const old=f.edition==='3.5',p=Progression.summary(f,r)
 items=p.resources
 const data=state(),selection=choose.value
 choose.replaceChildren();choose.parentElement.hidden=old
 links={}
 let legacy=Math.max(0,Number(f.hdUsed)||0)
 used={}
 for(const x of items){
 const k=x.key
 if(k.startsWith('hd')){
 choose.add(new Option(x.name,k))
 used[k]=Math.min(x.max,Number(data[k]??legacy));legacy=Math.max(0,legacy-used[k])
 }else{
 if(k.startsWith('slots')||k==='pactSlots')links[k]=k
 if(old&&r.casters[0]&&k.startsWith(r.casters[0].job)){
 const i=Number(k.slice(r.casters[0].job.length))
 links[k]=i?'slots'+i:'slotZero'
 }
 used[k]=Math.max(0,Math.min(x.max,Number(data[k]??(parseInt(f[links[k]])||0))))
 }
 if(!Number.isInteger(used[k]))used[k]=0
 }
 if(items.some(x=>x.key===selection))choose.value=selection
 summary.textContent=[old?'CA de toque '+p.touch+' · Surpreso '+p.flat:'',p.extra+' ataque(s) na sequência básica',p.sneak?'Ataque furtivo '+p.sneak+'d6':'','Restantes / total. Use − para gastar e + para devolver.'].filter(Boolean).join(' · ')
 write();draw()
 }
 function rest(short,r,hp,max){
 const next=Progression.restore(items,used,edition.value,r.n,short)
 let total=short?hp:modern()?max:Math.min(max,hp+r.n),msg=''
 if(short){
 const x=items.find(x=>x.key===choose.value)
 if(!x)return
 const remaining=x.max-used[x.key],die=Rules.modern[x.key.slice(2)][0]
 const ask=prompt(x.name+' · '+remaining+' disponíveis. Quantos gastar? Use 0 para recuperar só recursos.',0)
 if(ask===null)return
 const n=Number(ask)
 if(!Number.isInteger(n)||n<0||n>remaining)return alert('Quantidade inválida.')
 const rolls=Array.from({length:n},()=>rand(die)),con=Rules.mod(+vals.a2.value)
 total=Math.min(max,hp+rolls.reduce((sum,v)=>sum+Math.max(0,v+con),0))
 next[x.key]=used[x.key]+n
 msg=rolls.map(v=>'('+v+' '+signed(con)+')').join(' + ')
 }else{
 if(!confirm('Registrar descanso e recuperar recursos da edição?'))return
 vals.bio5.value=0;vals.spells3.value=''
 }
 if(total>0)vals.bio9.value=vals.bio10.value=0
 const restored=items.filter(x=>next[x.key]<used[x.key]).map(x=>x.name+' +'+(used[x.key]-next[x.key]))
 used=next;write();draw();sheet.elements.hp.value=total
 return [short?'Descanso curto':'Descanso completo',msg,total+' / '+max+' PV',...restored].filter(Boolean).join(' · ')
 }
 return {render,rest}
}
