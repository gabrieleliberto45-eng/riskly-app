# Setup XAU semiautomatico (Gabriele, 22/12: "Falli tutti"): i numeri li scrive lo script, chi scrive aggiunge solo il ragionamento.
# 1) python3 notizie/setup_testo.py prepara ID CARTELLA
#      lancia tutti gli script, crea e carica i 4 grafici e la copertina, scrive CARTELLA/bozza.json (parti già scritte)
#      e CARTELLA/grafici.jpg (tutte le immagini in un foglio solo, da guardare una volta). Stampa le parti automatiche e i dati utili.
# 2) si scrive CARTELLA/testi.json (sotto: TESTI)
# 3) python3 notizie/setup_testo.py pubblica ID CARTELLA [--prova]
#      monta l'articolo, controlla le regole, inserisce (parte la notifica), verifica e fa commit e push delle immagini. Con --prova si ferma dopo i controlli.
# TESTI = {"titolo","sommario","oro" (1-2 frasi in più, facoltativo),"dollaro" [perché si muovono e cosa significa per l'oro, con le due soglie],
#          "mercato" [Fed/FedWatch, altro motivo del giorno],"scenari" [3 frasi se… allora…],"fonti" [{nome,url}],"zone" (perché contano, facoltativo),"orari" (facoltativo)}
# Tutto quello che è descritto qui è osservato: mai compra/vendi, ingressi, stop reali, obiettivi. Gli articoli non vanno mai nel repository.
import datetime as dt, json, os, re, subprocess, sys, urllib.request
QUI = os.path.dirname(os.path.abspath(__file__)); RADICE = os.path.join(QUI, '..'); COP = os.path.join(RADICE, 'nuovo', 'news', 'copertine')
sys.path.insert(0, QUI)
GIORNI = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica']
# giorni feriali con l'oro fermo: niente Setup né aggiornamento delle 18:00 (Gabriele, 22/12)
CHIUSI = {'2026-12-25', '2027-01-01', '2027-03-26', '2027-12-24', '2028-04-14'}
AVVISO = "Contenuto informativo ed educativo, non è consulenza finanziaria né un'indicazione di acquisto o vendita. Il trading con leva comporta un alto rischio di perdita del capitale."

def n(x, d=1):
    s = f'{abs(x):,.{d}f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
    return ('−' if x < 0 and s.strip('0,.') else '') + s
def p(x): return n(x, 0 if abs(x - round(x)) < 0.05 else 1)             # 3.600 e non 3.600,0
def segno(x, d=1): return ('+' if x > 0 else '') + n(x, d)
def lista(v): return v[0] if len(v) == 1 else ', '.join(v[:-1]) + ' e ' + v[-1]
def hm(t): return f'{t.hour}:{t.minute:02d}'
def quanti(k): return {1: 'una', 2: 'due', 3: 'tre', 4: 'quattro'}.get(k, str(k))

def nomi_livelli(ieri, oggi):
    m = {'Max ieri': f'massimo di {ieri}', 'Min ieri': f'minimo di {ieri}', 'Chiusura ieri': f'chiusura di {ieri}', 'VWAP ieri': f'VWAP di {ieri}',
         'Max NY ieri': f'massimo di New York di {ieri}', 'Min NY ieri': f'minimo di New York di {ieri}', 'Apertura oggi': f'apertura di {oggi}', 'Max oggi': f'massimo di {oggi}',
         'Min oggi': f'minimo di {oggi}', 'VWAP oggi': f'VWAP di {oggi}', 'Max Asia': 'massimo di Asia', 'Min Asia': 'minimo di Asia', 'Max Londra': 'massimo di Londra',
         'Min Londra': 'minimo di Londra', 'Pivot P': 'pivot P', 'Pivot R1': 'pivot R1', 'Pivot S1': 'pivot S1'}
    return lambda s: m.get(s) or ('tondo ' + p(float(s.split()[1])) if s.startswith('Tondo') else s)

