// Riskly · newsletter con doppia conferma
//
//   POST { azione: "iscrivi", email, consenso: true, origine, sito }   → manda l'email di conferma
//   POST { azione: "conferma", token }                                  → conferma e manda la guida
//   POST { azione: "disiscrivi", token }  (anche ?azione=disiscrivi&t=TOKEN, per List-Unsubscribe one-click)
// Pubblicata SENZA verifica JWT (la chiama il browser). Segreto richiesto: RESEND_API_KEY
// (chiave Resend con solo "Sending access", limitata a mail.riskly.trade).
// Senza chiave o senza indirizzo postale la funzione NON raccoglie nessuna email (503).

import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const RESEND = Deno.env.get("RESEND_API_KEY") ?? "";
const ORIGINI = ["https://strumenti.riskly.trade", "https://riskly.trade"];
const FN = "https://swlztverwfgdgchgpudt.supabase.co/functions/v1/newsletter";
const PAGINA = "https://riskly.trade/newsletter.html";
const MITTENTE = "Riskly <noreply@mail.riskly.trade>";
// Dati del titolare per il piè di pagina (obbligatori nelle email promozionali). Indirizzo: solo qui, in piccolo; non va messo in evidenza sul sito (Gabriele).
const INDIRIZZO = "Via Caravaggio 1, 24050 Zanica (BG)";
const TITOLARE = "Gabriele Liberto · Ditta individuale · P. IVA 04948840162";
const CONSENSO_TESTO = "Voglio ricevere la guida gratuita e le email di Riskly sulla gestione del rischio nel trading e sui suoi prodotti. Posso disiscrivermi in ogni momento.";
const AVVISO = "Contenuto educativo, non è consulenza finanziaria. Il trading con leva comporta un alto rischio di perdita del capitale.";

function cors(req: Request) {
  const o = req.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin": ORIGINI.includes(o) ? o : ORIGINI[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Vary": "Origin",
  };
}
const risposta = (req: Request, s: number, b: unknown) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors(req), "Content-Type": "application/json" } });

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const nuovoToken = () => crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");

function pagina(corpo: string, token: string, promo: boolean) {
  const piede = `<hr style="border:none;border-top:1px solid #ddd;margin:24px 0">
<p style="font-size:12px;color:#666;line-height:1.6">${esc(TITOLARE)}${INDIRIZZO ? " · " + esc(INDIRIZZO) : ""}<br>
${promo ? `Ricevi questa email perché hai chiesto la guida su riskly.trade. <a href="${PAGINA}?u=${token}">Disiscriviti</a>.<br>` : ""}${esc(AVVISO)}</p>`;
  return `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:560px;margin:auto;color:#15181B;line-height:1.6">${corpo}${piede}</div>`;
}

