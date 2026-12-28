# Pubblica un articolo già scritto (28/12: gli strumenti in /tmp si perdono quando cambia il contenitore).
# uso: python3 notizie/pubblica.py articolo.json   — il file sta FUORI dal repository; campi: id, categoria, titolo, sommario, corpo, da_guardare, fonti, tabella
# Carica nuovo/news/copertine/ID.jpg, inserisce (parte la notifica) e verifica. La copertina va creata e guardata prima.
import json, os, subprocess, sys, time, urllib.request
QUI = os.path.dirname(os.path.abspath(__file__)); a = json.load(open(sys.argv[1]))
def q(s):
    r = urllib.request.Request('https://api.supabase.com/v1/projects/swlztverwfgdgchgpudt/database/query', data=json.dumps({'query': s}).encode(),
        headers={'Authorization': 'Bearer ' + os.environ['SUPABASE_ACCESS_TOKEN'].replace(' ', ''), 'User-Agent': 'Mozilla/5.0', 'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(r, timeout=60))
assert len({f['url'].split('/')[2] for f in a['fonti']}) >= 3 and sum('investing.com' in f['url'] for f in a['fonti']) <= 1, 'fonti'
assert isinstance(a['tabella'], list) and a['corpo'] and a['da_guardare'], 'campi'
u = subprocess.check_output([sys.executable, os.path.join(QUI, 'carica_copertina.py'), a['id']], text=True).split()[-1]
e = lambda s: "'" + s.replace("'", "''") + "'"; j = lambda o: e(json.dumps(o, ensure_ascii=False)) + '::jsonb'
q(f"insert into public.notizie (id,data,categoria,titolo,sommario,corpo,da_guardare,fonti,tabella,copertina) values ({e(a['id'])},{e(a['id'][:10])},{e(a['categoria'])},{e(a['titolo'])},{e(a['sommario'])},"
  f"{j(a['corpo'])},{j(a['da_guardare'])},{j(a['fonti'])},{j(a['tabella'])},{e(u)}) on conflict (id) do nothing")
time.sleep(4); print(q(f"select id, jsonb_array_length(corpo) parti, avvisato from public.notizie where id={e(a['id'])}"))