def gruppi(liv, prezzo, nome):
    """livelli a meno di 4 $ insieme, separati in sopra e sotto il prezzo, dal più vicino"""
    out = {}
    for lato in ('sopra', 'sotto'):
        v = sorted([x for x in liv if (x['prezzo'] > prezzo) == (lato == 'sopra') and abs(x['prezzo'] - prezzo) <= 120], key=lambda x: abs(x['prezzo'] - prezzo)); g = []
        for x in v:
            if g and abs(x['prezzo'] - g[-1][-1]['prezzo']) <= 4: g[-1].append(x)
            else: g.append([x])
        out[lato] = []
        for k in g:
            per = {}
            for x in k: per.setdefault(x['prezzo'], []).append(nome(x['nome']))
            a, b = min(per), max(per)
            voci = [f"{' con '.join(ns)}" + (f' ({p(v)} $)' if not (len(ns) == 1 and ns[0].startswith('tondo')) else '') for v, ns in per.items()]
            out[lato].append(dict(da=a, a=b, fascia=f'{p(a)}–{p(b)} $' if b - a >= 0.1 else f'{p(a)} $', voci=voci, nomi=[y for ns in per.values() for y in ns], n=len(k)))
    return out

def frase_gruppi(gg):
    pezzi = []
    for i, g in enumerate(gg):
        if g['n'] == 1 and g['nomi'][0].startswith('tondo'): pezzi.append(f"**{g['nomi'][0]}**" if i == 0 else g['nomi'][0]); continue
        f = f"**{g['fascia']}**" if i == 0 or g['n'] >= 3 else g['fascia']
        pezzi.append(f"{f} ({lista(g['nomi'])})" if len({v for v in (g['da'], g['a'])}) == 1 else f"{f} ({lista([v.replace(' (', ' ').replace(' $)', '') for v in g['voci']])})")
    return '; '.join(pezzi)

def lancia(*a):
    r = subprocess.run([sys.executable, os.path.join(QUI, a[0]), *a[1:]], capture_output=True, text=True)
    if r.returncode: raise SystemExit(f'{a[0]} non è andato: {r.stderr[-600:]}')
    return r.stdout

