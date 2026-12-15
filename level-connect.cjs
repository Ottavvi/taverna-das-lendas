const fs=require('fs')
function edit(f,changes){
 let s=fs.readFileSync(f,'utf8').replaceAll('\r','')
 for(const [a,b] of changes){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 fs.writeFileSync(f,s)
}
edit('server.cjs',[['const mappings={',"const mappings={'/paths.js':'paths.js',"]])
edit('index.html',[['<script src="/benefits.js">','<script src="/paths.js"></script><script src="/benefits.js">']])
edit('paths.js',[
["const marks=rev&&job==='Clérigo'?[3,6,17]:levels[job].map", "const marks=rev&&job==='Clérigo'?[3,6,17]:levels[job].map"],
["'Ataque terrível · '+(n>=11?2:2)+'d'", "'Ataque terrível · 2d'"],
["' PV temporários para si ou '","' PV temporários para si e '"],
["const bonus=(min,k,v)=>{if(n>=min)b[k]+=v}",""],
["const rev=f.edition==='2024'", "const rev=f.edition==='2024'"]
])
edit('benefits.js',[
["const db=typeof", "const paths=typeof module!=='undefined'?require('./paths'):PathEffects\n const db=typeof"],
["lines.push(label+' · '+(effect.join(' · ')||'efeitos manuais'))",`lines.push(label+(effect.length?' · '+effect.join(' · '):''))
 paths.run(f,r,job,n,path,result,add)`],
["for(const key of choices){",`for(const key of choices){`],
["if(!entry)continue",`if(!entry)continue
 const source=key.startsWith('sub:')?key.split(':')[1]:entry.job
 const classLevel=source?r.classes.find(x=>x.job===source)?.n||0:r.n
 const min=Number(entry.min||1),step=Number(entry.step||0)
 if(classLevel<min){lines.push(key+' · ajuste a partir do nível '+min);continue}
 const scale=Number.isInteger(step)&&step>0?1+Math.floor((classLevel-min)/step):1`],
["result[k]+=entry[k]","result[k]+=entry[k]*scale"],
["add('custom'+key,key,entry.uses,entry.short?entry.uses:0)","add('custom'+key,key,entry.uses*scale,entry.short?entry.uses*scale:0)"],
["lines.push(key+' · ajustes da mesa')","lines.push(key+' · ajustes da mesa × '+scale)"],
["if(key==='Afortunado')",`if(key==='Chef')add('chef','Petiscos',r.prof)
 if(key==='Líder Inspirador')lines.push('Inspiração · '+Math.max(1,r.n+(rev?Math.max(int(4),int(5)):int(5)))+' PV temporários por alvo')
 if(key==='Curandeiro')lines.push(rev?'Cura em combate · dado de vida do alvo + '+r.prof:'Cura · 1d6 + 4 + dados de vida do alvo')
 if(key==='Mestre de Armaduras Pesadas')lines.push('Redução elegível · '+(rev?r.prof:3))
 if(key==='Mestre de Armas Grandes'&&rev)lines.push('Dano adicional elegível · +'+r.prof)
 if(key==='Duelista Defensivo')lines.push('Reação elegível · CA +'+r.prof)
 if(key==='Envenenador')lines.push('Doses · '+r.prof+' · CD '+(8+r.prof+Math.max(int(1),int(3))))
 if(key==='Matador de Magos'&&rev)add('mageSlayer','Defesa mental',1,1)
 if(key==='Durável'&&rev)lines.push('Cura rápida · gastar 1 dado de vida')
 if(key==='Fortitude'&&rev)result.hp+=40
 if(key==='Recuperação'&&rev)add('recover','Recuperação heroica',1)
 if(key==='Precisão em Combate'&&rev)add('accuracy','Precisão em combate',1)
 if(key==='Afortunado')`],
["if(key==='Foco em Perícia'",`if(key==='Reflexos de Combate')lines.push('Oportunidades adicionais · '+Math.max(0,int(1)))
 if(key==='Ataque Poderoso')lines.push('Troca por dano · até '+r.bab+' pontos de ataque')
 if(key==='Especialização em Combate')lines.push('Troca por CA · até '+Math.min(5,r.bab)+' pontos de ataque')
 if(key==='Punho Atordoante')add('stun','Punho atordoante · CD '+(10+Math.floor(r.n/2)+int(4)),Math.floor(r.n/4))
 if(key==='Conjuração em Combate')lines.push('Concentração defensiva +4')
 if(key==='Foco em Perícia'`]
])
edit('catalog-ui.js',[
["const short=ui.input(body",`const source=ui.select(body,'Nível usado no ajuste',[['','Personagem'],...current.classes.map(x=>x.job)],entry.job||'')
 if(key.startsWith('sub:')){source.value=key.split(':')[1];source.disabled=true}
 const min=ui.input(body,'Começa no nível',entry.min||1,'number')
 const step=ui.input(body,'Repetir o bônus a cada quantos níveis? 0 mantém o valor fixo.',entry.step||0,'number')
 min.min=1;step.min=0;min.max=step.max=20
 const short=ui.input(body`],
["if(v.uses&&short.checked)v.short=true",`if(v.uses&&short.checked)v.short=true
 if(!min.reportValidity()||!step.reportValidity())return
 if(Object.keys(v).length){if(+min.value>1)v.min=+min.value;if(+step.value)v.step=+step.value;if(source.value)v.job=source.value}`],
["info.textContent=r.benefits.lines.join(' · ')", "info.style.whiteSpace='pre-line';info.textContent=r.benefits.lines.join('\\n')"]
])
edit('sheet-rules.js',[
["vals.prestigeLevel.value=0","vals.prestigeLevel.value=0"],
["Rules.mod(recent&&vals.auto.value==='on'?recent.stats[v[0]]:+vals['a'+v[0]].value)", "Rules.mod(recent&&vals.auto.value==='on'?recent.stats[v[0]]:+vals['a'+v[0]].value)"]
])
