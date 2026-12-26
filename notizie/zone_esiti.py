# "Come sono andate le zone" (Gabriele, 22/12): ogni sabato, quante zone blu pubblicate nel Setup XAU sono state toccate e come ha reagito il prezzo, comprese quelle che non hanno funzionato.
# uso: python3 notizie/zone_esiti.py [AAAA-MM-GG lunedì]   (predefinito: la settimana in corso)  → stampa JSON e le righe pronte per il corpo.
# Regole, uguali per tutte e scritte anche nell'articolo:
#  - una zona vale dalla pubblicazione del Setup alle 22:00 italiane dello stesso giorno (quella della domenica fino al Setup del lunedì);
#  - TOCCATA = una candela a 5 minuti entra nella zona; conta il primo tocco;
#  - HA REAGITO = dal bordo da cui è entrato, il prezzo si allontana di almeno 10 $ (100 pip) prima di chiudere una candela oltre il bordo opposto;
#  - SUPERATA = chiude oltre il bordo opposto prima di quel movimento; altrimenti "senza esito".
import datetime as dt, json, os, re, sys, urllib.request
from zoneinfo import ZoneInfo
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from setup_testo import db, p, n, GIORNI, lista, hm
IT = ZoneInfo('Europe/Rome'); SOGLIA = 10; BUCHI = []

def zone(corpo):
    """zone blu dal paragrafo del Setup: intervalli larghi 4–7 $ (50–60 pip)"""
    out = []
    for par in corpo:
        if re.search(r'rettangol[oi] blu|zon[ae] di (?:particolare )?attenzione', par) and not par.startswith('GRAFICO|') and 'pip' in par:
            for a, b in re.findall(r'(\d\.\d{3}(?:,\d)?)\s*[–-]\s*(\d\.\d{3}(?:,\d)?)', par):
                a, b = (float(x.replace('.', '').replace(',', '.')) for x in (a, b))
                if 4 <= b - a <= 7 and (a, b) not in out: out.append((a, b))
            break
    return out

def candele(spot=False):
    if spot:                                                              # Setup dal 27/12: zone su XAUUSD
        import oro_dati as OD
        return [dict(t=dt.datetime.fromtimestamp(b['t'], IT), h=b['h'], l=b['l'], c=b['c']) for b in OD.spot('5m')]
    u = 'https://query1.finance.yahoo.com/v8/finance/chart/GC=F?interval=5m&range=1mo'
    r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60))['chart']['result'][0]; q = r['indicators']['quote'][0]
    F = [dict(t=dt.datetime.fromtimestamp(t, IT), h=h, l=l, c=c) for t, h, l, c in zip(r['timestamp'], q['high'], q['low'], q['close']) if None not in (h, l, c)]
    # buchi nelle candele di Yahoo (24/12: ferme dalle 5:45 alle 15:30): si riempiono con XAUUSD più la differenza media di quel giorno, altrimenti un tocco nel buco andrebbe perso
    try:
        import oro_dati as OD, statistics
        S = {x['t']: x for x in candele(True)}; F0 = {x['t']: x for x in F}; dif = {}
        for t, x in F0.items():
            if t in S: dif.setdefault((t + dt.timedelta(hours=1)).date(), []).append(x['c'] - S[t]['c'])
        for t, x in S.items():
            d = dif.get((t + dt.timedelta(hours=1)).date())
            if t not in F0 and d and len(d) > 20 and F[0]['t'] < t < F[-1]['t'] and not any(t + dt.timedelta(minutes=k) in F0 for k in (-10, -5, 5, 10)):
                m = statistics.median(d); F0[t] = dict(t=t, h=x['h'] + m, l=x['l'] + m, c=x['c'] + m); BUCHI.append(t)
        F = [F0[t] for t in sorted(F0)]
    except Exception as ex: print('attenzione: buchi non riempiti:', ex, file=sys.stderr)
    return F

