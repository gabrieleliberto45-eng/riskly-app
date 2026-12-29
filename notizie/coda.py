# Aggiunge testo IN CODA a un articolo già uscito (aggiornamento delle 18:00, reazione ai dati): il resto non cambia, nessuna notifica.
# uso: python3 notizie/coda.py ID coda.json   — file FUORI dal repository; campi: corpo, tabella, da_guardare, fonti (liste; il primo elemento del corpo è il titolo della parte)
import json, os, sys, urllib.request
ID, a = sys.argv[1], json.load(open(sys.argv[2])); K = ('corpo', 'tabella', 'da_guardare', 'fonti'); F = ('titolo', 'sommario', 'copertina')
def q(s):
    r = urllib.request.Request('https://api.supabase.com/v1/projects/swlztverwfgdgchgpudt/database/query', data=json.dumps({'query': s}).encode(),
        headers={'Authorization': 'Bearer ' + os.environ['SUPABASE_ACCESS_TOKEN'].replace(' ', ''), 'User-Agent': 'Mozilla/5.0', 'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(r, timeout=60))
leggi = lambda: q(f"select {','.join(F + K)} from public.notizie where id='{ID}'")[0]
P = leggi(); assert a['corpo'][0] not in P['corpo'], 'parte già presente'
a['fonti'] = [f for f in a.get('fonti', []) if f['url'] not in {x['url'] for x in P['fonti']}]
j = lambda o: "'" + json.dumps(o, ensure_ascii=False).replace("'", "''") + "'::jsonb"
q(f"update public.notizie set {', '.join(f'{k}={k}||{j(a.get(k, []))}' for k in K)} where id='{ID}'")
D = leggi(); assert all(D[k] == P[k] for k in F) and all(D[k] == P[k] + a.get(k, []) for k in K), 'ATTENZIONE: il testo del mattino è cambiato'
print('ok, in coda:', {k: (len(P[k]), len(D[k])) for k in K})
