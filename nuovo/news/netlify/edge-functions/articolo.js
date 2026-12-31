// Riskly News: indirizzi veri per gli articoli (/a/<id>) e mappa del sito per Google (/sitemap.xml).
// La pagina è sempre index.html: qui si riempiono titolo, descrizione, anteprima per i social e testo leggibile
// senza JavaScript. Poi il sito la ridisegna da solo. Si usa solo la chiave pubblica: esce solo quello che può leggere chiunque.
const SITO = 'https://news.riskly.trade';
const SB = 'https://swlztverwfgdgchgpudt.supabase.co/rest/v1/';
const KEY = 'sb_publishable_j9bujIvCEz6x21yYoCODPw_lIZCJrIR';

export const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const evid = (h) => h.replace(/\*\*(.+?)\*\*/g, '<mark>$1</mark>');
const eTitolo = (p) => p.length < 90 && p === p.toUpperCase() && /[A-ZÀ-Ü]{3}/.test(p) && !p.startsWith('GRAFICO|');
const IMG = /^https:\/\/swlztverwfgdgchgpudt\.supabase\.co\/storage\/v1\/object\/public\/copertine\/[\w.?=-]+$/;

async function leggi(query) {
  const r = await fetch(SB + query, { headers: { apikey: KEY }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error('supabase ' + r.status);
  return r.json();
}

function corpoHtml(corpo) {
  return corpo.map((p) => {
    if (eTitolo(p)) return `<h2 class="par">${esc(p[0] + p.slice(1).toLowerCase())}</h2>`;
    if (p.startsWith('GRAFICO|')) {
      const [, u, ...d] = p.split('|');
      return IMG.test(u) ? `<figure class="graf"><img src="${esc(u)}" alt="${esc(d.join('|'))}" loading="lazy"><figcaption>${esc(d.join('|'))}</figcaption></figure>` : '';
    }
    return `<p>${evid(esc(p))}</p>`;
  }).join('');
}

export function riempi(html, a, pieno) {
  const url = `${SITO}/a/${encodeURIComponent(a.id)}`, img = IMG.test(a.copertina || '') ? a.copertina : SITO + '/icon-512.png';
  const dati = {
    '@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.titolo, description: a.sommario, image: [img], inLanguage: 'it',
    datePublished: a.creato || a.data, mainEntityOfPage: url, isAccessibleForFree: !!pieno,
    author: { '@type': 'Organization', name: 'Riskly News', url: SITO }, publisher: { '@type': 'Organization', name: 'Riskly', logo: { '@type': 'ImageObject', url: SITO + '/icon-512.png' } },
  };
  if (!pieno) dati.hasPart = { '@type': 'WebPageElement', isAccessibleForFree: false, cssSelector: '.muro' };
  const testa = `<title>${esc(a.titolo)} · Riskly News</title>
<meta name="description" content="${esc(a.sommario)}">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="Riskly News"><meta property="og:type" content="article"><meta property="og:locale" content="it_IT"><meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(a.titolo)}"><meta property="og:description" content="${esc(a.sommario)}"><meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(dati).replace(/</g, '\\u003c')}</script>`;
  const pezzo = `<article class="pezzo"><h1>${esc(a.titolo)}</h1><p class="somm">${esc(a.sommario)}</p>${a.copertina ? `<img class="cop" src="${esc(img)}" alt="" width="1600" height="900">` : ''}${
    pieno ? corpoHtml(pieno.corpo || []) : `<section class="muro"><h2>Leggi tutto gratis per 7 giorni</h2><p>L'articolo completo, con "Da guardare" e le fonti, si apre con la registrazione: 7 giorni gratis, senza carta. Poi 6,99 € al mese, solo se ti abboni.</p></section>`}</article>`;
  return html
    .replace(/<title>[\s\S]*?<\/title>/, () => testa)
    .replace(/<meta name="description" content="Ogni giorno[^>]*>\n?/, '')
    .replace(/<link rel="canonical" href="https:\/\/news\.riskly\.trade\/">\n?/, '')
    .replace(/<meta property="og:site_name" content="Riskly News"><meta property="og:type" content="website">[^\n]*\n/, '')
    .replace(/<meta property="og:title" content="Riskly News · oro[^\n]*\n/, '')
    .replace(/<main id="vista">[\s\S]*?<\/main>/, () => `<main id="vista" class="v-articolo">${pezzo}</main>`)
    .replace('<body>', '<body class="in-articolo">');
}

export function mappa(righe) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${SITO}/</loc></url>\n${
    righe.map((a) => `<url><loc>${SITO}/a/${esc(encodeURIComponent(a.id))}</loc><lastmod>${esc(a.data)}</lastmod></url>`).join('\n')}\n</urlset>\n`;
}

export default async (req, context) => {
  const u = new URL(req.url);
  if (u.pathname === '/sitemap.xml') {
    try {
      const righe = await leggi('notizie_anteprima?select=id,data&order=data.desc&limit=5000');
      return new Response(mappa(righe), { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
    } catch { return new Response('Riprova tra poco', { status: 503, headers: { 'retry-after': '600' } }); }
  }
  const base = await fetch(new URL('/index.html', u.origin));
  const html = await base.text();
  const pagina = (corpo, stato) => new Response(corpo, { status: stato, headers: {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate',
    'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN', 'referrer-policy': 'strict-origin-when-cross-origin' } });
  let id = ''; try { id = decodeURIComponent(u.pathname.slice(3).replace(/\/$/, '')); } catch { /* indirizzo rotto */ }
  if (!/^[\w-]{3,140}$/.test(id)) return pagina(html, 404);
  try {
    const q = 'id=eq.' + encodeURIComponent(id);
    const [ante, intero] = await Promise.all([
      leggi('notizie_anteprima?select=*&' + q),
      leggi('notizie?select=corpo&' + q).catch(() => []),
    ]);
    if (!ante[0]) return pagina(html, 404);
    return pagina(riempi(html, ante[0], intero[0]), 200);
  } catch (e) { console.error(e); return pagina(html, 200); }   // database lento: il sito si carica lo stesso
};

export const config = { path: ['/a/*', '/sitemap.xml'] };
