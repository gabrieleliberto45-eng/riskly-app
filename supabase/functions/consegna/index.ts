// Riskly · consegna automatica dopo il pagamento
//
//   POST { id }                  → la chiama il database quando un acquisto diventa "attivo": manda l'email al cliente
//   POST { azione: "giro" }      → ogni 10 minuti: riprova le email non partite, avvisa chi aspettava un file
//   POST { azione: "gruppo", gruppo } + accesso del cliente → link Telegram personale, valido per una persona
//   POST { azione: "telegram" } / { azione: "telegram-salva", gruppo, chat } + accesso del gestore
// Le prime due non hanno bisogno di un segreto: leggono tutto dal database e ogni email parte una volta sola.
// Segreti: RESEND_API_KEY; TELEGRAM_BOT_TOKEN (facoltativo: senza, l'area clienti usa i link di prima).
// Pubblicata SENZA verifica JWT.

import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const RESEND = Deno.env.get("RESEND_API_KEY") ?? "";
const TG = Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "";
const GESTORE = "gabrieleliberto1212@gmail.com";
const AREA = "https://riskly.trade/download.html";
const TENTATIVI = 6;

const cors = { "Access-Control-Allow-Origin": "https://riskly.trade", "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const risposta = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const codice = (p: string) => p.replace(/[^A-Za-z]/g, "").toLowerCase();

function tipo(p: string) {
  if (/^journal/i.test(p)) return "journal";
  if (/^riskly news/i.test(p)) return "news";
  if (/corso|corsi/i.test(p)) return "corso";
  return "software";
}
const NOMI: Record<string, string> = { "Videocorso": "Corso di gestione del rischio", "Corso Analisi fondamentale": "Corso di analisi fondamentale", "Pacchetto corsi": "Pacchetto dei due corsi" };

async function fileDi(prodotto: string) {
  const c = codice(prodotto);
  for (const v of ["mt4", "mt5"]) {
    const { data, error } = await db.storage.from("software").list(`${c}/${v}`, { limit: 5 });
    if (error) throw new Error("archivio: " + error.message);
    if ((data || []).some((f) => f.id)) return true;
  }
  return false;
}

async function manda(a: string, oggetto: string, html: string) {
  if (!RESEND) throw new Error("manca RESEND_API_KEY");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { "Authorization": "Bearer " + RESEND, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "Riskly <noreply@mail.riskly.trade>", to: [a], reply_to: "supporto@riskly.trade", subject: oggetto, html }),
  });
  if (!r.ok) throw new Error("resend " + r.status + " " + (await r.text()).slice(0, 200));
}
const btn = (u: string, t: string) => `<p style="margin:22px 0"><a href="${u}" style="display:inline-block;background:#12263F;color:#fff;padding:13px 22px;border-radius:8px;text-decoration:none;font-weight:600">${t}</a></p>`;
const lista = (v: string[]) => `<ol style="padding-left:20px">${v.map((x) => `<li style="margin:8px 0">${x}</li>`).join("")}</ol>`;
const foglio = (corpo: string) => `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:560px;margin:auto;color:#15181B;line-height:1.6">${corpo}
<p>Serve aiuto? Rispondi a questa email.</p><p>Il team Riskly</p>
<hr style="border:none;border-top:1px solid #ddd;margin:24px 0"><p style="font-size:12px;color:#666">Gabriele Liberto · Ditta individuale · P. IVA 04948840162 · Via Caravaggio 1, 24050 Zanica (BG)<br>Email di servizio sul tuo acquisto. Il trading con leva comporta un alto rischio di perdita del capitale.</p></div>`;

