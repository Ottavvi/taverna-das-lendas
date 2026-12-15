'use strict'
const Aid=(()=>{
 const server=typeof module!=='undefined'
 const rules=()=>server?require('./rules'):Rules
 const progression=()=>server?require('./progression'):Progression
 function get(c,ed){
 const f=c?.fields
 if(f?.auto!=='on'||f.edition!==ed)return []
 const r=rules().calc(f,c.role),p=progression().summary(f,r)
 let used
 try{used=JSON.parse(f.poolSpent||'{}')||{}}catch{return []}
 const lv=k=>r.classes.find(x=>x.job===k)?.n||0
 let ranks={}
 try{ranks=JSON.parse(f.ranks35||'{}')||{}}catch{}
 const n=lv('Bardo'),list=[]
 for(const item of p.resources){
 const remaining=item.max-Number(used[item.key]||0)
 if(!Number.isInteger(remaining)||remaining<1||remaining>item.max)continue
 const add=(label,kind,value,limit=1)=>list.push({key:item.key,label,kind,value,limit:Math.min(remaining,limit),remaining})
 if(item.key==='hands')add('Cura pelas mãos','heal',1,remaining)
 if(item.key==='inspire')add('Inspiração de bardo','die',n>=15?12:n>=10?10:n>=5?8:6)
 if(item.key==='song'&&Number(ranks?.['Atuação']?.[1]||0)>=3)add('Inspirar coragem','courage',1+[8,14,20].filter(x=>n>=x).length)
 if(item.key==='light')add('Luz curativa','dice',6,Math.max(1,rules().mod(r.stats[5])))
 if(item.key==='chef')add('Petisco do Chef','temp',r.prof)
 }
 return list
 }
 function apply(s,a,c,gm,user,hidden,adjust){
 const requireOk=(ok,message)=>{if(!ok)throw Error(message)}
 const now=Date.now(),party=id=>s.party.find(x=>x.id===id)
 const can=x=>x&&(gm||x.owner===user)
 const live=x=>x&&!hidden(x)
 const ops=['offerAid','resolveAid','endAid','spendInspiration']
 if(!ops.includes(a.action))return false
 requireOk(can(c)&&live(c),'Selecione sua ficha visível.')
 s.offers=(s.offers||[]).filter(x=>x.until>now&&party(x.from)&&party(x.to))
 if(a.action==='endAid'){
 delete c.aid
 return true
 }
 if(a.action==='spendInspiration'){
 const entry=c.aid?.die
 requireOk(entry&&entry.until>now,'Inspiração indisponível.')
 const previous=s.log.findLast(t=>t[4]===a.roll)
 const info=previous?.[5]
 requireOk(info?.actor===c.id&&info.at>=entry.since&&!info.inspired&&!info.audience&&info.terms?.[0]?.sides===20,'Escolha um teste público da própria ficha.')
 requireOk(s.edition!=='2024'||a.failed===true,'Confirme que o teste falhou.')
 const {draw,enqueue}=require('./roll-server.cjs')
 const result=require('./rolling').roll('1d'+entry.value+(previous[2]>=0?'+':'')+previous[2],draw)
 info.inspired=true;delete c.aid.die
 enqueue(s,c.name,'Inspiração · '+previous[1],result,{breakdown:'Teste original '+previous[2]+' · inspiração d'+entry.value})
 return true
 }
 if(a.action==='offerAid'){
 const t=party(a.target)
 requireOk(live(t)&&t!==c,'Escolha outro participante visível.')
 const choice=get(c,s.edition).find(x=>x.key===a.key)
 const amount=Number(a.amount)
 requireOk(choice&&Number.isInteger(amount)&&amount>=1&&amount<=choice.limit,'Recurso ou quantidade indisponível.')
 requireOk(s.offers.length<60&&!s.offers.some(x=>x.from===c.id&&x.to===t.id&&x.key===a.key),'Já existe uma oferta pendente ou a fila está cheia.')
 s.offers.push({id:require('crypto').randomUUID(),from:c.id,to:t.id,key:choice.key,amount,label:choice.label,until:now+300000})
 return true
 }
 const offer=s.offers.find(x=>x.id===a.offer&&x.to===c.id)
 requireOk(offer,'Oferta indisponível ou já resolvida.')
 const source=party(offer.from)
 requireOk(live(source),'Origem indisponível.')
 s.offers=s.offers.filter(x=>x!==offer)
 if(!a.accept)return true
 const item=get(source,s.edition).find(x=>x.key===offer.key)
 requireOk(item&&item.limit>=offer.amount,'O recurso não está mais disponível.')
 const sf=source.fields,tf=c.fields??={},spent=JSON.parse(sf.poolSpent||'{}')||{}
 let cost=offer.amount,detail=''
 if(item.kind==='heal'||item.kind==='dice'){
 const max=Number(tf.bio4)
 requireOk(Number.isInteger(max)&&max>c.hp,'O alvo precisa de PV máximos definidos e ferimentos.')
 const before=c.hp
 if(item.kind==='heal'){cost=Math.min(max-before,cost);adjust(c,cost)}
 else{
 const dice=Array.from({length:cost},()=>require('crypto').randomInt(1,7))
 adjust(c,dice.reduce((a,b)=>a+b,0));detail=dice.join(' + ')+' · '
 }
 detail+='+'+(c.hp-before)+' PV'
 }else if(item.kind==='temp'){
 requireOk(item.value>Number(tf.bio5||0),'O alvo já possui PV temporários iguais ou maiores.')
 tf.bio5=String(item.value);detail=item.value+' PV temporários'
 }else{
 c.aid??={}
 requireOk(!(c.aid[item.kind]?.until>now),'O bônus já está ativo.')
 c.aid[item.kind]={value:item.value,rounds:item.kind==='die'?(s.edition==='2024'?600:100):0,since:now,until:now+(item.kind==='courage'?86400000:s.edition==='2024'?3600000:600000)}
 detail=item.kind==='die'?'d'+item.value:'+'+item.value+' em ataques e dano'
 }
 spent[item.key]=Number(spent[item.key]||0)+cost
 sf.poolSpent=JSON.stringify(spent)
 s.log.push([source.name,item.label+' → '+c.name+' · '+detail])
 return true
 }
 function visible(s,user,gm,hidden){
 const valid=id=>s.party.find(t=>t.id===id&&!hidden(t))
 return (s.offers||[]).filter(x=>x.until>Date.now()&&valid(x.from)&&valid(x.to)&&(gm||valid(x.to).owner===user||valid(x.from).owner===user))
 }
 return {get,apply,visible}
})()
if(typeof module!=='undefined')module.exports=Aid
