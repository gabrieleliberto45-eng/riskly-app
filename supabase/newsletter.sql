-- Riskly · newsletter con doppia conferma (30 novembre 2026)
-- Solo la funzione `newsletter` (chiave di servizio) legge e scrive: nessuna policy per anon/authenticated.
create table if not exists public.newsletter_iscritti (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  stato text not null default 'da_confermare' check (stato in ('da_confermare','confermato','disiscritto')),
  token text not null default (replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','')),
  origine text,
  consenso_testo text,
  consenso_il timestamptz default now(),
  confermato_il timestamptz,
  disiscritto_il timestamptz,
  ultimo_invio timestamptz,
  passo_sequenza int not null default 0,
  creato timestamptz not null default now()
);
create unique index if not exists newsletter_iscritti_email on public.newsletter_iscritti (lower(email));
create unique index if not exists newsletter_iscritti_token on public.newsletter_iscritti (token);
alter table public.newsletter_iscritti enable row level security;
revoke all on public.newsletter_iscritti from anon, authenticated;

-- Sequenza automatica (email 2 dopo 2 giorni, email 3 dopo 4 giorni dalla conferma): ogni giorno alle 08:30 UTC.
-- La funzione `newsletter` con azione "sequenza" manda solo le email già dovute, una per iscritto.
create extension if not exists pg_cron;
select cron.unschedule('newsletter-sequenza') where exists (select 1 from cron.job where jobname = 'newsletter-sequenza');
select cron.schedule('newsletter-sequenza', '30 8 * * *', $$
  select net.http_post(
    url := 'https://swlztverwfgdgchgpudt.supabase.co/functions/v1/newsletter',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object('azione', 'sequenza')
  );
$$);