function testo(o: any, conFile: boolean) {
  const nome = esc(NOMI[o.prodotto] || o.prodotto), t = tipo(o.prodotto);
  let passi = "", link = btn(AREA, "Apri l'area clienti");
  if (t === "software") {
    passi = lista([
      conFile ? "<b>Scarica il file</b> per MetaTrader 4 o 5 dall'area clienti." : "<b>Il file arriva nell'area clienti</b> entro 24 ore lavorative: ti scriviamo appena c'è.",
      "<b>Scrivi il numero del tuo conto MetaTrader</b> nell'area clienti: la licenza si attiva da sola.",
      `<b>Installalo</b> con la <a href="https://riskly.trade/primi-passi.html">guida passo passo</a> e provalo prima su un conto demo.`]);
  } else if (t === "corso") {
    passi = lista(["Apri l'area clienti con l'account usato per l'acquisto.", "Tocca <b>Entra nel corso</b>: le lezioni sono nel gruppo Telegram.", "Alla fine di ogni modulo fai il quiz. L'accesso è a vita."]);
  } else if (t === "journal") { passi = "<p>Il piano è già attivo: entra con la stessa email.</p>"; link = btn("https://app.riskly.trade", "Apri il journal"); }
  else { passi = "<p>L'abbonamento è già attivo: entra con la stessa email.</p>"; link = btn("https://news.riskly.trade", "Apri Riskly News"); }
  const termini = o.termini_accettati ? `<p style="font-size:13px;color:#555">Il ${new Date(o.termini_accettati).toLocaleString("it-IT", { timeZone: "Europe/Rome", dateStyle: "long", timeStyle: "short" })} hai accettato i <a href="https://riskly.trade/#termini">termini</a>, hai chiesto l'accesso immediato al prodotto digitale e hai dichiarato di sapere che così perdi il diritto di recesso di 14 giorni. Conserva questa email come conferma.</p>` : "";
  return foglio(`<p>Ciao,</p><p>il pagamento è confermato. Grazie!</p><p><b>${nome}</b>${o.prezzo != null ? " · " + esc(String(o.prezzo).replace(".", ",")) + " €" : ""}</p>${passi}${link}${termini}`);
}

async function consegna(id: string) {
  // la segno prima di mandare: due chiamate insieme mandano una sola email
  const { data: o, error } = await db.from("acquisti").update({ consegna_il: new Date().toISOString() })
    .eq("id", id).eq("stato", "attivo").is("consegna_il", null).lt("consegna_tentativi", TENTATIVI).select("*").maybeSingle();
  if (error) throw new Error(error.message);
  if (!o) return "già fatta";
  try {
    const { data: u } = await db.auth.admin.getUserById(o.utente);
    const email = u?.user?.email;
    if (!email) throw new Error("cliente senza email");
    const conFile = tipo(o.prodotto) === "software" ? await fileDi(o.prodotto) : true;
    await manda(email, `${NOMI[o.prodotto] || o.prodotto}: è tutto pronto`.replace("è tutto pronto", conFile ? "è tutto pronto" : "acquisto confermato"), testo(o, conFile));
    await db.from("acquisti").update({ consegna_file: conFile }).eq("id", id);
    try {
      await manda("info@riskly.trade", (conFile ? "Nuova vendita: " : "MANCA IL FILE: ") + o.prodotto,
        `<p>${esc(o.prodotto)} · ${esc(o.prezzo)} €</p><p>${conFile ? "Consegnato da solo: non devi fare niente." : "Il cliente ha pagato ma il file non è caricato. Vai su riskly.trade → Gestione → File e caricalo: il cliente viene avvisato da solo."}</p>`);
    } catch (e) { console.error("avviso al gestore", e); }
    return "mandata";
  } catch (e) {
    console.error("consegna", id, e);
    await db.from("acquisti").update({ consegna_il: null, consegna_tentativi: (o.consegna_tentativi || 0) + 1 }).eq("id", id);
    return "da riprovare";
  }
}

async function giro() {
  const { data: a } = await db.from("acquisti").select("id").eq("stato", "attivo").is("consegna_il", null).lt("consegna_tentativi", TENTATIVI).limit(20);
  const esiti: string[] = [];
  for (const r of a || []) esiti.push(await consegna(r.id));
  const { data: b } = await db.from("acquisti").select("id, utente, prodotto").eq("stato", "attivo").eq("consegna_file", false).limit(50);
  for (const r of b || []) {
    if (!(await fileDi(r.prodotto))) continue;
    const { data: mio } = await db.from("acquisti").update({ consegna_file: true }).eq("id", r.id).eq("consegna_file", false).select("id").maybeSingle();
    if (!mio) continue;
    try {
      const { data: u } = await db.auth.admin.getUserById(r.utente);
      await manda(u!.user!.email!, `${r.prodotto}: il file è pronto`, foglio(`<p>Ciao,</p><p>il file di <b>${esc(r.prodotto)}</b> è nella tua area clienti.</p>${btn(AREA, "Scarica il file")}`));
      esiti.push("file pronto");
    } catch (e) { console.error(e); await db.from("acquisti").update({ consegna_file: false }).eq("id", r.id); }
  }
  return esiti;
}

