-- Riskly News: 7 giorni gratis con registrazione (Gabriele, 31 dicembre 2026: «gratis per 7 giorni con registrazione»).
-- La prova parte da sola la prima volta che un account con email confermata entra in Riskly News. Una per account, senza carta, non si rinnova.
-- Apre gli articoli. Riskly AI resta agli abbonati: la funzione news-ai usa ha_news(), che non cambia.
create table if not exists public.news_prova (
  utente uuid primary key references auth.users(id) on delete cascade,
  inizio timestamptz not null default now(),
  fine   timestamptz not null default now() + interval '7 days'
);
alter table public.news_prova enable row level security;
revoke all on public.news_prova from anon, authenticated;   -- si tocca solo con le funzioni qui sotto

-- chi può leggere l'articolo intero: abbonato oppure in prova
create or replace function public.news_puo_leggere()
returns boolean language sql stable security definer set search_path = public as $$
  select public.ha_news() or exists (select 1 from public.news_prova p where p.utente = auth.uid() and p.fine > now());
$$;
revoke all on function public.news_puo_leggere() from public, anon;
grant execute on function public.news_puo_leggere() to authenticated;

-- la chiama il sito quando uno è collegato: avvia la prova se serve e dice come sta
create or replace function public.news_accesso()
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare ab boolean := public.ha_news(); f timestamptz; nuova boolean := false;
begin
  if auth.uid() is null then return jsonb_build_object('abbonato', false, 'leggi', false); end if;
  if not ab then
    insert into public.news_prova (utente)
      select u.id from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null
      on conflict (utente) do nothing;
    nuova := found;
  end if;
  select p.fine into f from public.news_prova p where p.utente = auth.uid();
  return jsonb_build_object('abbonato', ab, 'leggi', ab or coalesce(f > now(), false), 'fine', f, 'nuova', nuova);
end $$;
revoke all on function public.news_accesso() from public, anon;
grant execute on function public.news_accesso() to authenticated;

drop policy if exists notizie_abbonati on public.notizie;
create policy notizie_abbonati on public.notizie for select to authenticated using (pubblicato and public.news_puo_leggere());
