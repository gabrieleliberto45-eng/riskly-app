# Livelli intraday per il Setup XAU (Gabriele, 11/12: "sostituisci il POC, il volume profile, con qualcosa che aiuti la mia operatività intraday").
# Sostituisce volume_profilo.py nel Setup. Dati (dal 24/12): XAUUSD spot a 5 minuti da oro_dati.py, senza volumi e quindi senza VWAP; di riserva il future COMEX (GC=F, Yahoo), con VWAP.
# Giornata di scambi = dalle 23:00 italiane alle 22:00 italiane del giorno dopo (si chiama col giorno di chiusura).
# Livelli (tutti osservati, non segnali):
#  - ieri: massimo (PDH), minimo (PDL), chiusura (PDC), VWAP, massimo/minimo della sessione di New York (15:30–22:00 italiane);
#  - oggi: apertura, massimo e minimo finora, VWAP (media dei prezzi pesata sui volumi dall'apertura), range di Asia (1:00–9:00) e di Londra (9:00–15:30) se già in corso;
#  - pivot giornaliero P, R1, S1 calcolati su ieri; numeri tondi a passi di 50 $ vicini al prezzo.
# uso: python3 notizie/livelli_intraday.py [ID]  → stampa JSON; con ID crea e carica ID-intra.jpg e stampa "riga_corpo".
import datetime as dt, json, os, subprocess, sys, urllib.request
from zoneinfo import ZoneInfo
try:
    import matplotlib; matplotlib.use('Agg')
except ImportError:
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'matplotlib'], check=False)
    import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import oro_dati as OD

IT = ZoneInfo('Europe/Rome')
CARTA, BLU, ORO, GRIGIO, VERDE, ROSSO, VIOLA = '#020817', '#E8ECF4', '#E0B34A', '#8E99B0', '#FFFFFF', '#B3202E', '#B48CFF'   # stile TradingView di Gabriele: sfondo blu notte, candele bianche/rosso scuro
SESSIONE = '#4FD1A5'
QUI = os.path.dirname(os.path.abspath(__file__)); COP = os.path.join(QUI, '..', 'nuovo', 'news', 'copertine')

def spazia(vals, gap, lo, hi):
    """posizioni delle etichette: parte dai valori reali e li allontana finché la distanza minima è rispettata (rilassamento), restando in [lo, hi]"""
    idx = sorted(range(len(vals)), key=lambda i: -vals[i]); p = [vals[i] for i in idx]
    for _ in range(400):
        mosso = False
        for k in range(1, len(p)):
            d = p[k - 1] - p[k]
            if d < gap - 1e-9:
                s = (gap - d) / 2; p[k - 1] += s; p[k] -= s; mosso = True
        p = [min(hi, max(lo, v)) for v in p]
        if not mosso: break
    out = [0] * len(vals)
    for k, i in enumerate(idx): out[i] = p[k]
    return out


FERMA = {}   # 24/12: Yahoo a volte smette di aggiornare le candele intraday dei future ma non l'ultimo prezzo e massimo/minimo del giorno
def completa(B, meta, chiave_t=lambda t: dt.datetime.fromtimestamp(t, IT)):
    """se le candele sono ferme da più di 30 minuti aggiunge una candela sola con ultimo prezzo ed estremi di giornata"""
    tm, px = meta.get('regularMarketTime'), meta.get('regularMarketPrice')
    ult = B[-1]['t']; ts = ult if isinstance(ult, (int, float)) else ult.timestamp()
    if not tm or not px or tm - ts < 1800 or tm - ts > 12 * 3600: return B
    g = lambda t: (dt.datetime.fromtimestamp(t, IT) + dt.timedelta(hours=1)).date()
    oggi = [b for b in B if g(b['t'] if isinstance(b['t'], (int, float)) else b['t'].timestamp()) == g(tm)]
    if not oggi: return B
    c = B[-1]['c']; hi, lo = meta.get('regularMarketDayHigh') or px, meta.get('regularMarketDayLow') or px
    h = max(c, px, hi if hi > max(b['h'] for b in oggi) + 2 else px); l = min(c, px, lo if lo < min(b['l'] for b in oggi) - 2 else px)
    FERMA.update(da=dt.datetime.fromtimestamp(ts, IT), a=dt.datetime.fromtimestamp(tm, IT))
    return B + [dict(t=chiave_t(tm), o=c, h=h, l=l, c=px, v=0)]

