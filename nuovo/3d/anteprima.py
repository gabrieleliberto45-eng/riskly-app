"""Anteprima privata del sito (senza accesso, pagamenti e invii). Uso: python3 anteprima.py cartella_uscita"""
import re,sys,os,shutil,glob
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../riskly'); O=sys.argv[1]; NOTTE='notte' in sys.argv; os.makedirs(O,exist_ok=True)
s=open(R+'/index.html',encoding='utf8').read()
stili=''.join(re.findall(r'<style[^>]*>.*?</style>',s[:s.index('</head>')],re.S))
nav=s[s.index('<nav class="z">'):s.index('<div class="z">')]
seg=re.split(r'(?=<div class="page[^"]*" id=")',s[s.index('<div class="z">'):s.index('<div class="cta">\n  <div class="wrap">\n    <h2>Il rischio si gestisce')])
tieni=('home','ecosistema','bot','journal','metodo','faq','corso')
corpo=seg[0]+''.join(x for x in seg[1:] if re.match(r'<div class="page[^"]*" id="(\w+)"',x).group(1) in tieni)
fine=s[s.index('<div class="cta">\n  <div class="wrap">\n    <h2>Il rischio si gestisce'):s.index('</footer>')+9]
corpo=re.sub(r'<script.*?</script>','',corpo,flags=re.S); corpo=re.sub(r'<video.*?</video>',lambda m:'<img src="%s" alt="" style="width:100%%;height:auto">'%re.search(r'poster="([^"]+)"',m.group(0)).group(1) if 'poster=' in m.group(0) else '',corpo,flags=re.S)
rx=[b for b in re.findall(r'<script>(.*?)</script>',s,re.S) if "getElementById('rxRot'); if(!rot)" in b][0]
corpo=re.sub(r'href="/software/[\w-]+"','href="#" onclick="go(\'bot\');return false"',corpo)
css=''.join(open(f'{R}/{f}.css',encoding='utf8').read()+'\n' for f in ('serio','paletta','grafica','tredi'))
js=open(R+'/js/tredi.js',encoding='utf8').read().replace("'/js/mondo3d.js?v=1'","'mondo3d.js'")
h=f'''<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>Riskly in 3D, anteprima</title>
<meta name="claude:search" content="Anteprima della nuova versione 3D del sito Riskly: scorrendo la home la camera attraversa un mondo di candele e modelli 3D, uno per ogni software. Accesso, pagamenti e invii sono spenti.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>{open(R+'/fonts.css',encoding='utf8').read()}</style>{stili}<style>{css}
.rv,.rivela{{opacity:1!important;transform:none!important;filter:none!important}}#striscia{{display:none}}
#avv{{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:99;background:#12263F;color:#fff;padding:12px 18px;border-radius:10px;font:500 15px/1.4 'Instrument Sans',sans-serif;max-width:88vw;text-align:center}}</style></head><body>
{nav}{corpo}{fine}<div id="avv" role="status" hidden></div>
<script>
var T;function avv(t){{var a=document.getElementById('avv');a.textContent=t;a.hidden=false;clearTimeout(T);T=setTimeout(function(){{a.hidden=true}},2600)}}
function go(id){{var p=document.getElementById(id);if(!p||!p.classList.contains('page')){{avv('Questa pagina non è nell\\'anteprima.');return}}document.querySelectorAll('.page').forEach(function(x){{x.classList.toggle('on',x===p)}});document.body.classList.toggle('fuori-home',id!=='home');document.querySelectorAll('.tabs button').forEach(function(b){{b.classList.toggle('on',(b.getAttribute('onclick')||'').indexOf("'"+id+"'")>0)}});document.documentElement.style.scrollBehavior='auto';scrollTo(0,0)}}
function vaiA(p,s){{go(p);setTimeout(function(){{var x=document.getElementById(s);if(x)x.scrollIntoView({{behavior:'smooth'}})}},120)}}
function spento(){{avv('Nell\\'anteprima accesso, acquisti e invii sono spenti.');return false}}
document.addEventListener('click',function(e){{var a=e.target.closest('[onclick]');if(!a)return;var f=(a.getAttribute('onclick').match(/^\\s*(?:const |return )?([\\w$]+)\\(/)||[])[1];if(f&&typeof window[f]!=='function'){{e.preventDefault();e.stopImmediatePropagation();spento()}}}},true);
document.addEventListener('submit',function(e){{e.preventDefault();e.stopImmediatePropagation();spento()}},true);
</script><script>{rx}</script><script>{js}</script></body></html>'''
h=re.sub(r'(["\'(])/(img|fonts)/',r'\1\2/',h)
if NOTTE: h=h.replace('<html lang="it">','<html lang="it" class="notte">',1).replace('Riskly in 3D, anteprima','Riskly in 3D, notte')
open(O+'/index.html','w',encoding='utf8').write(h)
shutil.copy(R+'/js/mondo3d.js',O)
for k in sorted(set(re.findall(r'(?:img|fonts)/[\w.-]+\.(?:webp|jpg|png|woff2|svg)',h))):
    if os.path.exists(f'{R}/{k}'): os.makedirs(os.path.dirname(f'{O}/{k}'),exist_ok=True); shutil.copy(f'{R}/{k}',f'{O}/{k}')
    else: print('manca',k)
for r,_,f in os.walk(O):
    for x in f: print(os.path.relpath(os.path.join(r,x),O),os.path.getsize(os.path.join(r,x)))
