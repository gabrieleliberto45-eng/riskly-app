# Sito 3D di Riskly
- `modelli.js`: le macchine 3D (una per software, più conto, journal e corsi).
- `mondo.js`: la home (camera che segue lo scorrimento) e i modelli singoli delle altre pagine.
- **Due versioni:** giorno (di base) e notte. Notte = `class="notte"` su `<html>`; stile in fondo a `tredi.css`.
- Compilare (fuori dal repo, con `npm i three esbuild`):
  `NODE_PATH=$PWD/node_modules npx esbuild …/nuovo/3d/mondo.js --bundle --minify --format=iife --global-name=Riskly3D --outfile=…/nuovo/riskly/js/mondo3d.js`
  poi alzare `?v=` in `nuovo/riskly/js/tredi.js`.
- `immagini.js`: copertine `*-v5` dagli stessi modelli. `anteprima.py`: anteprima privata senza accesso e pagamenti.
- `nuovo/riskly/js/tredi.js` accende il 3D; `nuovo/riskly/tredi.css` è la grafica. Senza WebGL restano le immagini `*-v5.webp`.