def scarica():
    if OD.e_spot(): return [dict(b, t=dt.datetime.fromtimestamp(b['t'], IT)) for b in OD.spot('5m')]
    u = 'https://query1.finance.yahoo.com/v8/finance/chart/GC=F?interval=5m&range=7d'
    r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60))['chart']['result'][0]
    q = r['indicators']['quote'][0]
    out = []
    for t, o, h, l, c, v in zip(r['timestamp'], q['open'], q['high'], q['low'], q['close'], q['volume']):
        if None in (o, h, l, c): continue
        out.append(dict(t=t, o=o, h=h, l=l, c=c, v=v or 0))
    out = [dict(b, t=dt.datetime.fromtimestamp(b['t'], IT)) for b in OD.riempi(out, '5m')]
    return completa(out, r['meta'])

def sessione(t): return (t + dt.timedelta(hours=1)).date()          # dalle 23:00 italiane si apre la giornata successiva

def vwap(bb):
    pv = sum((b['h'] + b['l'] + b['c']) / 3 * b['v'] for b in bb); v = sum(b['v'] for b in bb)
    return pv / v if v else None

def ore(bb, a, b):
    return [x for x in bb if a <= x['t'].hour + x['t'].minute / 60 < b]

def calcola():
    B = scarica()
    giorni = sorted({sessione(b['t']) for b in B})
    oggi = giorni[-1]
    prec = [g for g in giorni[:-1] if sum(1 for b in B if sessione(b['t']) == g) > 150][-1]
    O = [b for b in B if sessione(b['t']) == oggi]; P = [b for b in B if sessione(b['t']) == prec]
    prezzo = B[-1]['c']
    H, L, C = max(b['h'] for b in P), min(b['l'] for b in P), P[-1]['c']
    pv = (H + L + C) / 3
    liv = []
    def add(nome, valore, tipo):
        if valore is not None: liv.append(dict(nome=nome, prezzo=round(valore, 1), tipo=tipo))
    add('Max ieri', H, 'ieri'); add('Min ieri', L, 'ieri'); add('Chiusura ieri', C, 'ieri'); add('VWAP ieri', vwap(P), 'ieri')
    ny = ore(P, 15.5, 22)
    if ny: add('Max NY ieri', max(b['h'] for b in ny), 'ieri'); add('Min NY ieri', min(b['l'] for b in ny), 'ieri')
    add('Apertura oggi', O[0]['o'], 'oggi'); add('Max oggi', max(b['h'] for b in O), 'oggi'); add('Min oggi', min(b['l'] for b in O), 'oggi'); add('VWAP oggi', None if FERMA else vwap(O), 'oggi')
    asia = ore(O, 1, 9)
    if asia: add('Max Asia', None if FERMA and FERMA['da'].hour < 9 else max(b['h'] for b in asia), 'sessione'); add('Min Asia', min(b['l'] for b in asia), 'sessione')
    lon = ore(O, 9, 15.5)
    if len(lon) >= 6: add('Max Londra', max(b['h'] for b in lon), 'sessione'); add('Min Londra', min(b['l'] for b in lon), 'sessione')
    add('Pivot P', pv, 'pivot'); add('Pivot R1', 2 * pv - L, 'pivot'); add('Pivot S1', 2 * pv - H, 'pivot')
    tondi = [x for x in range(int(prezzo // 50) * 50 - 100, int(prezzo // 50) * 50 + 200, 50) if abs(x - prezzo) <= 120]
    for x in tondi: add(f'Tondo {x}', x, 'tondo')
    atr_g = sum(max(b['h'] for b in B if sessione(b['t']) == g) - min(b['l'] for b in B if sessione(b['t']) == g) for g in giorni[-6:-1]) / 5
    return B, O, prezzo, liv, round(atr_g, 1), oggi

def ema(v, n):
    k = 2 / (n + 1); e = v[0]
    for x in v[1:]: e = x * k + e * (1 - k)
    return e

def aggrega(B, ore_n):
    out, cur = [], None
    for b in B:
        k = int(b['t'].timestamp() // (3600 * ore_n))
        if cur is None or cur['k'] != k:
            cur = dict(k=k, t=b['t'], o=b['o'], h=b['h'], l=b['l'], c=b['c']); out.append(cur)
        else:
            cur['h'] = max(cur['h'], b['h']); cur['l'] = min(cur['l'], b['l']); cur['c'] = b['c']
    return out

def struttura(bb, n=3):
    alti = [bb[i]['h'] for i in range(n, len(bb) - n) if bb[i]['h'] == max(x['h'] for x in bb[i - n:i + n + 1])]
    bassi = [bb[i]['l'] for i in range(n, len(bb) - n) if bb[i]['l'] == min(x['l'] for x in bb[i - n:i + n + 1])]
    if len(alti) < 2 or len(bassi) < 2: return 'non chiara'
    a, b = alti[-1] > alti[-2], bassi[-1] > bassi[-2]
    return 'massimi e minimi crescenti' if a and b else 'massimi e minimi decrescenti' if not a and not b else 'mista (massimi e minimi non concordi)'

def contesto(B, O, prezzo, atr_g):
    """Bias multi-timeframe (EMA 50/200 e struttura), range fatto oggi e prime ore di Londra e New York."""
    if OD.e_spot(): H1 = [dict(b, t=dt.datetime.fromtimestamp(b['t'], IT)) for b in OD.spot('1h')[-1400:]]
    else:
        u = 'https://query1.finance.yahoo.com/v8/finance/chart/GC=F?interval=1h&range=60d'
        r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60))['chart']['result'][0]
        q = r['indicators']['quote'][0]
        H1 = [dict(t=dt.datetime.fromtimestamp(t, IT), o=o, h=h, l=l, c=c) for t, o, h, l, c in zip(r['timestamp'], q['open'], q['high'], q['low'], q['close']) if None not in (o, h, l, c)]
    tf = {'15m': aggrega(B, 0.25), '1h': H1, '4h': aggrega(H1, 4)}
    bias = {}
    for nome, bb in tf.items():
        c = [b['c'] for b in bb]
        e50 = ema(c, 50); e200 = ema(c, 200) if len(c) >= 200 else None
        bias[nome] = dict(ema50=round(e50, 1), ema200=round(e200, 1) if e200 else None, sopra_ema50=prezzo > e50,
                          sopra_ema200=(prezzo > e200) if e200 else None, struttura=struttura(bb))
    rg = round(max(b['h'] for b in O) - min(b['l'] for b in O), 1)
    pr = {}
    for nome, a, b2 in (('Londra', 9, 10), ('New York', 15.5, 16.5)):
        bb = ore(O, a, b2)
        if len(bb) >= 10: pr[nome] = dict(max=round(max(x['h'] for x in bb), 1), min=round(min(x['l'] for x in bb), 1))
    return dict(bias=bias, range_fatto_oggi=rg, range_medio=atr_g, prima_ora=pr)

def fondi(liv, tol=4.0):
    """livelli a meno di tol dollari: si uniscono in una sola etichetta."""
    liv = sorted(liv, key=lambda x: x['prezzo']); out = []
    for x in liv:
        if out and x['prezzo'] - out[-1]['prezzi'][-1] <= tol:
            out[-1]['nomi'].append(x['nome']); out[-1]['prezzi'].append(x['prezzo'])
        else: out.append(dict(nomi=[x['nome']], prezzi=[x['prezzo']], tipo=x['tipo']))
    return [dict(prezzo=round(sum(g['prezzi']) / len(g['prezzi']), 1), nomi=g['nomi'], tipo=g['tipo']) for g in out]

def etichetta(nomi, n=3):
    """al massimo n nomi, poi "+2": le scritte lunghe uscivano dal bordo destro del grafico (22/12)"""
    return ' · '.join(nomi[:n]) + (f' +{len(nomi) - n}' if len(nomi) > n else '')

def it(x): return f'{x:,.0f}'.replace(',', '.')

def sfondo(f):
    """sfondo sfumato come il grafico TradingView di Gabriele (14/12): blu notte in alto, nero in basso"""
    import numpy as np
    a = f.add_axes([0, 0, 1, 1], zorder=-10); a.axis('off')
    top, bot = np.array([4, 20, 58]) / 255, np.array([1, 3, 8]) / 255
    t = np.linspace(0, 1, 256)[:, None, None] ** 0.8
    a.imshow(top * (1 - t) + bot * t, aspect='auto', extent=[0, 1, 0, 1], zorder=-10)

def grafico(B, prezzo, gruppi, ID, oggi):
    c15, k = [], None
    for b in B[-700:]:
        kk = int(b['t'].timestamp() // 900)
        if kk != k: c15.append(dict(t=b['t'], o=b['o'], h=b['h'], l=b['l'], c=b['c'])); k = kk
        else: x = c15[-1]; x['h'] = max(x['h'], b['h']); x['l'] = min(x['l'], b['l']); x['c'] = b['c']
    ss = sorted({sessione(b['t']) for b in B}); GG = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica']
    passata = sessione(dt.datetime.now(IT)) > ss[-1]                  # domenica: niente «ieri» e «oggi», ma il nome del giorno
    buco = (ss[-1] - ss[-2]).days > 1                                  # lunedì o dopo una festa: «ieri» diventa il nome del giorno
    def gg(x, n=20):
        if passata or buco: x = x.replace('ieri', GG[ss[-2].weekday()][:n])
        return x.replace('oggi', GG[ss[-1].weekday()][:n]) if passata else x
    c15 = c15[-200:]
    vis = [g for g in gruppi if abs(g['prezzo'] - prezzo) <= 150 and not (g['tipo'] == 'tondo' and len(g['nomi']) == 1 and abs(g['prezzo'] - prezzo) > 100)]
    ymin = min([g['prezzo'] for g in vis] + [min(b['l'] for b in c15)]) - 8; ymax = max([g['prezzo'] for g in vis] + [max(b['h'] for b in c15)]) + 8
    f, ax = plt.subplots(figsize=(20, 9), dpi=100); f.patch.set_facecolor(CARTA); sfondo(f); ax.set_facecolor('none')
    f.subplots_adjust(left=0.05, right=0.77, top=0.84, bottom=0.08)
    for i, b in enumerate(c15):
        col = VERDE if b['c'] >= b['o'] else ROSSO
        ax.vlines(i, b['l'], b['h'], color=col, lw=0.9, zorder=3); ax.bar(i, abs(b['c'] - b['o']) or 0.4, bottom=min(b['o'], b['c']), width=0.7, color=col, zorder=4)
    n = len(c15); ax.set_xlim(-1, n + 1); ax.set_ylim(ymin, ymax)
    for i, b in enumerate(c15):                                      # nuove giornate: separatore + etichetta
        if i and sessione(b['t']) != sessione(c15[i - 1]['t']):
            ax.axvline(i - 0.5, color='#2A3A5E', lw=1.2, zorder=1)
            ax.text(i + 1, ymax - (ymax - ymin) * 0.02, b['t'].strftime('%d/%m'), fontsize=11, color=GRIGIO, va='top')
    stile = {'ieri': (BLU, '-', 1.5), 'oggi': (VIOLA, '-', 1.2), 'sessione': (SESSIONE, '--', 1.2), 'pivot': (ORO, '-', 1.2), 'tondo': ('#5F6B85', ':', 1.0)}
    voci = sorted(vis, key=lambda g: -g['prezzo'])
    rng = ymax - ymin
    pos = spazia([g['prezzo'] for g in voci] + [prezzo], rng * 0.042, ymin + rng * 0.01, ymax - rng * 0.01)
    for g, y in zip(voci, pos[:-1]):
        col, ls, lw = stile[g['tipo']]
        if any('VWAP' in nm for nm in g['nomi']): col, ls, lw = ORO, '--', 2.2
        ax.axhline(g['prezzo'], color=col, lw=lw, ls=ls, zorder=2, alpha=0.9)
        ax.annotate(f"{it(g['prezzo'])}  " + gg(etichetta(g['nomi']), 3), xy=(n + 1, g['prezzo']), xytext=(n + 3, y), fontsize=13, color=BLU, va='center', annotation_clip=False,
                    arrowprops=dict(arrowstyle='-', color=GRIGIO, lw=0.6))
    ax.axhline(prezzo, color=BLU, lw=1.1, ls=(0, (1, 2)), zorder=6)
    ax.annotate(f'prezzo {it(prezzo)}', xy=(n + 1, prezzo), xytext=(n + 3, pos[-1]), fontsize=13.5, color='#0B1220', fontweight='bold', va='center', annotation_clip=False,
                bbox=dict(boxstyle='square,pad=0.25', fc='white', ec='none'), arrowprops=dict(arrowstyle='-', color='white', lw=0.8))
    ax.tick_params(colors=GRIGIO, labelsize=11); ax.set_xticks([])
    for sp in ax.spines.values(): sp.set_visible(False)
    ax.grid(axis='y', color='#14254A', lw=0.8, zorder=0); ax.yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, p: it(v)))
    f.text(0.05, 0.925, f'Oro ({OD.nome()}) · livelli intraday', fontsize=26, fontweight='bold', color=BLU)
    sv = lambda x: x if not OD.e_spot() else x.replace(', VWAP (bianco)', ' (bianco)').replace('apertura, VWAP, estremi', 'apertura, estremi')
    f.text(0.05, 0.88, (lambda x: gg(sv(x)))('Candele a 15 minuti · ieri: massimo, minimo, chiusura, VWAP (bianco) · oggi: apertura, VWAP, estremi (viola) · Asia e Londra (verde tratteggiato) · pivot (oro) · numeri tondi (grigio)' if not FERMA else f"Candele a 15 minuti; dalle {FERMA['da']:%H:%M} alle {FERMA['a']:%H:%M} una sola barra (dettaglio non disponibile) · ieri: estremi, chiusura, VWAP (bianco) · oggi: apertura, estremi (viola) · Asia (verde) · pivot (oro)"), fontsize=13, color=GRIGIO)
    f.text(0.05, 0.02, 'Riskly News · ' + OD.dati('5 min') + ('' if OD.e_spot() else ' · il VWAP è la media dei prezzi pesata sui volumi dall\'apertura della giornata (23:00 italiane)') + ' · livelli osservati, non segnali', fontsize=11.5, color=GRIGIO)
    out = os.path.join(COP, f'{ID}-intra.jpg'); f.savefig(out, facecolor=CARTA, pil_kwargs={'quality': 90}); plt.close(f)
    o = subprocess.run([sys.executable, os.path.join(QUI, 'carica_copertina.py'), f'{ID}-intra'], capture_output=True, text=True)
    url = [l for l in o.stdout.split() if l.startswith('https://')][-1]
    return gg(f"GRAFICO|{url}|Livelli intraday dell'oro: {'massimo, minimo e chiusura di ieri, apertura di oggi' if OD.e_spot() else 'massimo, minimo, chiusura e VWAP di ieri, apertura e VWAP di oggi'}, range di Asia e Londra, pivot e numeri tondi (candele a 15 minuti)")

if __name__ == '__main__':
    B, O, prezzo, liv, atr_g, oggi = calcola()
    gruppi = fondi(liv)
    vicini = sorted([g for g in gruppi if abs(g['prezzo'] - prezzo) <= 150], key=lambda g: g['prezzo'])
    res = dict(prezzo=round(prezzo, 1), ora=B[-1]['t'].strftime('%d/%m %H:%M'), range_medio_giornaliero=atr_g,
               sopra=[g for g in reversed(vicini) if g['prezzo'] > prezzo], sotto=[g for g in reversed(vicini) if g['prezzo'] <= prezzo], tutti=liv)
    try: res['contesto'] = contesto(B, O, prezzo, atr_g)
    except Exception as ex: res['contesto'] = f'non disponibile: {ex}'
    if len(sys.argv) > 1: res['riga_corpo'] = grafico(B, prezzo, gruppi, sys.argv[1], oggi)
    print(json.dumps(res, ensure_ascii=False, indent=1))
