'use strict'
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process')
const file='1234567890123456.json'
if(process.argv[2]==='writer'){
 const vault=require('./archive.cjs')
 const data=JSON.parse(fs.readFileSync(file,'utf8'))
 const rename=fs.renameSync
 fs.renameSync=function(src,dst,...args){
 if(String(dst).endsWith('.gz')&&fs.statSync(src).size>0)process.kill(process.pid,'SIGKILL')
 return rename(src,dst,...args)
 }
 vault.remember(file,data,'Gravação interrompida','gm')
 throw Error('Não atingiu a janela de interrupção')
}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'darkus-interruption-'))
process.chdir(tmp)
const vault=require('./archive.cjs')
const old={title:'Primeira versão',gm:'gm',party:[],log:[]}
const current={...old,title:'Segunda versão'}
fs.writeFileSync(file,JSON.stringify(current))
vault.remember(file,old,'Antes','gm')
const versions=vault.versions(file)
assert.equal(versions.length,1)
const child=spawnSync(process.execPath,[__filename,'writer'],{cwd:tmp,timeout:8000})
assert.ifError(child.error)
assert.ok(child.signal==='SIGKILL'||child.status!==0,child.stderr.toString())
assert.equal(child.stderr.toString(),'')
assert.ok(fs.readdirSync(tmp).some(name=>name.endsWith('.gz.tmp')))
assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),current)
assert.deepEqual(vault.versions(file),versions)
vault.remember(file,current,'Retomada','gm')
assert.equal(vault.versions(file).length,2)
console.log('Histórico preservado após interrupção do processo antes da troca do arquivo.')
