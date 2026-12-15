const assert=require('node:assert/strict'),T=require('three'),simulate=require('./dice-worker')
const geo=Function(require('node:fs').readFileSync(__dirname+'/dice.js','utf8').split('let animation')[0]+';return geometry')()
async function test(){
 const R=(await import('./node_modules/@dimforge/rapier3d-compat/rapier.es.js')).default
 await R.init()
 const tray=Function('geometry',require('node:fs').readFileSync(__dirname+'/physical-tray.js','utf8')+';return PhysicalTray')(geo)
 for(let n=1;n<=100;n++){
 const [tens,units]=tray.expand([{sides:100,n,used:true}])
 assert.equal((tens.n%10)*10+units.n%10||100,n)
 }
 for(const n of [1,7,50]){
 const dice=Array.from({length:n},(_,i)=>{
 const sides=[20,4,6,8,10,12,10][i%7]
 return {sides,n:1+i%sides,shape:geo(sides)}
 })
 const p={dice,seed:'replay',launch:{x:.9,y:.2}}
 const r=simulate(R,T,p)
 assert.deepEqual(simulate(R,T,p),r)
 assert.ok(r.hits.length)
 for(const [i,m] of r.models.entries()){
 assert.equal(m.labels[m.top],dice[i].n)
 assert.equal(new Set(m.labels).size,dice[i].sides)
 for(const frame of r.frames){
 const [x,y,z]=frame[i]
 assert.ok(Math.abs(x)<r.width/2&&Math.abs(y)<r.height/2&&z>0)
 }
 }
 console.log(n,'dados',r.frames.length,'passos',r.hits.length,'impactos')
 }
}
test().catch(e=>{console.error(e.message,e.stack.split('\n')[1]);process.exitCode=1})
