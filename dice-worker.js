'use strict'
// Simulação em passos fixos. Os números são atribuídos antes da reprodução.
function simulateDice(R,T,{dice,seed,launch}){
 let n=2166136261
 for(const ch of seed)n=Math.imul(n^ch.charCodeAt(0),16777619)
 const rand=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
 const count=dice.length,cols=Math.ceil(Math.sqrt(count*1.65)),rows=Math.ceil(count/cols)
 const width=Math.max(11,cols*2.85),height=width*.64
 const world=new R.World({x:0,y:0,z:-32}),events=new R.EventQueue(true)
 world.timestep=1/60
 try{
 const wall=(x,y,z,a,b,c)=>world.createCollider(R.ColliderDesc.cuboid(a,b,c).setTranslation(x,y,z).setRestitution(.32).setFriction(.66))
 wall(0,0,-.5,width,height,.5)
 for(const side of [-1,1]){
 wall(side*(width/2+.5),0,6,.5,height,7)
 wall(0,side*(height/2+.5),6,width,.5,7)
 }
 const shapes=new Map()
 const direction=launch?Math.atan2(launch.y,launch.x):rand()*6.28
 const power=launch?Math.min(13,4+Math.hypot(launch.x,launch.y)*10):8
 const dx=Math.cos(direction),dy=Math.sin(direction)
 const normal=(points,face)=>{
 const [a,b,c]=face.map(i=>new T.Vector3(...points[i]))
 const axis=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
 return axis.dot(a)<0?axis.negate():axis
 }
 const bodies=dice.map((die,i)=>{
 const {v,faces}=die.shape
 if(!shapes.has(die.sides)){
 const radius=Math.max(...v.map(p=>Math.hypot(...p)))
 const points=v.map(p=>p.map(x=>x/radius))
 const normals=faces.map(f=>normal(points,f))
 shapes.set(die.sides,{points,normals,mesh:R.ColliderDesc.convexHull(Float32Array.from(points.flat())).setFriction(.62).setRestitution(.43).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(25)})
 }
 const {mesh}=shapes.get(die.sides)
 const x=(i%cols-(Math.min(cols,count-Math.floor(i/cols)*cols)-1)/2)*2.12
 const y=(Math.floor(i/cols)-(rows-1)/2)*2.12
 const q=new T.Quaternion().setFromEuler(new T.Euler(rand()*6,rand()*6,rand()*6))
 const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x-dx*(width-cols*2.12)*.38,y-dy*(height-rows*2.12)*.38,2+rand()*2).setRotation(q).setLinvel(dx*power-x*.85+rand()*3-1.5,dy*power-y*.85+rand()*3-1.5,rand()*3).setAngvel({x:rand()*24-12,y:rand()*24-12,z:rand()*18-9}).setAngularDamping(.95).setLinearDamping(.32).setCcdEnabled(true))
 world.createCollider(mesh,body)
 return body
 })
 const frames=[],hits=[]
 for(let step=0;step<210;step++){
 world.step(events)
 let force=0
 events.drainContactForceEvents(e=>{force=Math.max(force,e.maxForceMagnitude())})
 if(force>95&&(!hits.length||step-hits.at(-1)[0]>4))hits.push([step,Math.min(1,force/950)])
 frames.push(bodies.map(b=>{
 const p=b.translation(),q=b.rotation()
 return [p.x,p.y,p.z,q.x,q.y,q.z,q.w]
 }))
 if(step>=95&&bodies.every(b=>b.isSleeping()||(b.linvel().length?.()??Math.hypot(...Object.values(b.linvel())))<.04&&Math.hypot(...Object.values(b.angvel()))<.06))break
 }
 const models=dice.map((die,i)=>{
 const {points,normals}=shapes.get(die.sides)
 const q=new T.Quaternion(...frames.at(-1)[i].slice(3))
 const up=normals.map(v=>v.clone().applyQuaternion(q).z)
 const top=up.indexOf(Math.max(...up))
 const labels=up.map((_,j)=>(j-top+die.n-1+up.length)%up.length+1)
 return {points,top,labels}
 })
 return {frames,models,hits,width,height}
 }finally{events.free();world.free()}
}
if(typeof module!=='undefined')module.exports=simulateDice
else{
 const ready=Promise.all([import('./rapier.js'),import('./three.js')]).then(async([mod,T])=>{await mod.default.init();return [mod.default,T]})
 self.onmessage=async e=>{
 try{const [R,T]=await ready;self.postMessage({id:e.data.id,result:simulateDice(R,T,e.data)})}
 catch(err){self.postMessage({id:e.data.id,error:err.message})}
 }
}
