# Prezzi dell'oro per il Setup XAU (Gabriele, 24/12: il suo grafico è un CFD che segue XAUUSD; la differenza col future cambia ogni giorno, quindi i livelli si calcolano direttamente su XAUUSD).
# Fonte: indice XAU-USD di OKX (media di più fonti spot, gratuito, senza chiave, candele fino a 1 minuto; verificato con Dukascopy e OANDA il 24/12). L'indice gira anche nel fine settimana:
# si tengono solo gli orari in cui il mercato dell'oro è aperto. Non ha i volumi: con lo spot niente VWAP.
# Se OKX non risponde o è fermo si passa al future (GC=F, Yahoo) e l'articolo lo dice. ORO_FONTE=spot|future nell'ambiente forza la scelta.
import datetime as dt, json, os, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from zoneinfo import ZoneInfo
NY = ZoneInfo('America/New_York'); CACHE = os.path.join(os.path.expanduser('~'), '.cache', 'riskly-oro')
SEC = {'5m': 300, '15m': 900, '1h': 3600}; GIORNI = {'5m': 9, '15m': 60, '1h': 430}
CHIUSO_TUTTO = {(12, 25), (1, 1)}; VENERDI_SANTO = {'2026-04-03', '2027-03-26', '2028-04-14'}

def aperto(t):
    """mercato dell'oro: da domenica 18:00 a venerdì 17:00 di New York, con pausa 17:00–18:00"""
    x = dt.datetime.fromtimestamp(t, NY); s = (x + dt.timedelta(hours=6)).date()          # s = seduta (comincia alle 18:00 della sera prima)
    if (x.month, x.day) == (12, 24) and (x.hour, x.minute) >= (13, 45): return False          # vigilia di Natale: chiusura anticipata
    return x.hour != 17 and s.weekday() < 5 and (s.month, s.day) not in CHIUSO_TUTTO and str(s) not in VENERDI_SANTO

def _pagina(bar, dopo):
    u = f'https://www.okx.com/api/v5/market/history-index-candles?instId=XAU-USD&bar={bar}&after={dopo}&limit=100'
    for k in range(12):
        try:
            r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=15))
            if r.get('code') == '0': return r['data']
        except Exception: pass
        time.sleep(1)
    raise RuntimeError('OKX non risponde')

def spot(iv):
    """candele XAU/USD (t in secondi UTC); lo storico già scaricato resta in una cache fuori dal repository, si aggiorna solo la coda"""
    os.makedirs(CACHE, exist_ok=True); f = os.path.join(CACHE, iv + '.json'); s = SEC[iv]; ora = int(time.time())
    try: c = {int(k): v for k, v in json.load(open(f)).items()}
    except Exception: c = {}
    inizio = ora - GIORNI[iv] * 86400; da = inizio if not c or min(c) > inizio + 3 * 86400 or max(c) < inizio else max(c) - 2 * s
    if not c or ora - os.path.getmtime(f) > 60:
        fini = [(ora + s - k * 100 * s) * 1000 for k in range((ora + s - da) // (100 * s) + 1)]
        with ThreadPoolExecutor(4) as ex:
            for r in ex.map(lambda a: _pagina({'1h': '1H'}.get(iv, iv), a), fini):
                for x in r: c[int(x[0]) // 1000] = [float(y) for y in x[1:5]]
        c = {k: v for k, v in c.items() if k >= inizio}
        tmp = f'{f}.{os.getpid()}'; json.dump(c, open(tmp, 'w')); os.replace(tmp, f)
    out = [dict(t=t, o=v[0], h=v[1], l=v[2], c=v[3], v=0) for t, v in sorted(c.items()) if aperto(t)]
    if len(out) < 500: raise RuntimeError('storico XAU/USD incompleto')
    return out

def riempi(B, iv):
    """candele del future (t in secondi) con i buchi di Yahoo riempiti da XAUUSD più la differenza mediana di quella seduta (il 24/12 mancavano le candele dalle 6:00 alle 15:30)"""
    if iv not in SEC or len(B) < 2: return B
    try:
        import statistics
        S = {b['t']: b for b in spot(iv)}; g = lambda t: (dt.datetime.fromtimestamp(t, NY) + dt.timedelta(hours=6)).date(); s = SEC[iv]; dif = {}; out = [B[0]]
        for b in B:
            if b['t'] in S: dif.setdefault(g(b['t']), []).append(b['c'] - S[b['t']]['c'])
        for a, b in zip(B, B[1:]):
            if b['t'] - a['t'] > 2 * s + 1800 and g(a['t']) == g(b['t']) and len(dif.get(g(b['t']), [])) >= 4:
                m = statistics.median(dif[g(b['t'])])
                out += [dict(t=t, o=S[t]['o'] + m, h=S[t]['h'] + m, l=S[t]['l'] + m, c=S[t]['c'] + m, v=0) for t in range(a['t'] + s, b['t'], s) if t in S]
            out.append(b)
        return out
    except Exception: return B

def fonte():
    """'spot' o 'future'; la scelta si fa una volta sola e vale anche per gli script lanciati dopo"""
    if os.environ.get('ORO_FONTE') not in ('spot', 'future'):
        try:
            b = spot('5m'); spot('15m'); spot('1h'); ora = time.time()
            os.environ['ORO_FONTE'] = 'future' if aperto(ora) and aperto(ora - 1500) and ora - b[-1]['t'] > 1500 else 'spot'
        except Exception: os.environ['ORO_FONTE'] = 'future'
    return os.environ['ORO_FONTE']

def e_spot(): return fonte() == 'spot'
def nome(): return 'XAUUSD spot' if e_spot() else 'future COMEX'
def dati(det): return f'dati OKX (indice XAU/USD, {det})' if e_spot() else f'dati Yahoo Finance (GC=F, {det})'

def giornaliere():
    """sedute (18:00–17:00 di New York) come (data, o, h, l, c), ricavate dalle candele a 1 ora"""
    out = []
    for b in spot('1h'):
        g = (dt.datetime.fromtimestamp(b['t'], NY) + dt.timedelta(hours=6)).date()
        if out and out[-1][0] == g: x = out[-1]; x[2] = max(x[2], b['h']); x[3] = min(x[3], b['l']); x[4] = b['c']
        else: out.append([g, b['o'], b['h'], b['l'], b['c']])
    return [tuple(x) for x in out[1:]]
