'use strict'
// Uma única cena é reutilizada para gerar os ícones da grade.
const Figurines=(()=>{
 let engine
 const cache=new Map()
 async function setup(){
 const T=await import('/three.js')
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.setSize(160,160)
 const camera=new T.OrthographicCamera(-1.6,1.6,1.6,-1.6,.1,30)
 camera.position.set(2,3.6,6);camera.lookAt(0,1.2,0)
 const scene=new T.Scene(),key=new T.DirectionalLight(0xffedc4,3),rim=new T.DirectionalLight(0x91beff,4)
 key.position.set(-4,6,3);rim.position.set(1,3,-5)
 scene.add(key,rim,new T.HemisphereLight(0xffffff,0x7385ae,1.5))
 const gold=new T.MeshStandardMaterial({color:0xf7bc65,metalness:.48,roughness:.32})
 const dark=new T.MeshStandardMaterial({color:0x182638,roughness:.52})
 const coat=new T.MeshStandardMaterial({roughness:.64,flatShading:true})
 function put(shape,mat,x,y,z){
 const m=new T.Mesh(shape,mat);m.position.set(x,y,z);scene.add(m);return m
 }
 put(new T.CylinderGeometry(1,1.05,.19,32),dark,0,0,0)
 put(new T.CylinderGeometry(.94,.98,.09,32),gold,0,.13,0)
 put(new T.CylinderGeometry(.9,.9,.07,32),coat,0,.21,0)
 put(new T.CylinderGeometry(.32,.72,1.23,10),coat,0,.86,0)
 put(new T.CylinderGeometry(.39,.42,.12,12),gold,0,1.28,0)
 put(new T.SphereGeometry(.5,16,12),dark,0,1.77,0)
 for(const x of [-.14,.14])put(new T.SphereGeometry(.055,8,6),gold,x+.1,1.79,.46)
 const hat=put(new T.ConeGeometry(.67,.88,12),coat,0,2.38,0)
 const brim=put(new T.CylinderGeometry(.79,.81,.08,16),gold,0,1.99,0)
 const crown=put(new T.CylinderGeometry(.51,.51,.22,10),gold,0,2.07,0)
 const gem=put(new T.OctahedronGeometry(.19),coat,.15,2.08,.49)
 return (style,color)=>{
 coat.color.set(color)
 hat.visible=brim.visible=style==='Mago 3D'
 crown.visible=gem.visible=!hat.visible
 renderer.render(scene,camera)
 return renderer.domElement.toDataURL()
 }
 }
 function apply(el,c){
 const style=(c.fields||c).tokenStyle
 if(!['Mago 3D','Monarca 3D'].includes(style))return
 const raw=(c.fields||c).frameColor
 const color=/^#[0-9a-f]{6}$/i.test(raw)?raw:'#3867a6'
 const key=style+color
 if(!cache.has(key)){
 if(cache.size>=64)cache.delete(cache.keys().next().value)
 engine??=setup()
 cache.set(key,engine.then(render=>render(style,color)).catch(()=>null))
 }
 cache.get(key).then(url=>{
 if(!url||!el.isConnected)return
 el.classList.add('figurine')
 el.style.backgroundImage='url('+url+')'
 el.style.backgroundSize='contain'
 el.style.color='transparent'
 el.setAttribute('aria-label',c.name)
 })
 }
 return {apply}
})()
