'use strict'
// Combate no mapa: cobertura por criaturas no caminho, flanqueamento e aviso de ataque de oportunidade.
const map=require('./geometry.js')

function settings(s){
 const t=s.lendas?.tactics||{}
 return {cover:t.cover!==false,opportunity:t.opportunity!==false,flanking:s.edition==='3.5'?t.flanking!==false:t.flanking===true}
}
const alive=t=>t.hp>0
const side=t=>!!t.npc
const adjacent=(a,b,e)=>map.dist(a,b,e)<=1&&!(a.x===b.x&&a.y===b.y)

// Criaturas cujo espaço a linha entre os centros atravessa.
function inTheWay(s,from,to,e){
 const hits=new Set()
 const [ax,ay]=[from.x+.5,from.y+.5],[bx,by]=[to.x+.5,to.y+.5]
 const steps=Math.ceil(Math.hypot(bx-ax,by-ay)*6)
 for(let i=1;i<steps;i++){
 const x=Math.floor(ax+(bx-ax)*i/steps),y=Math.floor(ay+(by-ay)*i/steps)
 for(const t of s.party)if(t!==from&&t!==to&&alive(t)&&t.x===x&&t.y===y)hits.add(t)
 }
 return [...hits]
}

// Objetos pintados no mapa que protegem (5e): meia cobertura +2, três quartos +5.
const OBJECT_COVER={tree:[5,'Árvore'],rock:[5,'Rocha'],table:[2,'Mesa'],bed:[2,'Cama'],chest:[2,'Baú'],bush:[2,'Arbusto']}
function objectsInTheWay(s,from,to,e){
 const tiles=new Map()
 for(const t of e.tiles||[])if(OBJECT_COVER[t.kind]&&(!tiles.has(t.cell)||OBJECT_COVER[t.kind][0]>OBJECT_COVER[tiles.get(t.cell)][0]))tiles.set(t.cell,t.kind)
 if(!tiles.size)return []
 const hits=new Set(),[ax,ay]=[from.x+.5,from.y+.5],[bx,by]=[to.x+.5,to.y+.5]
 const steps=Math.ceil(Math.hypot(bx-ax,by-ay)*6)
 for(let i=1;i<steps;i++){
 const x=Math.floor(ax+(bx-ax)*i/steps),y=Math.floor(ay+(by-ay)*i/steps),cell=map.cell({x,y},e)
 if((x!==from.x||y!==from.y)&&(x!==to.x||y!==to.y)&&tiles.has(cell))hits.add(tiles.get(cell))
 }
 return [...hits]
}

function evaluate(s,attacker,target,melee,held=()=>false){
 const e=s.ext||{},rules=settings(s),legacy=s.edition==='3.5'
 const out={hit:0,ac:0,advantage:false,lines:[]}
 if(rules.cover&&(!melee||!legacy)&&!adjacent(attacker,target,e)){
 // Várias fontes de cobertura não somam: vale a melhor.
 const blockers=inTheWay(s,attacker,target,e),objects=objectsInTheWay(s,attacker,target,e)
 const best=Math.max(blockers.length?2:0,...objects.map(k=>OBJECT_COVER[k][0]))
 if(best){
 const ac=legacy?4:best
 const by=[...objects.filter(k=>legacy||OBJECT_COVER[k][0]===best).map(k=>OBJECT_COVER[k][1]),...(legacy||best===2?blockers.map(t=>t.name):[])]
 out.ac+=ac
 out.lines.push((legacy?'Cobertura':best===5?'Três quartos de cobertura':'Meia cobertura')+' por '+by.join(', ')+' · CA +'+ac)
 }
 }
 if(rules.flanking&&melee&&adjacent(attacker,target,e)){
 const vx=attacker.x-target.x,vy=attacker.y-target.y
 const ally=s.party.find(t=>t!==attacker&&t!==target&&alive(t)&&!held(t)&&side(t)===side(attacker)&&adjacent(t,target,e)&&(t.x-target.x)*vx+(t.y-target.y)*vy<=-1)
 if(ally){
 if(legacy){out.hit+=2;out.lines.push('Flanqueando com '+ally.name+' · ataque +2')}
 else{out.advantage=true;out.lines.push('Flanqueando com '+ally.name+' · vantagem (regra opcional)')}
 }
 }
 return out
}

// Quem pode fazer ataque de oportunidade quando a peça sai de onde estava.
function provoked(s,mover,from,to,held=()=>false){
 if(!s.round||!settings(s).opportunity||!alive(mover))return []
 const e=s.ext||{}
 return s.party.filter(t=>t!==mover&&alive(t)&&!held(t)&&side(t)!==side(mover)&&!t.reacted&&adjacent(t,from,e)&&!adjacent(t,to,e))
}

module.exports={evaluate,provoked,settings,inTheWay,objectsInTheWay,OBJECT_COVER}
