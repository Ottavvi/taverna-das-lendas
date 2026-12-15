import re,json,pypdf
pdf=pypdf.PdfReader('srd52.pdf')
toc='\n'.join(p.extract_text() for p in pdf.pages[1:4]).split('Blocks\nAboleth')[-1]
toc='Aboleth'+toc
rows=re.findall(r'^(.+?)\s*\.{2,}\s*(\d+)\s*$',toc,re.M)
pages={}
def norm(s):return re.sub('[^a-z0-9]','',s.lower())
entries=[]
for name,n in rows:
 n=int(n)
 if n not in pages:pages[n]=pdf.pages[n-1].extract_text().replace('−','-').splitlines()
 if n<364 and n+1 not in pages:pages[n+1]=pdf.pages[n].extract_text().replace('−','-').splitlines()
 lines=pages[n]+pages.get(n+1,[])[2:10];data=dict(name=name.strip(),page=n,index='rev-'+norm(name))
 for i,l in enumerate(lines):
  if norm(l)!=norm(name):continue
  m=re.search(r'AC\s*(\d+)\s+Initiative\s*([+-]?\d+).*?HP\s+(\d+)', ' '.join(lines[i+1:i+5]),re.I)
  if not m:continue
  stats=re.findall(r'\b(?:str|dex|con|int|wis|cha)\s+(\d+)', ' '.join(lines[i+1:i+11]),re.I)
  if len(stats)!=6:continue
  data.update(ac=int(m[1]),init=int(m[2]),hp=int(m[3]),stats=stats)
  break
 entries.append(data)
print(len(entries),sum('hp' in e for e in entries),[e['name'] for e in entries if 'hp' not in e][:20])
print(entries[:2])
json.dump(entries,open('acervo/Revised.json','w'),ensure_ascii=True)

