# Confronto tra le zone calcolate su XAUUSD e quelle calcolate sul future (Gabriele 24/12: "dopo una settimana vediamo quale è migliore per la mia operatività").
# uso: python3 notizie/zone_confronto.py AAAA-MM-GG AAAA-MM-GG   (primo e ultimo giorno dei Setup) → tabella a schermo, da raccontare a Gabriele in chat, non negli articoli.
# Tre conti, con le regole di zone_esiti.py: zone XAUUSD sul prezzo XAUUSD; zone del future COPIATE COSÌ COME SONO su XAUUSD (è come le usa lui sul CFD); zone del future sul prezzo del future.
# In più: zone a caso della stessa larghezza e alla stessa distanza, per capire se la differenza è solo fortuna. Le candele XAUUSD a 5 minuti coprono 9 giorni: va lanciato entro la settimana.
import datetime as dt, json, random, re, sys
from zone_esiti import zone, candele, esito, db, IT
def zone_future(corpo):
    for x in corpo:
        if x.startswith('Zone sul future COMEX'):
            v = [tuple(float(y.replace('.', '').replace(',', '.')) for y in m) for m in re.findall(r'(\d\.\d{3}(?:,\d)?)–(\d\.\d{3}(?:,\d)?)', x)]
            return [z for z in v if 4 <= z[1] - z[0] <= 7]
    return []
def conta(v):
    t = [x for x in v if x['esito'] not in ('non toccata', 'senza dati')]; k = sum(x['esito'] == 'ha reagito' for x in t)
    return f"zone {len(v)}, toccate {len(t)}, reagito {k} ({100 * k / len(t):.0f}%), superate {sum(x['esito'] == 'superata' for x in t)}" if t else f'zone {len(v)}, nessuna toccata'
if __name__ == '__main__':
    art = db(f"select id, data, creato, corpo from notizie where categoria='setup' and data between '{dt.date.fromisoformat(sys.argv[1])}' and '{dt.date.fromisoformat(sys.argv[2])}' order by data")
    S, F = candele(True), candele(); R = {k: [] for k in ('XAUUSD su XAUUSD', 'future copiate su XAUUSD', 'future sul future', 'a caso su XAUUSD')}; rnd = random.Random(1)
    for x in art:
        zx, zf = zone(x['corpo']), zone_future(x['corpo'])
        if not zf: print(x['id'], 'senza zone del future: saltato'); continue
        da = dt.datetime.fromisoformat(x['creato'].replace(' ', 'T')[:19] + '+00:00').astimezone(IT); d = dt.date.fromisoformat(x['data'])
        fino = dt.datetime.combine(d + dt.timedelta(days=1), dt.time(10, 50), IT) if d.weekday() == 6 else dt.datetime.combine(d, dt.time(22), IT)
        for k, B, zz in (('XAUUSD su XAUUSD', S, zx), ('future copiate su XAUUSD', S, zf), ('future sul future', F, zf)):
            for a, b in zz:
                e = esito(B, a, b, da, fino); R[k].append(e); print(x['data'], k, f'{a}–{b}', e['esito'], e.get('dollari', ''), str(e.get('quando', ''))[11:16])
        for a, b in zx * 50:
            q = rnd.choice((-1, 1)) * rnd.uniform(8, 35); R['a caso su XAUUSD'].append(esito(S, a + q, b + q, da, fino))
    print()
    for k, v in R.items(): print(k, '→', conta(v))