def esito(B, a, b, da, fino):
    prima = [x for x in B if x['t'] < da]; W = [x for x in B if da <= x['t'] < fino]
    if not W or not prima: return dict(esito='senza dati')
    c0 = prima[-1]['c']
    for i, x in enumerate(W):
        if x['l'] <= b and x['h'] >= a:
            alto = (W[i - 1]['c'] if i else c0) > (a + b) / 2            # arrivava dall'alto: la zona lavora da supporto
            best = 0
            for y in W[i:]:
                if (y['c'] < a) if alto else (y['c'] > b): return dict(esito='superata', quando=x['t'], lato='dall\'alto' if alto else 'dal basso', dollari=round(best, 1))
                if y is not x: best = max(best, y['h'] - b if alto else a - y['l'])
                if best >= SOGLIA:
                    for z in W[W.index(y):]:                               # quanto si è allontanato in tutto prima di tornare nella zona
                        if (z['l'] <= b) if alto else (z['h'] >= a):
                            if z is not y: break
                        best = max(best, z['h'] - b if alto else a - z['l'])
                    return dict(esito='ha reagito', quando=x['t'], lato='dall\'alto' if alto else 'dal basso', dollari=round(best, 1))
            return dict(esito='senza esito', quando=x['t'], lato='dall\'alto' if alto else 'dal basso', dollari=round(best, 1))
    return dict(esito='non toccata')

if __name__ == '__main__':
    oggi = dt.datetime.now(IT).date(); lun = dt.date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else oggi - dt.timedelta(days=oggi.weekday())
    art = db(f"select id, data, creato, corpo from notizie where categoria='setup' and data between '{lun - dt.timedelta(days=1)}' and '{lun + dt.timedelta(days=4)}' order by data")
    R = []; serie = {}                                                    # ogni Setup si verifica sullo stesso prezzo con cui è stato scritto
    for k, x in enumerate(art):
        d = dt.date.fromisoformat(x['data']); da = dt.datetime.fromisoformat(x['creato'].replace(' ', 'T').replace('Z', '+00:00')[:19] + '+00:00').astimezone(IT)
        fino = dt.datetime.combine(d, dt.time(22), IT)
        if d.weekday() == 6: fino = dt.datetime.combine(d + dt.timedelta(days=1), dt.time(10, 50), IT)
        if dt.datetime.now(IT) < fino: continue
        sp = any('oro spot (XAUUSD)' in y for y in x['corpo'])
        if sp not in serie: serie[sp] = candele(sp)
        B = serie[sp]
        for a, b in sorted(zone(x['corpo']), reverse=True): R.append(dict(giorno=d, a=a, b=b, **esito(B, a, b, da, fino)))
    c = {k: [r for r in R if r['esito'] == k] for k in ('ha reagito', 'superata', 'senza esito', 'non toccata')}
    tocc = len(R) - len(c['non toccata']) - sum(r['esito'] == 'senza dati' for r in R)
    def f(r):
        s = f"{GIORNI[r['giorno'].weekday()]} {p(r['a'])}–{p(r['b'])} $"
        if r['esito'] == 'non toccata': return s
        q = hm(r['quando'])
        return s + (f" (toccata alle {q} {r['lato']}, poi {n(r['dollari'], 0)} $ di allontanamento)" if r['esito'] == 'ha reagito' else f" (toccata alle {q} {r['lato']}" + ('' if r['esito'] == 'superata' else f", massimo {n(r['dollari'], 0)} $ di allontanamento") + ')')
    modi = (('ha reagito', 'nessuna ha reagito', 'una ha reagito', '{} hanno reagito'), ('superata', '', 'una è stata superata', '{} sono state superate'), ('senza esito', '', 'una è rimasta senza un esito chiaro', '{} sono rimaste senza un esito chiaro'), ('non toccata', '', 'una non è stata raggiunta', '{} non sono state raggiunte'))
    conta = lista([t for t in ((z, u, m.format(len(c[k])))[min(len(c[k]), 2)] for k, z, u, m in modi) if t])
    if not R: print(json.dumps(dict(zone=[], righe_corpo=[]))); raise SystemExit
    righe = ['COME SONO ANDATE LE ZONE', f"Questa settimana il Setup XAU ha segnalato **{len(R)} zone blu**: il prezzo ne ha toccate **{tocc}**; {conta}. "
             "Contiamo una reazione quando, dopo il primo tocco, il prezzo si allontana di almeno 10 $ (100 pip) prima di chiudere una candela da 5 minuti oltre la zona; ogni zona vale dall'uscita del Setup alle 22:00."]
    d = [t + ': ' + '; '.join(f(r) for r in c[k]) + '.' for k, t in (('ha reagito', 'Hanno reagito'), ('superata', 'Superate'), ('senza esito', 'Senza esito chiaro'), ('non toccata', 'Non raggiunte')) if c[k]]
    righe += d + ['Una settimana di zone è un campione piccolo: serve a capire come si comporta il prezzo su quei livelli, non a prevedere la prossima reazione.']
    print(json.dumps(dict(zone=[dict(r, giorno=str(r['giorno']), quando=str(r.get('quando', ''))) for r in R], righe_corpo=righe), ensure_ascii=False, indent=1))
