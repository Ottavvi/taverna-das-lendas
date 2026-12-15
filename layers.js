'use strict'
const Layers=(()=>{
 const choices={floor:{stone:'Pedra',wood:'Madeira',sand:'Areia',grass:'Grama',water:'Água'},plants:{tree:'Árvore',bush:'Arbusto'},furniture:{table:'Mesa',bed:'Cama'},objects:{chest:'Baú',torch:'Tocha',rock:'Rocha'},walls:{wall:'Parede'}}
 const names={floor:'Piso',plants:'Vegetação',furniture:'Móveis',objects:'Objetos',walls:'Paredes'}
 function reset(s){
 delete s.paintHistory
 s.paintVersion=(s.paintVersion||0)+1
 }
 function apply(s,a,gm){
 if(!gm)throw Error('Apenas o mestre pode editar o mapa.')
 if(a.version!==(s.paintVersion||0))throw Error('O mapa mudou. Confira a cena antes de editar.')
 const e=s.ext,history=s.paintHistory??={undo:[],redo:[]},C=e.cols||18,R=e.rows||12
 const current=()=>structuredClone({tiles:e.tiles||[],blocks:e.blocks||[]})
 const before=current()
 if(['undo','redo'].includes(a.op)){
 const target=history[a.op].at(-1)
 if(!target)throw Error('Nenhuma alteração disponível.')
 if(target.blocks.some(b=>b.type==='wall'&&!before.blocks.some(x=>x.cell===b.cell&&x.type==='wall')&&s.party.some(t=>t.x+C*t.y===b.cell)))throw Error('Mova a peça antes de restaurar a parede.')
 history[a.op].pop()
 history[a.op==='undo'?'redo':'undo'].push(before)
 Object.assign(e,target)
 }else{
 const {layer,kind,from,to}=a
 if(!Object.hasOwn(choices,layer)||!(kind==='erase'||Object.hasOwn(choices[layer],kind))||![from,to].every(x=>Number.isInteger(x)&&x>=0&&x<C*R))throw Error('Seleção inválida.')
 const cells=new Set()
 for(let y=Math.floor(Math.min(from,to)/C);y<=Math.floor(Math.max(from,to)/C);y++)
 for(let x=Math.min(from%C,to%C);x<=Math.max(from%C,to%C);x++)cells.add(x+C*y)
 if(layer==='walls'){
 if(kind==='wall'&&s.party.some(t=>cells.has(t.x+C*t.y)))throw Error('Retire as peças antes de criar paredes nessas casas.')
 const doors=new Set(before.blocks.filter(b=>b.type!=='wall').map(b=>b.cell))
 e.blocks=before.blocks.filter(b=>b.type!=='wall'||!cells.has(b.cell))
 if(kind==='wall')for(const cell of cells)if(!doors.has(cell))e.blocks.push({cell,type:'wall'})
 }else{
 e.tiles=before.tiles.filter(t=>t.layer!==layer||!cells.has(t.cell))
 if(kind!=='erase')for(const cell of cells)e.tiles.push({cell,kind,layer})
 }
 if(JSON.stringify(before)===JSON.stringify(current()))return
 history.undo.push(before);history.undo=history.undo.slice(-15);history.redo=[]
 }
 s.paintVersion=(s.paintVersion||0)+1
 }
 return {choices,names,apply,reset}
})()
if(typeof module!=='undefined')module.exports=Layers
