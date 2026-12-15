from pathlib import Path
import base64
p=Path('index.html')
s=p.read_text(encoding='utf8')
if '<style id="tema">' in s:s=s.split('<style id="tema">')[0]+s.split('</style><!--tema-->')[-1]
if 'id="fontSize"' not in s:
 s=s.replace('<button id="books">','<button id="fontSize" aria-label="Alternar tamanho do texto" aria-pressed="false" title="Alternar tamanho do texto">Aa</button><button id="books">')
 s=s.replace('<div id="loginBox"><h1>','<div id="loginBox"><div class="crest" aria-hidden="true">'+s[s.index('<svg'):s.index('</svg>')+6]+'</div><h1>')
 s=s.replace('Use uma conta local do Darkus. Escolha uma senha exclusiva para esta rede.','Use sua conta local ou crie uma com uma senha exclusiva para esta rede.')
 s=s.replace('function report(e){','function report(e){if(e.message==="Entre na sua conta")return;')
 s=s.replace('<script>screen(\'login\');',"""<script>
function setReadingSize(large){
 document.documentElement.dataset.size=large?'large':'normal'
 $('fontSize').setAttribute('aria-pressed',String(large))
 try{localStorage.setItem('darkus-font-size',large?'large':'normal')}catch{}
}
try{setReadingSize(localStorage.getItem('darkus-font-size')==='large')}catch{}
$('fontSize').onclick=()=>setReadingSize(document.documentElement.dataset.size!=='large')
screen('login');""")
css=''
for f,name,weights in [('cinzel','Cinzel','400 900'),('source-sans-3','Source Sans 3','200 900')]:
 data=base64.b64encode(Path('fontes/'+f+'.woff2').read_bytes()).decode()
 css+='@font-face{font-family:"'+name+'";src:url(data:font/woff2;base64,'+data+') format("woff2");font-weight:'+weights+';font-display:swap}\n'
s=s.replace('<header>','<style id="tema">'+css+Path('fontes/tema.css').read_text(encoding='utf8')+'</style><!--tema--><header>')
p.write_text(s,encoding='utf8')
