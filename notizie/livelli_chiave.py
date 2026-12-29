# Key level del giorno per il Setup XAU (Gabriele, 6/12: "key level che hanno reagito sia da supporto che da resistenza nel passato,
# aggiornati ogni giorno, con un'immagine, presi su diversi timeframe").
# Dati (dal 24/12): XAUUSD spot a 1 ora, circa 14 mesi, da oro_dati.py; di riserva il future COMEX (GC=F, Yahoo) a 1 ora, 2 anni. Da lì si costruiscono 4 ore, giornaliero e settimanale con la stessa serie
# (le barre giornaliere di Yahoo mescolano le scadenze al cambio di contratto: non si usano).
# Metodo:
#  1) candidati = massimi e minimi di svolta (pivot) su 1h, 4h, giornaliero, settimanale; si uniscono quelli vicini (fascia ~0,3 ATR a 4 ore);
#  2) per ogni livello si contano le REAZIONI su ogni timeframe: la candela tocca la fascia e il prezzo si allontana di almeno 0,6 ATR
#     senza chiudere oltre il livello. Se arrivava dall'alto è una reazione da SUPPORTO, se arrivava dal basso da RESISTENZA;
#  3) restano solo i livelli con almeno una reazione di ciascun tipo (hanno fatto da supporto E da resistenza) e almeno 3 reazioni in tutto;
#  4) punteggio = reazioni pesate per timeframe (1h 1, 4h 2, giorno 4, settimana 8).
# uso: python3 notizie/livelli_chiave.py [ID]  → stampa JSON; con ID crea e carica ID-key.jpg e stampa la riga GRAFICO per il corpo.
# Livelli osservati, non segnali. Richiede matplotlib (se manca lo installa).
import datetime as dt, json, os, subprocess, sys, urllib.request
try:
    import matplotlib; matplotlib.use('Agg')
except ImportError:
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'matplotlib'], check=False)
    import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt

ZONA = '#6EA2FF'
CARTA, BLU, ORO, GRIGIO, VERDE, ROSSO = '#020817', '#E8ECF4', '#E0B34A', '#8E99B0', '#FFFFFF', '#B3202E'   # stile TradingView di Gabriele
PESO = {'15m': 0.5, '30m': 0.75, '1h': 1, '4h': 2, 'G': 4, 'S': 8}
QUI = os.path.dirname(os.path.abspath(__file__)); COP = os.path.join(QUI, '..', 'nuovo', 'news', 'copertine')
UTC = dt.timezone.utc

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


def scarica(iv='1h', rng='2y'):
    import oro_dati as OD
    if OD.e_spot(): return OD.spot(iv)
    u = f'https://query1.finance.yahoo.com/v8/finance/chart/GC=F?interval={iv}&range={rng}'
    r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60))['chart']['result'][0]
    q = r['indicators']['quote'][0]
    import livelli_intraday
    return livelli_intraday.completa(OD.riempi([dict(t=t, o=o, h=h, l=l, c=c) for t, o, h, l, c in zip(r['timestamp'], q['open'], q['high'], q['low'], q['close']) if None not in (o, h, l, c)], iv), r['meta'], lambda t: t)

def aggrega(barre, chiave):
    out, k0 = [], None
    for b in barre:
        k = chiave(b['t'])
        if k != k0:
            out.append(dict(t=b['t'], o=b['o'], h=b['h'], l=b['l'], c=b['c'])); k0 = k
        else:
            x = out[-1]; x['h'] = max(x['h'], b['h']); x['l'] = min(x['l'], b['l']); x['c'] = b['c']
    return out

