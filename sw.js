'use strict'
// Taverna das Lendas · instalação como aplicativo e consulta das fichas sem internet.
// Arquivos do site: rede primeiro, cópia guardada quando cair. Estado da mesa (GET /s/...):
// a última versão vista fica guardada para ler as fichas offline. Ações (POST) nunca vêm do cache.
const CACHE='taverna-v1'
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['/']).catch(()=>{})))})
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==location.origin)return
 if(r.headers.get('x-view')==='tv')return
 e.respondWith(fetch(r).then(res=>{
 if(res.ok&&!u.pathname.startsWith('/acervo/'))caches.open(CACHE).then(c=>c.put(r,res.clone()))
 return res.clone()
 }).catch(()=>caches.match(r).then(hit=>hit||new Response(JSON.stringify({error:'Sem conexão. Mostrando a última versão guardada.'}),{status:503,headers:{'Content-Type':'application/json'}}))))
})
