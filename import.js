const systems={'5e':'5e · 2014','2024':'D&D 5.5e · 2024','4e':'4ª edição','3.5':'3.5','3e':'3ª edição','2e':'AD&D 2ª edição','1e':'AD&D 1ª edição','OD&D':'Original · 1974','Basic':'Basic · Holmes','BX':'Basic / Expert','BECMI':'BECMI','RC':'Rules Cyclopedia','custom':'Outra variante'}
for(const select of [creationSystem,system,edition,inEdition])for(const [id,label] of Object.entries(systems))select.add(new Option(label,id))
creationSystem.value='5e';system.onchange=()=>{if(confirm('Alterar a edição padrão? As fichas existentes manterão a própria edição.'))sync({action:'edition',edition:system.value});else system.value=state.edition}
const modern=()=>['5e','2024'].includes(edition.value)
vals.edition=edition
const sourceId=document.createElement('input');sourceId.type='hidden';vals.sourceId=sourceId
const classic=group('Valores da edição',true)
list(classic,'THAC0 / TAC0|Bônus base de ataque|Fortitude|Reflexos|Vontade|Defesa de Fortitude|Defesa de Reflexos|Defesa de Vontade|Pulsos de cura|Poderes e recursos|Salvamentos por categoria|Perícias e talentos','legacy','area')
const sourceText=group('Texto e campos adicionais')
for(let i=0;i<4;i++){const el=field(sourceText,'original'+i,'Parte '+(i+1),'area');el.maxLength=4000}
function configureSheet(){
 const m=modern(),four=edition.value==='4e',third=['3e','3.5'].includes(edition.value)
 classic.parentElement.hidden=m;derived.hidden=checks.parentElement.hidden=m===false
 stats.parentElement.querySelector('summary').textContent=m?'Atributos e salvaguardas':'Atributos'
 for(const t of tests){t.b.hidden=!m;t.el.parentElement.hidden=!m&&t.kind==='save';if(t.kind==='attr'){t.el.max=m?30:999;t.el.min=m?1:0}}
 for(let i=0;i<12;i++)vals['legacy'+i].parentElement.hidden=i===0?four||third:i<=4?!third:i<=9?!four:false
 for(let i=0;i<4;i++)vals['original'+i].parentElement.hidden=i>0&&!vals['original'+i].value
 compute()
}
edition.onchange=configureSheet
function normalizeText(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function slug(v){return normalizeText(v).replace(/[^a-z0-9]/g,'')}
let ocrScore=null
pasteSheet.addEventListener('input',()=>{ocrScore=null})
function parseSheet(raw){
 const warnings=[]
 if(ocrScore!==null)warnings.push('Texto reconhecido por OCR · confiança média '+ocrScore+'%. Confira os números no original.')

 raw=raw.trim()
 if(!raw)throw Error('Escolha um arquivo ou cole o conteúdo da ficha.')
 const flat=new Map(),fields={}
 function put(k,v){if(v!=null&&String(v).trim()&&!flat.has(slug(k)))flat.set(slug(k),String(v).trim())}
 function flatten(x,path='',depth=0){
 if(depth>12||!x||typeof x!=='object')return
 for(const [k,v] of Object.entries(x)){
 if(typeof v==='object'){flatten(v,path+k,depth+1);continue}
 put(path+k,v);put(k,v)
 }}
 let root
 if(/^[\[{]/.test(raw)){
 root=JSON.parse(raw);if(Array.isArray(root)){if(root.length!==1)throw Error('Importe uma ficha por vez.');root=root[0]}
 if(!root||typeof root!=='object')throw Error('Selecione uma ficha por vez.')
 root=root.character||root.personagem||root.ficha||root
 flatten(root)
 const extra=Object.keys(root.fields||{}).filter(k=>!Object.hasOwn(vals,k))
 if(extra.length)warnings.push('Campos sem correspondência · '+extra.slice(0,15).join(', ')+(extra.length>15?'…':''))
 if(root.fields&&typeof root.fields==='object')for(const [key,value] of Object.entries(root.fields)){
 if(!Object.hasOwn(vals,key))continue
 if(value!=null&&!['string','number'].includes(typeof value))warnings.push('Formato não convertido · '+key)
 if(String(value).length>(key==='portrait'?32000:4000))warnings.push('Ultrapassa o limite de armazenamento · '+key)
 }
 if(root.fields)for(const k of Object.keys(vals))if(typeof root.fields[k]==='string'||typeof root.fields[k]==='number')fields[k]=String(root.fields[k])
 }else if(raw.startsWith('<')){
 const doc=new DOMParser().parseFromString(raw,'application/xml')
 if(doc.querySelector('parsererror'))throw Error('XML inválido. Tente colar o texto da ficha.')
 for(const el of doc.querySelectorAll('*')){
 if(!el.children.length)put(el.getAttribute('name')||el.tagName,el.getAttribute('value')||el.textContent)
 for(const attr of el.attributes)put(attr.name,attr.value)
 }}
 for(const line of raw.split(/[\n;|]+/)){
 const pair=line.trim().match(/^([^:=]{1,45})\s*[:=]\s*(.+)$/)
 if(pair)put(pair[1],pair[2])
 }
 const text=normalizeText(raw)
 function find(keys){for(const k of keys.split('|'))if(flat.has(slug(k)))return flat.get(slug(k))}
 function number(keys){
 const direct=find(keys)?.match(/-?\d+/)?.[0]
 if(direct!=null)return direct
 return text.match(new RegExp('(?:^|[^a-z])(?:'+keys+')(?:\\s*[:=]?\\s*)(-?\\d+)','i'))?.[1]
 }
 function use(k,s){if(s!=null)fields[k]=s}
 use('level',number('nivel|level|characterlevel'))
 use('bio0',find('especie|raca|race|species'));use('bio1',find('antecedente|background'))
 use('bio4',number('systemattributeshpmax|pvmax|hpmax|maxhp|pv maximos|hitpointsmax|attributeshpmax')||text.match(/(?:pv|hp)\s*[:=]?\s*\d+\s*\/\s*(\d+)/)?.[1])
 use('bio5',number('pvtemp|hptemp|temphp'));use('story0',find('inventory|inventario|equipment|equipamento'))
 ;['for|str|forca|strength','des|dex|destreza|dexterity','con|constituicao|constitution','int|inteligencia|intelligence','sab|wis|sabedoria|wisdom','car|cha|carisma|charisma'].forEach((keys,i)=>{
 const ab=['str','dex','con','int','wis','cha'][i],v=root?.system?.abilities?.[ab]?.value??root?.abilities?.[ab]?.value??number(keys)
 if(v!=null)use('a'+i,String(v))
 })
 ;['thaco|taco|thac0|tac0','bab|bba','fortitude|fort','reflexos|reflex','vontade|will'].forEach((keys,i)=>use('legacy'+(inEdition.value==='4e'&&i>=2?i+3:i),number(keys)))
 const imported=fields.edition||find('edition|edicao')
 fields.edition=/^(?:d&d\s*)?5[.,]5e?$/i.test(String(imported).trim())?'2024':Object.hasOwn(systems,imported)?imported:inEdition.value
 if(/^(?:d&d\s*)?3[.,]5e?$/i.test(String(imported).trim()))fields.edition='3.5'
 if(/^(?:d&d\s*)?5e?\s*(?:\(2014\))?$/i.test(String(imported).trim()))fields.edition='5e'
 if(!imported||(!Object.hasOwn(systems,imported)&&! /^(?:d&d\s*)?(?:3[.,]5|5[.,]5|5)e?$/i.test(String(imported).trim())))warnings.push('Confira a edição. A identificação automática pode estar incompleta.')
 if(fields.edition!==inEdition.value)warnings.push('A edição encontrada difere da selecionada. As regras não foram convertidas.')
 const name=find('nomepersonagem|charactername|charactername2|nome|name|personagem')||raw.match(/^(?:nome(?: do personagem)?|character name)\s+([^\n]+)/im)?.[1]||''
 const role=find('classe|class|role|classlevel|classe e nivel')||''
 const hp=number('pvatuais|hpcurrent|currenthp|attributeshpvalue|systemattributeshpvalue|hp|pv|hit_points|pontos de vida')
 const ac=number('ac|ca|armorclass|classe de armadura|systemattributesacvalue')
 if(root?.format!=='darkus-v1'){
 for(let i=0;i<4;i++)fields['original'+i]=raw.slice(i*4000,i*4000+4000)
 if(raw.length>16000&&!confirm('O texto adicional ultrapassa 16.000 caracteres. Manter apenas os primeiros 16.000 na ficha?'))return
 }
 if(!name&&!role&&hp==null&&ac==null&&!fields.a0&&!confirm('Nenhum campo principal reconhecido. Abrir para preenchimento manual com o texto anexado?'))return
 const missing=[['Nome',name],['Classe',role],['PV',hp],['CA',ac],['Nível',fields.level],...attrs.map((k,i)=>[k,fields['a'+i]])].filter(([,v])=>v==null||v==='').map(([k])=>k)
 if(missing.length)warnings.push('Não identificados · '+missing.join(', '))
 if(name.length>32||role.length>32||(find('notes|notas|anotacoes')||'').length>3000)warnings.push('Nome, classe ou anotações excedem o tamanho permitido e serão abreviados.')
 if(root?.format!=='darkus-v1')warnings.push('Origem externa. Revise talentos, inventário, magias e efeitos que podem ficar somente no texto original.')
 if(raw.length>16000&&root?.format!=='darkus-v1')warnings.push('Texto original limitado aos primeiros 16.000 caracteres.')
 for(const [i,key] of attrs.entries())if(fields['a'+i]!=null&&(!Number.isInteger(+fields['a'+i])||+fields['a'+i]<1||+fields['a'+i]>30))warnings.push('Confira '+key+' · '+fields['a'+i])
 return {warnings,name:name.slice(0,32),role:role.slice(0,32),hp:hp??'',ac:ac??'',init:number('iniciativa|init|initiative')??0,notes:(find('notes|notas|anotacoes')||'').slice(0,3000),fields,npc:root?.npc===true}
}
exportBtn.onclick=()=>{
 const data={format:'darkus-v1',...Object.fromEntries(new FormData(sheet)),npc:isNpc.checked,fields:Object.fromEntries(Object.entries(vals).map(([k,v])=>[k,v.value]))}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=(slug(data.name)||'ficha')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
importBtn.onclick=()=>{inEdition.value=state.edition;intake.showModal()}
review.onclick=()=>{
 try{
 const c=parseSheet(pasteSheet.value)
 if(!c)return
 const {d,body}=ui.dialog('Revisar importação')
 ui.el(body,'h3',c.name||'Sem nome')
 ui.desc(body,[systems[c.fields.edition],c.role,'Nível '+(c.fields.level||'—'),'PV '+(c.hp||'—')+' / '+(c.fields.bio4||'—'),'CA '+(c.ac||'—')].join(' · '))
 ui.desc(body,attrs.map((k,i)=>k+' '+(c.fields['a'+i]||'—')).join(' · '))
 ui.el(body,'h3',c.warnings.length?'Pontos para conferir':'Campos principais identificados')
 for(const warning of c.warnings)ui.desc(body,warning)
 ui.desc(body,'Abrir a ficha permite corrigir os dados antes de salvar.')
 button(body,'Voltar ao original',()=>d.close())
 button(body,'Abrir para editar',()=>{d.close();intake.close();edit(c,heroes.open)}).className='gold'
 }catch(e){progress.textContent=e.message}
}
async function openPdf(file){
 const pdf=await import('/pdf.mjs');pdf.GlobalWorkerOptions.workerSrc='/pdf.worker.mjs'
 return pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise
}
async function pageText(page){
 const items=(await page.getTextContent()).items
 return items.map(i=>i.str+(i.hasEOL?'\n':' ')).join('')
}
async function ocr(file){
 if(!window.Tesseract)await new Promise((ok,no)=>{const script=document.createElement('script');script.src='/ocr.js';script.onload=ok;script.onerror=no;document.head.append(script)})
 const worker=await Tesseract.createWorker(['por','eng'],1,{workerPath:location.origin+'/worker.min.js',corePath:location.origin+'/tesseract-core-lstm.wasm.js',langPath:location.origin,logger:m=>{progress.textContent='Reconhecimento local · '+Math.round((m.progress||0)*100)+'%'}})
 try{const result=(await worker.recognize(file)).data;ocrScore=Math.round(result.confidence);return result.text}finally{await worker.terminate()}
}
async function loadSheet(force){
 const f=sourceFile.files[0];if(!f)return;ocrScore=null
 review.disabled=sourceFile.disabled=rescan.disabled=true;pasteSheet.value='';progress.textContent='Lendo arquivo…'
 try{
 if(f.size>32*1024*1024)throw Error('Use uma ficha de até 32 MB.')
 let raw=''
 if(/\.pdf$/i.test(f.name)){
 const pdf=await openPdf(f)
 try{
 if(!force){
 const form=await pdf.getFieldObjects()
 for(const [key,arr] of Object.entries(form||{}))if(arr[0].value!=null&&arr[0].value!=='')raw+=key+': '+arr[0].value+'\n'
 for(let n=1;n<=Math.min(10,pdf.numPages);n++)raw+=await pageText(await pdf.getPage(n))+'\n'
 }
 if(force||raw.trim().length<30){
 const page=await pdf.getPage(+pageNum.value),canvas=document.createElement('canvas'),size=page.getViewport({scale:1}),viewport=page.getViewport({scale:2200/Math.max(size.width,size.height)})
 canvas.width=viewport.width;canvas.height=viewport.height
 await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
 raw=await ocr(canvas)
 }
 }finally{await pdf.destroy()}
 }else if(/^image\//.test(f.type)||force)raw=await ocr(f)
 else raw=await f.text()
 pasteSheet.value=raw;progress.textContent='Leitura concluída. Confira nomes e números. PDF com texto lê até 10 páginas, OCR lê uma página por vez.'
 }catch(e){progress.textContent='Falha na leitura. '+e.message+' Tente uma captura ou cole o texto.'}
 finally{review.disabled=sourceFile.disabled=rescan.disabled=false}
}
sourceFile.onchange=()=>loadSheet(false);rescan.onclick=()=>loadSheet(true)