/* ---------- Telegram ---------- */
const GRUPPI: Record<string, (p: string) => boolean> = {
  clienti: (p) => tipo(p) === "software",
  corso: (p) => p === "Videocorso" || p === "Pacchetto corsi",
  fondamentale: (p) => p === "Corso Analisi fondamentale" || p === "Pacchetto corsi",
};
async function tg(metodo: string, corpo: unknown = {}) {
  const r = await fetch(`https://api.telegram.org/bot${TG}/${metodo}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
  const j = await r.json();
  if (!j.ok) throw new Error("telegram: " + j.description);
  return j.result;
}
const privata = async (k: string) => (await db.from("impostazioni_private").select("valore").eq("chiave", k).maybeSingle()).data?.valore as string | undefined;

async function invito(utente: string, gruppo: string) {
  const { data: ac } = await db.from("acquisti").select("prodotto").eq("utente", utente).eq("stato", "attivo");
  if (!(ac || []).some((x) => GRUPPI[gruppo](x.prodotto))) return { stato: 403, corpo: { errore: "nessun acquisto" } };
  const chat = await privata("telegram_id_" + gruppo);
  if (!TG || !chat) return { stato: 200, corpo: { link: null } };
  const { data: gia } = await db.from("telegram_inviti").select("*").eq("utente", utente).eq("gruppo", gruppo).maybeSingle();
  if (gia && Date.now() - new Date(gia.creato).getTime() < 7 * 86400000) return { stato: 200, corpo: { link: gia.link, personale: true } };
  if (gia) { try { await tg("revokeChatInviteLink", { chat_id: chat, invite_link: gia.link }); } catch { /* già scaduto */ } }
  const l = await tg("createChatInviteLink", { chat_id: chat, name: "cliente " + utente.slice(0, 8), member_limit: 1 });
  await db.from("telegram_inviti").upsert({ utente, gruppo, link: l.invite_link, creato: new Date().toISOString() });
  return { stato: 200, corpo: { link: l.invite_link, personale: true } };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return risposta(405, { errore: "metodo" });
  let j: any = {};
  try { j = await req.json(); } catch { return risposta(400, { errore: "json" }); }
  try {
    if (j.azione === "giro") return risposta(200, { esiti: (await giro()).length });
    if (j.id) {
      if (!/^[0-9a-f-]{36}$/i.test(String(j.id))) return risposta(400, { errore: "id" });
      await consegna(String(j.id));
      return risposta(200, { ok: true });
    }
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: { user } } = await db.auth.getUser(token);
    if (!user) return risposta(401, { errore: "accesso" });
    if (j.azione === "gruppo") {
      if (!Object.hasOwn(GRUPPI, j.gruppo)) return risposta(400, { errore: "gruppo" });
      const r = await invito(user.id, j.gruppo);
      return risposta(r.stato, r.corpo);
    }
    if ((user.email || "").toLowerCase() !== GESTORE) return risposta(403, { errore: "solo gestore" });
    if (j.azione === "telegram") {
      const collegati: Record<string, boolean> = {};
      for (const g of Object.keys(GRUPPI)) collegati[g] = !!(await privata("telegram_id_" + g));
      if (!TG) return risposta(200, { bot: null, chat: [], collegati });
      const io = await tg("getMe"), chat = new Map<string, string>();
      for (const u of await tg("getUpdates", { allowed_updates: ["my_chat_member", "message", "channel_post"] })) {
        const c = (u.my_chat_member || u.message || u.channel_post)?.chat;
        if (c && c.type !== "private") chat.set(String(c.id), c.title || String(c.id));
      }
      return risposta(200, { bot: io.username, chat: [...chat].map(([id, nome]) => ({ id, nome })), collegati });
    }
    if (j.azione === "telegram-salva") {
      if (!Object.hasOwn(GRUPPI, j.gruppo) || !/^-?\d{5,20}$/.test(String(j.chat))) return risposta(400, { errore: "dati" });
      const io = await tg("getMe"), m = await tg("getChatMember", { chat_id: j.chat, user_id: io.id });
      if (m.status !== "administrator" || !m.can_invite_users) return risposta(409, { errore: "Il bot deve essere amministratore del gruppo, con il permesso di invitare utenti." });
      const { error } = await db.from("impostazioni_private").upsert({ chiave: "telegram_id_" + j.gruppo, valore: String(j.chat) });
      if (error) throw new Error(error.message);
      return risposta(200, { ok: true });
    }
    return risposta(400, { errore: "azione" });
  } catch (e) {
    console.error(e);
    return risposta(500, { errore: "Qualcosa non ha funzionato. Riprova." });
  }
});
