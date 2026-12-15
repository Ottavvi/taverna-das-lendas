'use strict'
// Roda todos os testes (test.cjs e test-*.cjs), um de cada vez, e resume o resultado.
// Uso: npm test            → todos
//      npm test -- mapas   → só os que têm "mapas" no nome
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path')
const root=path.join(__dirname,'..')
const filtro=process.argv[2]||''
const testes=fs.readdirSync(root).filter(f=>/^test(-.+)?\.cjs$/.test(f)&&f.includes(filtro)).sort()
if(!testes.length){console.error('Nenhum teste com "'+filtro+'" no nome.');process.exit(1)}

const falhas=[]
const inicio=Date.now()
for(const t of testes){
 const t0=Date.now()
 const r=spawnSync(process.execPath,[t],{cwd:root,encoding:'utf8',timeout:240000})
 const s=((Date.now()-t0)/1000).toFixed(1)+'s'
 if(r.status===0){console.log('ok     '+t.padEnd(26)+s);continue}
 const motivo=r.error?.code==='ETIMEDOUT'?'passou de 4 minutos':'saiu com código '+r.status
 console.log('FALHOU '+t.padEnd(26)+s+' · '+motivo)
 falhas.push({t,saida:(r.stdout+r.stderr).trim().split('\n').slice(-15).join('\n')})
}
for(const f of falhas)console.log('\n── '+f.t+' ──\n'+f.saida)
console.log('\n'+(testes.length-falhas.length)+' de '+testes.length+' passaram em '+Math.round((Date.now()-inicio)/1000)+'s.')
process.exitCode=falhas.length?1:0