def prepara(ID, DIR, immagini=True):
    if ID[:10] in CHIUSI: raise SystemExit('MERCATI CHIUSI: oggi niente Setup')
    from concurrent.futures import ThreadPoolExecutor
    import livelli_intraday as LI, livelli_chiave as LC, oro_dati as OD
    SPOT = OD.e_spot(); print('PREZZI:', OD.nome(), '' if SPOT else '(XAUUSD non disponibile: il Setup usa il future e lo dice)')   # si decide qui, vale per tutti gli script
    os.makedirs(DIR, exist_ok=True); png = os.path.join(DIR, 'setup.png')
    with ThreadPoolExecutor(3) as ex:
        fx, fe = ex.submit(lancia, 'setup_xau.py', png), ex.submit(lancia, 'setup_xau_extra.py')
        fm = ex.submit(lancia, 'grafici_macro.py', ID) if immagini else None
        B, O, prezzo, liv, atr_g, oggi = LI.calcola(); ctx = LI.contesto(B, O, prezzo, atr_g)
        S, _, A, sopra, sotto = LC.calcola()
        extra = json.loads(fe.result()); fx.result(); macro = json.loads(fm.result()) if fm else None
    tutti_k = sopra + sotto; sopra = sorted([x for x in tutti_k if x['livello'] > prezzo], key=lambda x: x['livello']); sotto = sorted([x for x in tutti_k if x['livello'] <= prezzo], key=lambda x: -x['livello'])
    zone = LC.attenzione(prezzo, A, sopra, sotto); sc = None if SPOT else LC.scarto_spot()     # sc = quanti $ il future sta sopra XAUUSD
    adesso = B[-1]['t']; domani = dt.datetime.now(LI.IT).date()
    prec = [g for g in sorted({LI.sessione(b['t']) for b in B}) if g < oggi and sum(1 for b in B if LI.sessione(b['t']) == g) > 150][-1]
    settimanale = domani.weekday() >= 5
    n_oggi = GIORNI[oggi.weekday()] if settimanale else 'oggi'
    n_ieri = 'ieri' if not settimanale and (domani - prec).days == 1 else GIORNI[prec.weekday()]
    nome = nomi_livelli(n_ieri, n_oggi); G = gruppi(liv, prezzo, nome); val = {x['nome']: x['prezzo'] for x in liv}
    ora = hm(adesso); P0 = p(round(prezzo, 1))
    hi = max(O, key=lambda b: b['h']); lo = min(O, key=lambda b: b['l'])
    v = (prezzo / val['Chiusura ieri'] - 1) * 100
    quando = lambda b: f"dopo le {hm(LI.FERMA['da'])}" if LI.FERMA and b is O[-1] else f"alle {hm(b['t'])}"   # candele Yahoo ferme: orario esatto non noto
    c = {}
    c['oro'] = (f"Dalla riapertura a {p(val['Apertura oggi'])} $ {'l' + chr(39) + 'oro spot (XAUUSD)' if SPOT else 'il future sull' + chr(39) + 'oro (COMEX)'} ha toccato un " + (lambda a, b: f"{a} e poi un {b}")(*[x[1] for x in sorted([(hi['t'], f"massimo di {p(hi['h'])} $ {quando(hi)}"), (lo['t'], f"minimo di **{p(lo['l'])} $** {quando(lo)}")])])
                + f". Alle {ora} italiane" + (f" di {n_oggi}" if settimanale else '') + f" è a **{P0} $**, {segno(v)}% rispetto alla chiusura di {n_ieri} ({p(val['Chiusura ieri'])} $).")
    c['intra'] = [f"Sono i livelli che chi fa day trading guarda ogni giorno: {'massimo, minimo e chiusura' if SPOT else 'massimo, minimo, chiusura e VWAP (il prezzo medio ponderato per i volumi)'} di {n_ieri}, {'apertura' if SPOT or LI.FERMA else 'apertura e VWAP'} di {n_oggi}, range di Asia e Londra, pivot e numeri tondi. Sono livelli osservati dove spesso il prezzo reagisce, non segnali. Dati alle {ora} italiane; l'ampiezza media giornaliera è di circa **{n(atr_g, 0)} $**."]
    for lato in ('sopra', 'sotto'):
        c['intra'].append(f"{lato.capitalize()} il prezzo ({P0} $), dal più vicino: {frase_gruppi(G[lato])}." if G[lato] else f"{lato.capitalize()} il prezzo non ci sono livelli intraday entro 120 $.")
    bias = ctx['bias']; et = {'15m': '15 minuti', '1h': '1 ora', '4h': '4 ore'}
    su = [et[k] for k, b in bias.items() if b['sopra_ema50'] and b['sopra_ema200'] is not False]; giu = [et[k] for k, b in bias.items() if not b['sopra_ema50'] and not b['sopra_ema200']]; mis = [e for e in et.values() if e not in su + giu]
    tono = 'rialzista' if len(su) == 3 else 'ribassista' if len(giu) == 3 else 'misto'
    med = lista([x for x in (f"sopra le medie a 50 e 200 periodi su {lista(su)}" if su else '', f"sotto le medie a 50 e 200 periodi su {lista(giu)}" if giu else '', f"tra le due medie su {lista(mis)}" if mis else '') if x])
    st = {}
    for k, b in bias.items(): st.setdefault(b['struttura'].replace('mista (massimi e minimi non concordi)', 'struttura mista').replace('non chiara', 'struttura non chiara'), []).append(et[k])
    rg = ctx['range_fatto_oggi']; q = rg / atr_g
    spazio = 'più della media, quindi gran parte del movimento abituale è già stata fatta' if q >= 1 else 'quasi tutto il movimento abituale' if q >= .8 else "quindi c'è ancora spazio per un movimento più ampio"
    pr = ctx['prima_ora']; pl = pr.get('Londra')
    c['intra'].append(f"Il contesto è {tono}: il prezzo è {med}; {'; '.join(f'{k} su {lista(x)}' for k, x in st.items())}. Il range di {n_oggi} è di {n(rg, 0)} $ contro una media di {n(atr_g, 0)} $, {spazio}."
                      + (f" La prima ora di Londra (9:00–10:00) ha fatto {p(pl['min'])}–{p(pl['max'])} $: la rottura di questo range è un riferimento osservato, non un segnale." if pl and not settimanale else ''))
    dm = lambda x: '/'.join(str(int(y)) for y in x['ultima_reazione'].split('/')[:2])
    def key(v): return lista([(f"**{p(x['livello'])} $**" if i < 2 else f"{p(x['livello'])} $") + f" (S{x['supporto']}, R{x['resistenza']}; {'ultima reazione ' if i == 0 else ''}{dm(x)})" for i, x in enumerate(v)]) if v else 'nessuno entro il 12%'
    c['key'] = [f"Sono livelli dove il prezzo ha già reagito sia da supporto sia da resistenza su 15m, 30m, 1h, 4h, giornaliero e settimanale (S = reazioni da supporto, R = da resistenza). Sopra il prezzo, dal più vicino: {key(sopra)}. Sotto il prezzo, dal più vicino: {key(sotto)}."]
    def posto(z): return 'sopra' if z['da'] > prezzo else 'sotto' if z['a'] < prezzo else 'dentro'
    def vicino(z):
        x = [y for y in liv if z['da'] - 4 <= y['prezzo'] <= z['a'] + 4]
        return '; livelli intraday vicini: ' + lista([nome(y['nome']) + ('' if y['nome'].startswith('Tondo') else f" {p(y['prezzo'])}") for y in sorted(x, key=lambda y: abs(y['prezzo'] - z['livello']))[:2]]) if x else ''
    if zone:
        pip = lambda z: round((z['a'] - z['da']) * 10); r = f"**{p(z0['da'])}–{p(z0['a'])} $**" if (z0 := zone[0]) else ''
        dove = {posto(z) for z in zone}; dt_ = f" {'entrambe ' if len(zone) == 2 else ''}{dove.pop()} il prezzo" if len(dove) == 1 and 'dentro' not in dove else ''
        larg = f"**{pip(zone[0])} pip**" + (' ciascuna' if len(zone) > 1 else '')
        t = f"{'Le zone di particolare attenzione, i rettangoli blu, sono ' + quanti(len(zone)) if len(zone) > 1 else 'La zona di particolare attenzione, il rettangolo blu, è una'},{dt_ + ' e' if dt_ else ''} larg{'he' if len(zone) > 1 else 'a'} {larg} (1 pip = 0,10 $, quindi {n(zone[0]['a'] - zone[0]['da'])} $): "
        t += lista([f"**{p(z['da'])}–{p(z['a'])} $** {'(il prezzo è già dentro) ' if posto(z) == 'dentro' else '' if dt_ else posto(z) + ' il prezzo, '}attorno al key level {p(z['livello'])} (S{z['supporto']}, R{z['resistenza']}{vicino(z)})" for z in zone]) + '.'
        for lato, v in (('Sopra', sopra), ('Sotto', sotto)):
            if v and not any(posto(z) in (lato.lower(), 'dentro') for z in zone): t += f" {lato} il prezzo nessuna zona: il primo key level è {p(v[0]['livello'])} $, a circa {n(abs(v[0]['livello'] - prezzo), 0)} $."
        c['key'].append(t + ' Sono livelli osservati, non segnali.')
    else: c['key'].append('Oggi nessun key level vicino al prezzo è confermato da almeno quattro timeframe: non ci sono zone di particolare attenzione.')
    # riquadro "In 30 secondi": dall'alto in basso come sul grafico
    def zriga(lato):
        z = sorted([z for z in zone if posto(z) == lato], key=lambda z: abs(z['livello'] - prezzo)); k = sopra if lato == 'sopra' else sotto
        if z: return f"**{p(z[0]['da'])}–{p(z[0]['a'])} $** ({round((z[0]['a'] - z[0]['da']) * 10)} pip), a {n(min(abs(z[0]['da'] - prezzo), abs(z[0]['a'] - prezzo)), 0)} $ dal prezzo" + (f"; più {'in alto' if lato == 'sopra' else 'in basso'} {p(z[1]['da'])}–{p(z[1]['a'])} $" if len(z) > 1 else '')
        return f"nessuna zona blu vicina; primo key level **{p(k[0]['livello'])} $**, a {n(abs(k[0]['livello'] - prezzo), 0)} $" if k else 'nessun livello vicino'
    dz = [z for z in zone if posto(z) == 'dentro']
    xz = lambda z: f"{p(round(z['da'] - sc))}–{p(round(z['a'] - sc))} $"
    per = {l: sorted([z for z in zone if posto(z) == l], key=lambda z: abs(z['livello'] - prezzo)) for l in ('sopra', 'sotto', 'dentro')}
    oss = [f"{lato} **{G[lato][0]['fascia']}** ({lista(G[lato][0]['nomi'][:2])})" for lato in ('sopra', 'sotto') if G[lato]]
    c['trenta'] = [f"Zona sopra: {zriga('sopra')}", f"Prezzo: **{P0} $** alle {ora}, contesto {tono}" + (f", dentro la zona {p(dz[0]['da'])}–{p(dz[0]['a'])} $" if dz else ''), f"Zona sotto: {zriga('sotto')}", f"Da osservare: i livelli più vicini, {' e '.join(oss)}"]
    c['xau'] = "Tutti i prezzi del Setup sono di **XAUUSD spot**, lo stesso riferimento dei CFD: le zone si riportano sul grafico così come sono. Tra un broker e l'altro può esserci una piccola differenza, di solito entro 1–2 $; il future sull'oro COMEX ha un prezzo diverso." if SPOT else None
    if not SPOT and not sc: c['xau'] = "Oggi i prezzi di XAUUSD spot non erano disponibili: quelli di questo articolo sono del future COMEX e non coincidono con quelli di un CFD."
    if sc and zone:                                                       # CFD (Gabriele 24/12): il suo grafico segue lo spot, i livelli sono sul future
        c['trenta'].insert(3, f"Su XAUUSD (CFD): " + '; '.join(f"{'dentro' if l == 'dentro' else l} {lista(['**' + xz(z) + '**' for z in per[l]])}" for l in ('sopra', 'dentro', 'sotto') if per[l]))
        c['xau'] = (f"Se usi un CFD su XAUUSD: oggi lo storico spot non era disponibile e i prezzi di questo articolo sono del future, che oggi sta circa **{sc} $ sopra** XAUUSD. Le stesse fasce diventano circa " + lista([f"**{xz(z)}**" for z in zone]) +
                    ". La differenza cambia ogni giorno e da broker a broker: controllala sul tuo grafico.")
    if macro:
        d, y = macro['dxy'], macro['tassi']; gg = '/'.join(str(int(x)) for x in y['data'].split('-')[:0:-1])
        c['dollaro'] = f"L'indice del dollaro è a **{n(d['ultimo'], 2)}**: {segno(d['var_1s'])}% in una settimana e {segno(d['var_1m'])}% in un mese. Il decennale USA è al **{n(y['10a'], 2)}%** ({gg}), {segno(y['10a_var_1s_pb'], 0)} punti base in una settimana e {segno(y['10a_var_1m_pb'], 0)} in un mese."
    lot = extra['lotti_rischio_1pct']['10000']['1 ATR']; ore = [x['ora'] for x in extra['ore_piu_mosse_italia'][:3]]
    c['orari'] = f"Gli orari storicamente più mossi sono le {lista(ore)}; alle 15:30 apre New York."
    c['lotti'] = f"ESEMPIO, non un consiglio: con un conto da 10.000 $, rischio 1% (100 $) e uno stop di 1 ATR giornaliero (circa {n(lot['stop_dollari'], 0)} $), il lotto sarebbe circa {n(lot['lotti'], 2)}."
    piv = {k: val['Pivot ' + k] for k in ('P', 'R1', 'S1')}
    c['tabella'] = [[f"Oro ({'XAUUSD spot' if SPOT else 'future'}), {adesso.day}/{adesso.month} {ora}", f"{P0} $ (min–max {p(lo['l'])}–{p(hi['h'])} $)"], [f'Seduta di {n_ieri} ({prec.day}/{prec.month})', f"chiusura {p(val['Chiusura ieri'])} $ (min–max {p(val['Min ieri'])}–{p(val['Max ieri'])} $)"],
        *[[f'Livelli intraday {l}', ' · '.join(g['fascia'] for g in G[l][:3])] for l in ('sopra', 'sotto') if G[l]],
        ['Key level', ' · '.join(f"{l} {p(v[0]['livello'])} $ (S{v[0]['supporto']}, R{v[0]['resistenza']})" for l, v in (('sopra', sopra), ('sotto', sotto)) if v)],
        ['Pivot giornaliero', ' · '.join(f'{k} {p(x)}' for k, x in piv.items())]]
    if macro: c['tabella'] += [['Indice del dollaro', n(macro['dxy']['ultimo'], 2)], [f'Decennale USA ({gg})', n(macro['tassi']['10a'], 2) + '%']]
    c['guardare'] = [f"{l.capitalize()} il prezzo: {G[l][0]['fascia']} ({lista(G[l][0]['nomi'][:3])})" + (''.join(f", poi la zona {p(z['da'])}–{p(z['a'])} $ (50 pip)" for z in sorted([z for z in zone if posto(z) == l], key=lambda z: abs(z['livello'] - prezzo))[:1])) + '.' for l in ('sopra', 'sotto') if G[l]]
    tz = lambda z: f"{p(round(z['da']))}–{p(round(z['a']))} $"
    lati = {posto(z) for z in zone}; uno = len(lati) == 1 and 'dentro' not in lati
    z2 = f"con {quanti(len(zone))} zon{'e' if len(zone) > 1 else 'a'} da 50 pip " + (f"{posto(zone[0])} il prezzo, a " + lista([tz(z) for z in zone]) if uno else 'a ' + lista([tz(z) + (' (il prezzo è dentro)' if posto(z) == 'dentro' else ' ' + posto(z)) for z in zone])) if zone else ''
    if len(zone) > 2:                                                     # titolo corto: solo la più vicina per lato
        pr = [(l, per[l][0]) for l in ('sopra', 'dentro', 'sotto') if per[l]]
        z2 = f"con {quanti(len(zone))} zone da 50 pip; le più vicine sono " + lista([tz(z) + (' (il prezzo è dentro)' if l == 'dentro' else ' ' + l) for l, z in pr])
    c['titolo_proposto'] = f"Setup XAU{' della settimana' if settimanale else ''}: l'oro a {p(round(prezzo))} $, {z2}".rstrip(', ')
    c['zone'] = zone; c['prezzo'] = round(prezzo, 1); c['fut'] = []; c['g_fut'] = None
    # secondo grafico: le stesse zone calcolate sul future (Gabriele 24/12: "metti sia il future che xau in due grafici diversi", per confrontarle: zone_confronto.py)
    if SPOT:
        try:
            r = subprocess.run([sys.executable, os.path.join(QUI, 'livelli_chiave.py'), *([ID + '-fut'] if immagini else [])], capture_output=True, text=True, timeout=180, env=dict(os.environ, ORO_FONTE='future'))
            fu = json.loads(r.stdout); zf = fu['zone_attenzione']; pf = fu['prezzo']; c['g_fut'] = fu.get('riga_corpo')
            lato = lambda z: 'sopra' if z['da'] > pf else 'sotto' if z['a'] < pf else 'dentro'
            grp = [(l, sorted([z for z in zf if lato(z) == l], key=lambda z: abs(z['livello'] - pf))) for l in ('sopra', 'dentro', 'sotto')]
            if zf: c['fut'] = [f"Zone sul future COMEX, che quota **{p(pf)} $**: " + '; '.join((f"{l} il prezzo " if l != 'dentro' else 'il prezzo è già dentro ') + lista([f"**{p(z['da'])}–{p(z['a'])} $** (S{z['supporto']}, R{z['resistenza']})" for z in v]) for l, v in grp if v)
                               + ". Sono calcolate con lo stesso metodo ma su un altro prezzo, quindi i numeri non coincidono con quelli di XAUUSD: non vanno mescolati sullo stesso grafico senza saperlo."]
        except Exception as e: print('ATTENZIONE: zone sul future non disponibili, il Setup esce solo con XAUUSD:', str(e)[:200])
    if immagini:
        from PIL import Image
        Image.open(png).convert('RGB').save(os.path.join(COP, ID + '.jpg'), quality=90)
        c['copertina'] = lancia('carica_copertina.py', ID).split()[-1]
        c['g_intra'] = LI.grafico(B, prezzo, LI.fondi(liv), ID, oggi); c['g_key'] = LC.grafico(S, prezzo, sopra, sotto, ID, zone); c['g_macro'] = macro['righe_corpo']
        ims = [Image.open(os.path.join(COP, f'{ID}{x}.jpg')).convert('RGB') for x in ('', '-dxy', '-tassi', '-intra', '-key', '-fut-key') if os.path.exists(os.path.join(COP, f'{ID}{x}.jpg'))]
        f = Image.new('RGB', (1500, 290 + 605 * len(ims[3:])), '#444')
        for i, im in enumerate(ims[:3]): f.paste(im.resize((492, 277)), (i * 500 + 4, 4))
        for i, im in enumerate(ims[3:]): f.paste(im.resize((1492, 600)), (4, 290 + i * 605))
        f.save(os.path.join(DIR, 'grafici.jpg'), quality=88)
    json.dump(c, open(os.path.join(DIR, 'bozza.json'), 'w'), ensure_ascii=False, indent=1)
    for k in ('titolo_proposto', 'oro', 'intra', 'key', 'fut', 'trenta', 'dollaro', 'orari', 'tabella'): print(k.upper(), '→', c.get(k))
    print('CONTESTO →', extra['medie'], 'atr', extra['atr_14'], 'settimana', extra['settimana_in_corso'])