def giorno(t): return (dt.datetime.fromtimestamp(t, UTC) + dt.timedelta(hours=2)).date()   # le sessioni iniziano la sera prima
def serie(barre):
    s4 = aggrega(barre, lambda t: int((t - 82800) // 14400))
    sg = aggrega(barre, giorno)
    sw = aggrega(barre, lambda t: giorno(t).isocalendar()[:2])
    b15 = scarica('15m', '60d')                       # 15 minuti: Yahoo ne dà al massimo 60 giorni; i 30 minuti si ricavano da questi
    s30 = aggrega(b15, lambda t: int(t // 1800))
    return {'15m': b15, '30m': s30, '1h': barre, '4h': s4, 'G': sg, 'S': sw}

def atr(s, n=14):
    r = [b['h'] - b['l'] for b in s[-n:]]
    return sum(r) / len(r)

def pivot(s, n):
    out = []
    for i in range(n, len(s) - n):
        w = s[i - n:i + n + 1]
        if s[i]['h'] == max(b['h'] for b in w): out.append(s[i]['h'])
        if s[i]['l'] == min(b['l'] for b in w): out.append(s[i]['l'])
    return out

def reazioni(s, L, a, m=3, k=0.6):
    """conta reazioni da supporto e da resistenza al livello L sulla serie s (a = ATR della serie)."""
    tol = 0.25 * a; sup = res = 0; ultime = []; i = 3
    while i < len(s) - m:
        b = s[i]
        if b['l'] <= L + tol and b['h'] >= L - tol:
            prima = sum(x['c'] for x in s[i - 3:i]) / 3
            nxt = s[i + 1:i + 1 + m]
            if prima > L + tol and b['c'] >= L - tol and max(x['h'] for x in nxt) >= L + k * a:
                sup += 1; ultime.append(b['t']); i += m + 1; continue
            if prima < L - tol and b['c'] <= L + tol and min(x['l'] for x in nxt) <= L - k * a:
                res += 1; ultime.append(b['t']); i += m + 1; continue
        i += 1
    return sup, res, (max(ultime) if ultime else None)

def calcola():
    S = serie(scarica())
    prezzo = S['1h'][-1]['c']
    finestra = {'15m': 1500, '30m': 1500, '1h': 1440, '4h': 1440, 'G': 520, 'S': 110}      # barre considerate (≈ 60 giorni, 240 giorni, 2 anni, 2 anni)
    pivn = {'15m': 8, '30m': 6, '1h': 6, '4h': 4, 'G': 3, 'S': 2}
    A = {tf: atr(S[tf]) for tf in S}
    cand = []
    for tf in S:
        cand += pivot(S[tf][-finestra[tf]:], pivn[tf])
    cand = sorted(x for x in cand if abs(x - prezzo) / prezzo < 0.12)
    tol = 0.3 * A['4h']; cluster = []
    for x in cand:
        if cluster and x - cluster[-1][0] <= tol: cluster[-1].append(x)     # fascia di al massimo tol dollari (prima si concatenavano e restava un solo livello)
        else: cluster.append([x])
    livelli = []
    for c in cluster:
        L = sorted(c)[len(c) // 2]; rt = {}; sup = res = 0; punti = 0; ult = None
        for tf in S:
            s, r, u = reazioni(S[tf][-finestra[tf]:], L, A[tf])
            rt[tf] = (s, r); sup += s; res += r; punti += PESO[tf] * (s + r)
            if u and (ult is None or u > ult): ult = u
        if sup >= 1 and res >= 1 and sup + res >= 2:
            livelli.append(dict(livello=round(L, 1), zona=[round(L - tol / 2, 1), round(L + tol / 2, 1)], supporto=sup, resistenza=res, punteggio=punti,
                                per_tf={tf: list(v) for tf, v in rt.items() if sum(v)}, ultima_reazione=dt.datetime.fromtimestamp(ult, UTC).strftime('%d/%m/%Y') if ult else None))
    sopra = sorted([x for x in livelli if x['livello'] > prezzo], key=lambda x: x['livello'])
    sotto = sorted([x for x in livelli if x['livello'] <= prezzo], key=lambda x: -x['livello'])
    def migliori(lst, n=5):            # i più vicini tra quelli con punteggio sopra la mediana, in ordine di prezzo
        if not lst: return []
        sc = lst                          # per il day trading restano tutti i livelli, dal più vicino al prezzo (Gabriele 11/12: "troppo pochi key level")
        out = []
        for x in sc:                    # due livelli a meno di 15 dollari: resta quello col punteggio più alto
            if out and abs(x['livello'] - out[-1]['livello']) < 15:
                if x['punteggio'] > out[-1]['punteggio']: out[-1] = x
            else: out.append(x)
        return out[:n]
    su, giu = migliori(sopra, 6), migliori(sotto, 6)
    if su and giu and su[0]['livello'] - giu[0]['livello'] < 15:      # 29/12: i 15 dollari valgono anche a cavallo del prezzo, altrimenti due zone blu quasi attaccate
        (giu if su[0]['punteggio'] >= giu[0]['punteggio'] else su).pop(0)
    return S, prezzo, A, su[:5], giu[:5]

def it(x): return f'{x:,.0f}'.replace(',', '.')

def candele(ax, s, larg):
    for i, b in enumerate(s):
        col = VERDE if b['c'] >= b['o'] else ROSSO
        ax.vlines(i, b['l'], b['h'], color=col, lw=0.9, zorder=2)
        ax.bar(i, abs(b['c'] - b['o']) or 0.5, bottom=min(b['o'], b['c']), width=larg, color=col, zorder=3)

def attenzione(prezzo, A, sopra, sotto, n=2):
    """zone di particolare attenzione: DUE SOPRA e DUE SOTTO il prezzo (Gabriele 24/12: "nei setup devi darmi zone sopra e sotto";
    prima erano le due migliori in assoluto e uscivano sempre le stesse). Livelli visti su almeno 4 timeframe entro 3 ATR giornalieri, scelti per
    punteggio diviso la distanza dal prezzo, ad almeno 0,25 ATR giornalieri l'uno dall'altro; il rettangolo è ±2,5 $ (50 pip) attorno al livello."""
    h = min(0.3 * A['4h'], 2.5); out = []           # Gabriele 14/12: zone di al massimo 50–60 pip (1 pip = 0,10 $), altrimenti ci si perde
    for lato in (sopra, sotto):
        c = [x for x in lato if len(x['per_tf']) >= 4 and abs(x['livello'] - prezzo) <= 3 * A['G']]; scelti = []
        for x in sorted(c, key=lambda x: -x['punteggio'] / (1 + abs(x['livello'] - prezzo) / A['G'])):
            if len(scelti) < n and all(abs(x['livello'] - y['livello']) >= 0.25 * A['G'] for y in scelti): scelti.append(x)
        out += scelti
    return [dict(livello=x['livello'], da=round(x['livello'] - h, 1), a=round(x['livello'] + h, 1), supporto=x['supporto'], resistenza=x['resistenza']) for x in sorted(out, key=lambda x: -x['livello'])]

def scarto_spot():
    """quanto il future (GC) sta sopra XAUUSD spot: media delle differenze tra massimi e tra minimi di oggi (TradingView), così il ritardo di 10 minuti del future non conta.
    None se i dati mancano o non sono coerenti: in quel caso il Setup non scrive i prezzi XAUUSD."""
    import urllib.parse
    def g(sim):
        u = 'https://scanner.tradingview.com/symbol?' + urllib.parse.urlencode(dict(symbol=sim, fields='high,low'))
        return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30))
    try:
        fu, sp = g('COMEX:GC1!'), g('OANDA:XAUUSD'); a, b = fu['high'] - sp['high'], fu['low'] - sp['low']
        return round((a + b) / 2) if abs(a - b) <= 4 and -10 < (a + b) / 2 < 80 else None
    except Exception: return None

def sfondo(f):
    """sfondo sfumato come il grafico TradingView di Gabriele (14/12): blu notte in alto, nero in basso"""
    import numpy as np
    a = f.add_axes([0, 0, 1, 1], zorder=-10); a.axis('off')
    top, bot = np.array([4, 20, 58]) / 255, np.array([1, 3, 8]) / 255
    t = np.linspace(0, 1, 256)[:, None, None] ** 0.8
    a.imshow(top * (1 - t) + bot * t, aspect='auto', extent=[0, 1, 0, 1], zorder=-10)

def grafico(S, prezzo, sopra, sotto, ID, zone=()):
    import oro_dati as OD
    liv = sorted(sopra + sotto, key=lambda x: x['livello'])
    ymin = min([x['livello'] for x in liv] + [prezzo]) * 0.985; ymax = max([x['livello'] for x in liv] + [prezzo]) * 1.015
    pannelli = [('Giornaliero · 6 mesi', S['G'][-130:], 0.7), ('4 ore · 3 settimane', S['4h'][-120:], 0.7), ('1 ora · 4 giorni', S['1h'][-92:], 0.7),
                ('30 min · 2 giorni', S['30m'][-96:], 0.7), ('15 min · 1 giorno · ingrandito sul prezzo', S['15m'][-92:], 0.7)]
    zlo = min([prezzo] + [z['da'] for z in zone]) - 12; zhi = max([prezzo] + [z['a'] for z in zone]) + 12    # ultimo pannello ingrandito: le zone da 50 pip si leggono
    zlo, zhi = min(zlo, prezzo - 35), max(zhi, prezzo + 35)
    f, axs = plt.subplots(1, 5, figsize=(20, 9), dpi=100, sharey=False, gridspec_kw=dict(width_ratios=[1.2, 1, 1, 1, 1.6], wspace=0.0))
    f.patch.set_facecolor(CARTA); sfondo(f)
    f.subplots_adjust(left=0.05, right=0.89, top=0.82, bottom=0.07)
    for ax, (tit, s, w) in zip(axs, pannelli):
        ax.set_facecolor('none'); candele(ax, s, w)
        ax.set_xlim(-1, len(s) + 1); ax.set_ylim((zlo, zhi) if ax is axs[4] else (ymin, ymax))
        if ax in (axs[1], axs[2], axs[3]): ax.tick_params(labelleft=False)
        ax.set_title(tit, fontsize=13, color=GRIGIO, loc='left', pad=8)
        ax.tick_params(colors=GRIGIO, labelsize=11); ax.set_xticks([])
        for sp in ax.spines.values(): sp.set_visible(False)
        ax.grid(axis='y', color='#14254A', lw=0.8, zorder=0)
        ax.axvline(-1, color='#2A3A5E', lw=1.2, zorder=1)                # separatore tra i pannelli
        for z in (zone if ax is axs[4] else ()):                        # un solo rettangolo per zona, nell'ultimo pannello: sopra le candele ma trasparente
            x0 = len(s) * 0.45                                            # rettangolo: parte destra del pannello
            ax.add_patch(plt.Rectangle((x0, z['da']), len(s) + 1 - x0, z['a'] - z['da'], facecolor=ZONA, alpha=0.22, edgecolor=ZONA, lw=1.6, zorder=4))
        for x in liv:
            ax.axhline(x['livello'], color='#E0B34A', lw=1.1, ls='-', zorder=5)       # linea continua sopra le candele, sottile e netta
        ax.axhline(prezzo, color=BLU, lw=0.9, ls=(0, (1, 2)), zorder=6)    # prezzo: puntinato blu
    axs[0].yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, p: it(v)))
    f.text(0.05, 0.935, f'Oro ({OD.nome()}) · key level del giorno', fontsize=26, fontweight='bold', color=BLU)
    f.text(0.05, 0.89, 'Livelli che hanno fatto da supporto e da resistenza (S = reazioni da supporto, R = da resistenza) su 15m, 30m, 1h, 4h, giornaliero e settimanale', fontsize=13.5, color=GRIGIO)
    near = [x for x in sorted(liv, key=lambda z: -z['livello']) if zlo <= x['livello'] <= zhi]
    far = [x for x in liv if not (zlo <= x['livello'] <= zhi)]
    xr = len(pannelli[4][1]); rng = zhi - zlo
    pos = spazia([x['livello'] for x in near] + [prezzo], rng * 0.075, zlo + rng * 0.03, zhi - rng * 0.03)
    for x, y in zip(near, pos[:-1]):                                   # livelli vicini: etichetta a destra dell'ultimo pannello
        tf = ' '.join(k for k in ('15m', '30m', '1h', '4h', 'G', 'S') if k in x['per_tf'])
        axs[4].annotate(f"{it(x['livello'])}  S{x['supporto']} R{x['resistenza']}\n{tf}", xy=(xr + 1, x['livello']), xytext=(xr + 4, y),
                        fontsize=10.5, color=BLU, va='center', annotation_clip=False, arrowprops=dict(arrowstyle='-', color=GRIGIO, lw=0.7))
    import matplotlib.transforms as mt
    tr = mt.blended_transform_factory(axs[0].transAxes, axs[0].transData)
    for x in far:                                                      # livelli lontani: etichetta nel pannello giornaliero, a sinistra
        axs[0].text(0.02, x['livello'] + (ymax - ymin) * 0.004, f"{it(x['livello'])}  S{x['supporto']} R{x['resistenza']}", transform=tr, fontsize=9.5, color=BLU, va='bottom', zorder=8)
    for z in zone:                                                     # etichetta dentro il rettangolo, con la larghezza in pip (1 pip = 0,10 $)
        pip = round((z['a'] - z['da']) * 10)
        axs[4].text(xr * 0.47, z['a'] + 0.6, f"ZONA {pip} pip", fontsize=9, color=ZONA, fontweight='bold', va='bottom', zorder=7)
    axs[4].annotate(f'prezzo {it(prezzo)}', xy=(xr + 1, prezzo), xytext=(xr + 4, pos[-1]), fontsize=10.5, color='#0B1220', fontweight='bold', va='center', annotation_clip=False,
                    bbox=dict(boxstyle='square,pad=0.25', fc='white', ec='none'), arrowprops=dict(arrowstyle='-', color='white', lw=0.8))
    f.text(0.05, 0.02, 'Riskly News · ' + OD.dati('15 min e 1 ora') + ' · livelli osservati dove il prezzo ha già reagito nei due sensi, non segnali · rettangolo blu = zona di particolare attenzione (livello visto su 4+ timeframe e vicino al prezzo)', fontsize=11.5, color=GRIGIO)
    out = os.path.join(COP, f'{ID}-key.jpg'); f.savefig(out, facecolor=CARTA, pil_kwargs={'quality': 90}); plt.close(f)
    o = subprocess.run([sys.executable, os.path.join(QUI, 'carica_copertina.py'), f'{ID}-key'], capture_output=True, text=True)
    url = [l for l in o.stdout.split() if l.startswith('https://')][-1]
    return f"GRAFICO|{url}|Key level dell'oro: livelli che hanno fatto da supporto e da resistenza su 15m, 30m, 1h, 4h, giornaliero e settimanale (S = reazioni da supporto, R = da resistenza); il rettangolo blu segnala la zona di particolare attenzione"

if __name__ == '__main__':
    S, prezzo, A, sopra, sotto = calcola()
    res = dict(prezzo=round(prezzo, 1), atr={k: round(v, 1) for k, v in A.items()}, sopra=sopra, sotto=sotto)
    zone = attenzione(prezzo, A, sopra, sotto); res['zone_attenzione'] = zone
    if len(sys.argv) > 1: res['riga_corpo'] = grafico(S, prezzo, sopra, sotto, sys.argv[1], zone)
    print(json.dumps(res, ensure_ascii=False, indent=1))
