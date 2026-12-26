# Copertina illustrata di Riskly News (Gabriele, 3 novembre 2026): una scena disegnata per argomento, titolo e numero chiave.
# Niente persone reali e niente foto inventate.
# uso: python3 notizie/illustra.py ID SCENA CATEGORIA "TITOLO" ["NUMERO"] [uscita.jpg]
# SCENE: fed, bce, lingotti, setup (candele), petroliera, fabbrica, calendario, capitol, dollaro, lavoro, inflazione, borsa
#   oro → lingotti · Setup XAU → setup · Fed e tassi USA → fed · BCE → bce · petrolio, Iran, Hormuz → petroliera
#   ISM, industria → fabbrica · payrolls, JOLTS, sussidi → lavoro · CPI, PCE, PPI → inflazione
#   elezioni, Congresso, Casa Bianca → capitol · dollaro → dollaro · Borsa, indici → borsa · la settimana → calendario
import json, os, subprocess, sys
QUI = os.path.dirname(os.path.abspath(__file__))
ID, SCENA, CAT, TIT = sys.argv[1:5]
NUM = sys.argv[5] if len(sys.argv) > 5 else ''
OUT = sys.argv[6] if len(sys.argv) > 6 else os.path.join(QUI, '..', 'nuovo', 'news', 'copertine', ID + '.jpg')
COLORE = {'Straordinarie': '#C62F3B', 'Dato appena uscito': '#C62F3B', 'Fed': '#1D4FC4', 'Tassi e banche centrali': '#1D4FC4', 'Dollaro': '#0F8A4F'}.get(CAT, '')
TAG = json.loads(os.environ['TAG']) if os.environ.get('TAG') else None   # es. TAG='["+0,3%","+0,4%","CPI"]' per i cartellini del carrello
GIORNO = int(os.environ['GIORNO']) if os.environ.get('GIORNO') else 4   # calendario: giorno evidenziato, 0 = lunedì … 4 = venerdì
# SCENA può essere anche una foto: il file o l'indirizzo dell'immagine di Higgsfield (Gabriele, 26/12: «Fai delle copertine belle»); 1 credito a immagine, segnato nel registro
FOTO = ''
if SCENA.startswith('http') or os.path.exists(SCENA):
    import base64, datetime, urllib.request
    raw = urllib.request.urlopen(urllib.request.Request(SCENA, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read() if SCENA.startswith('http') else open(SCENA, 'rb').read()
    FOTO = 'data:image/' + ('jpeg' if raw[:2] == b'\xff\xd8' else 'png') + ';base64,' + base64.b64encode(raw).decode()
    if SCENA.startswith('http'):
        reg = os.path.join(QUI, 'higgsfield_registro.json'); R = json.load(open(reg))
        if not any(x.get('src') == SCENA for x in R): R.append({'data': datetime.date.today().isoformat(), 'id': ID, 'src': SCENA, 'crediti': 1}); json.dump(R, open(reg, 'w'), ensure_ascii=False, indent=0)
        m = datetime.date.today().isoformat()[:7]; print('crediti Higgsfield del mese:', sum(x['crediti'] for x in R if x['data'].startswith(m)), '/ 100')
dati = dict(foto=FOTO, scena=SCENA, categoria=CAT, titolo=TIT, numero=NUM, colore=COLORE, tag=TAG, giorno=GIORNO)
js = f"""const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage({{ viewport: {{ width: 1600, height: 900 }} }});
  await p.goto('file://{QUI}/illustrazione.html'); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(d => window.disegna(d), JSON.parse(require('fs').readFileSync(0, 'utf8'))); await p.waitForTimeout({500 if FOTO else 150});
  await p.screenshot({{ path: {json.dumps(OUT)}, type: 'jpeg', quality: 86 }}); await b.close(); }})();"""
os.makedirs(os.path.dirname(OUT), exist_ok=True)
subprocess.run(['node', '-e', js], input=json.dumps(dati), text=True, check=True, env=dict(os.environ, NODE_PATH='/opt/node22/lib/node_modules'))
print(OUT)