def db(sql):
    r = urllib.request.Request('https://api.supabase.com/v1/projects/swlztverwfgdgchgpudt/database/query', data=json.dumps({'query': sql}).encode(),
        headers={'Authorization': 'Bearer ' + os.environ['SUPABASE_ACCESS_TOKEN'].replace(' ', ''), 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'})
    return json.load(urllib.request.urlopen(r, timeout=60))

def controlla(titolo, sommario, corpo, guardare, fonti, tabella):
    err, t = [], '\n'.join([titolo, sommario] + [x for x in corpo if not x.startswith('GRAFICO|')] + guardare + [' '.join(r) for r in tabella])
    if not titolo.startswith('Setup XAU'): err.append('il titolo deve cominciare con "Setup XAU"')
    for m in re.finditer(r"\b(comprare|compra|vendere|vendi|take profit|stop loss|target|obiettivo di prezzo|entrare (?:long|short)|long|short)\b", t, re.I): err.append(f'parola vietata: {m.group(0)}')
    for m in re.finditer(r'(?<![\w/–])-\d', t): err.append('usa il segno − e non il trattino: ' + t[max(0, m.start() - 15):m.end() + 8])
    if re.search(r'\d\.\d{1,2}(?!\d)\s*[%$]', t): err.append('numero con il punto decimale')
    if len(fonti) < 3 or any(set(f) != {'nome', 'url'} for f in fonti): err.append('servono almeno 3 fonti {nome,url}')
    if sum('investing.com' in f['url'] for f in fonti) > 1: err.append('massimo una fonte Investing.com')
    for w in ('PCE', 'CPI', 'PPI', 'payroll', 'PIL', 'attese degli economisti'):
        if re.search(r'\b' + w, t): print('attenzione: nel Setup compare', w, '(ammessa solo la frase che rimanda all\'articolo dei dati)')
    return err

def pubblica(ID, DIR, prova):
    c, t = json.load(open(os.path.join(DIR, 'bozza.json'))), json.load(open(os.path.join(DIR, 'testi.json')))
    due = lambda x: [x] if isinstance(x, str) else list(x or [])
    corpo = ['IN 30 SECONDI', *c['trenta'], "COSA HA FATTO L'ORO", ' '.join([c['oro'], *due(t.get('oro'))]), 'LIVELLI INTRADAY', *c['intra'], c['g_intra'], 'KEY LEVEL DEL GIORNO', c['key'][0], ' '.join([c['key'][1], *due(t.get('zone'))]), *due(c.get('xau')), c['g_key'], *(['KEY LEVEL SUL FUTURE', *c['fut'], *due(c.get('g_fut'))] if c.get('fut') else []),
             'DOLLARO E RENDIMENTI: COSA DICONO', c['dollaro'], *due(t['dollaro']), *c['g_macro'], 'COSA MUOVE IL MERCATO', *due(t['mercato']), 'SCENARI', *due(t['scenari']), 'ORARI E LOTTI', ' '.join([t.get('orari') or c['orari'], c['lotti']]), AVVISO]
    titolo = t.get('titolo') or c['titolo_proposto']
    err = controlla(titolo, t['sommario'], corpo, c['guardare'], t['fonti'], c['tabella'])
    if err: raise SystemExit('NON pubblicato:\n- ' + '\n- '.join(err))
    if prova: print(json.dumps(dict(titolo=titolo, corpo=corpo), ensure_ascii=False, indent=1)); return
    e = lambda s: s.replace("'", "''"); j = lambda o: e(json.dumps(o, ensure_ascii=False))
    db(f"insert into public.notizie (id,data,categoria,titolo,sommario,corpo,da_guardare,fonti,tabella,copertina) values ('{ID}','{ID[:10]}','setup','{e(titolo)}','{e(t['sommario'])}','{j(corpo)}'::jsonb,'{j(c['guardare'])}'::jsonb,'{j(t['fonti'])}'::jsonb,'{j(c['tabella'])}'::jsonb,'{c['copertina']}') on conflict (id) do nothing")
    print('pubblicato:', db(f"select id, jsonb_array_length(corpo) parti, jsonb_array_length(fonti) fonti, copertina is not null copertina, creato from notizie where id='{ID}'"))
    g = lambda *a: subprocess.run(['git', '-C', RADICE, *a], capture_output=True, text=True)
    g('add', *[f for x in ('', '-intra', '-key', '-fut-key', '-dxy', '-tassi') if os.path.exists(f := os.path.join(COP, f'{ID}{x}.jpg'))]); g('commit', '-m', f'Copertina e grafici {ID}')
    ramo = g('rev-parse', '--abbrev-ref', 'HEAD').stdout.strip(); q = g('push', '-u', 'origin', ramo)
    if q.returncode: g('fetch', 'origin', ramo); g('merge', '--no-edit', 'FETCH_HEAD'); q = g('push', '-u', 'origin', ramo)
    print('immagini salvate nel repository' if not q.returncode else 'push non riuscito: ' + q.stderr[-200:])

if __name__ == '__main__':
    if len(sys.argv) < 4: raise SystemExit(open(__file__).read().split('import datetime')[0])
    if sys.argv[1] == 'prepara': prepara(sys.argv[2], sys.argv[3], '--senza-immagini' not in sys.argv)
    else: pubblica(sys.argv[2], sys.argv[3], '--prova' in sys.argv)