async function invia(a: string, oggetto: string, html: string, token: string) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": "Bearer " + RESEND, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: MITTENTE, to: [a], reply_to: "info@riskly.trade", subject: oggetto, html,
      headers: {
        "List-Unsubscribe": `<${FN}?azione=disiscrivi&t=${token}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    }),
  });
  if (!r.ok) throw new Error("resend " + r.status + " " + (await r.text()).slice(0, 200));
}

const pulsante = (url: string, t: string) =>
  `<p><a href="${url}" style="display:inline-block;background:#15181B;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">${esc(t)}</a></p>`;

async function emailConferma(a: string, token: string) {
  await invia(a, "Conferma la tua iscrizione a Riskly",
    pagina(`<p>Ciao,</p><p>hai chiesto la guida «Le 7 regole di rischio» sul sito Riskly. Per riceverla conferma la tua email:</p>
${pulsante(PAGINA + "?c=" + token, "Conferma l'iscrizione")}
<p>Se non sei stato tu, ignora questo messaggio: non ti scriveremo più.</p><p>Il team Riskly</p>`, token, false), token);
}

async function emailBenvenuto(a: string, token: string) {
  await invia(a, "La tua guida «Le 7 regole di rischio»",
    pagina(`<p>Ciao,</p><p>grazie per esserti iscritto. Ecco la guida:</p>
${pulsante("https://riskly.trade/guida-7-regole.pdf", "Scarica la guida")}
<p>Se leggi solo una regola, leggi questa: <b>decidi quanto vuoi perdere prima di entrare, non dopo.</b></p>
<p>Il calcolatore del lotto è gratis e senza registrazione: <a href="https://strumenti.riskly.trade/?da=email-1">strumenti.riskly.trade</a></p>
<p>Il team Riskly</p>`, token, true), token);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });
  if (req.method !== "POST") return risposta(req, 405, { errore: "metodo" });
  const url = new URL(req.url);
  let j: any = {};
  try { j = await req.json(); } catch { /* il one-click di Gmail non ha corpo */ }
  const azione = j?.azione || url.searchParams.get("azione");

  if (azione === "disiscrivi") {
    const t = String(j?.token || url.searchParams.get("t") || "");
    if (t.length < 20) return risposta(req, 400, { errore: "token" });
    await db.from("newsletter_iscritti").update({ stato: "disiscritto", disiscritto_il: new Date().toISOString() }).eq("token", t);
    return risposta(req, 200, { ok: true });
  }

  if (azione === "conferma") {
    const t = String(j?.token || "");
    if (t.length < 20) return risposta(req, 400, { errore: "token" });
    const { data } = await db.from("newsletter_iscritti").select("*").eq("token", t).limit(1);
    const r = data && data[0];
    if (!r) return risposta(req, 404, { errore: "non trovato" });
    if (r.stato === "disiscritto") return risposta(req, 410, { errore: "disiscritto" });
    if (r.stato === "da_confermare") {
      if (!RESEND || !INDIRIZZO) return risposta(req, 503, { errore: "non attivo" });
      await db.from("newsletter_iscritti").update({ stato: "confermato", confermato_il: new Date().toISOString() }).eq("id", r.id);
      try { await emailBenvenuto(r.email, r.token); } catch (e) { console.error(e); }
    }
    return risposta(req, 200, { ok: true });
  }

  if (azione === "iscrivi") {
    if (!RESEND || !INDIRIZZO) return risposta(req, 503, { errore: "non attivo" });
    if (j?.sito) return risposta(req, 200, { ok: true });                       // trappola per i bot
    const email = String(j?.email || "").trim().toLowerCase();
    if (!EMAIL.test(email) || email.length > 254) return risposta(req, 400, { errore: "email" });
    if (j?.consenso !== true) return risposta(req, 400, { errore: "consenso" });
    const ora = Date.now();
    const { count } = await db.from("newsletter_iscritti").select("id", { count: "exact", head: true })
      .gte("creato", new Date(ora - 60_000).toISOString());
    if ((count ?? 0) > 30) return risposta(req, 429, { errore: "troppe richieste" });

    const origine = String(j?.origine || "").slice(0, 60);
    const { data } = await db.from("newsletter_iscritti").select("*").ilike("email", email).limit(1);
    const r = data && data[0];
    let token: string;
    if (!r) {
      token = nuovoToken();
      const { error } = await db.from("newsletter_iscritti").insert({ email, token, origine, consenso_testo: CONSENSO_TESTO });
      if (error) return risposta(req, 500, { errore: "salvataggio" });
    } else if (r.stato === "confermato") {
      return risposta(req, 200, { ok: true });                                    // niente informazioni su chi è già iscritto
    } else if (r.ultimo_invio && ora - new Date(r.ultimo_invio).getTime() < 10 * 60_000) {
      return risposta(req, 200, { ok: true });
    } else {
      token = nuovoToken();
      await db.from("newsletter_iscritti").update({
        stato: "da_confermare", token, origine, consenso_testo: CONSENSO_TESTO,
        consenso_il: new Date().toISOString(), disiscritto_il: null,
      }).eq("id", r.id);
    }
    try {
      await emailConferma(email, token);
      await db.from("newsletter_iscritti").update({ ultimo_invio: new Date().toISOString() }).eq("token", token);
    } catch (e) { console.error(e); return risposta(req, 502, { errore: "invio" }); }
    return risposta(req, 200, { ok: true });
  }
  return risposta(req, 400, { errore: "azione" });
});
