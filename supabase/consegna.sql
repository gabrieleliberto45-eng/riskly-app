-- Riskly: consegna automatica dopo il pagamento (28 dicembre 2026). Si può rieseguire senza danni.
-- Pagamento → stripe-webhook mette l'acquisto "attivo" → il trigger chiama la funzione "consegna" → email al cliente.
-- I file dei software stanno nel bucket privato "software": <codice>/mt4/, <codice>/mt5/, <codice>/guida/.
alter table public.acquisti add column if not exists stripe_pagamento text;      -- payment_intent, serve per i rimborsi
alter table public.acquisti add column if not exists consegna_il timestamptz;    -- quando è partita l'email
alter table public.acquisti add column if not exists consegna_file boolean;      -- false = email partita ma il file non c'era ancora
alter table public.acquisti add column if not exists consegna_tentativi integer not null default 0;
alter table public.acquisti drop constraint if exists acquisti_stato_check;
alter table public.acquisti add constraint acquisti_stato_check
  check (stato in ('in_attesa','attivo','rifiutato','scaduto','rimborsato')) not valid;
create unique index if not exists acquisti_sessione_unica on public.acquisti (stripe_sessione) where stripe_sessione is not null;

insert into storage.buckets (id, name, public, file_size_limit) values ('software','software',false,52428800)
on conflict (id) do nothing;
drop policy if exists "software: scarica chi ha pagato" on storage.objects;
create policy "software: scarica chi ha pagato" on storage.objects for select to authenticated
using (bucket_id = 'software' and (public.e_admin() or exists (
  select 1 from public.acquisti a where a.utente = (select auth.uid()) and a.stato = 'attivo'
    and public.licenza_codice(a.prodotto) = (storage.foldername(objects.name))[1])));
drop policy if exists "software: carica gestore" on storage.objects;
create policy "software: carica gestore" on storage.objects for insert to authenticated
with check (bucket_id = 'software' and public.e_admin());
drop policy if exists "software: aggiorna gestore" on storage.objects;
create policy "software: aggiorna gestore" on storage.objects for update to authenticated
using (bucket_id = 'software' and public.e_admin()) with check (bucket_id = 'software' and public.e_admin());
drop policy if exists "software: elimina gestore" on storage.objects;
create policy "software: elimina gestore" on storage.objects for delete to authenticated
using (bucket_id = 'software' and public.e_admin());

-- link Telegram personali (li crea la funzione "consegna", uno per cliente e per gruppo)
create table if not exists public.telegram_inviti (
  utente uuid not null references auth.users(id) on delete cascade,
  gruppo text not null, link text not null, creato timestamptz not null default now(),
  primary key (utente, gruppo));
alter table public.telegram_inviti enable row level security;
revoke all on public.telegram_inviti from anon, authenticated;

-- solo per il webhook: chi ha pagato senza passare dal sito si riconosce dall'email
create or replace function public.utente_da_email(p_email text) returns uuid
language sql stable security definer set search_path = '' as
$$ select id from auth.users where lower(email) = lower(trim(p_email)) limit 1 $$;
revoke all on function public.utente_da_email(text) from public, anon, authenticated;
grant execute on function public.utente_da_email(text) to service_role;

create or replace function public.acquisto_consegna() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.stato = 'attivo' and new.consegna_il is null and (tg_op = 'INSERT' or old.stato is distinct from 'attivo') then
    perform net.http_post(
      url := 'https://swlztverwfgdgchgpudt.supabase.co/functions/v1/consegna',
      headers := jsonb_build_object('Content-Type','application/json'),
      body := jsonb_build_object('id', new.id));
  end if;
  return new;
end $$;
revoke all on function public.acquisto_consegna() from public, anon, authenticated;
drop trigger if exists acquisto_consegna on public.acquisti;
create trigger acquisto_consegna after insert or update of stato on public.acquisti
for each row execute function public.acquisto_consegna();

-- rete di sicurezza: ogni 10 minuti riprova le email non partite e avvisa chi aspettava un file
select cron.schedule('consegna-giro','*/10 * * * *', $$
  select net.http_post(url := 'https://swlztverwfgdgchgpudt.supabase.co/functions/v1/consegna',
    headers := jsonb_build_object('Content-Type','application/json'), body := jsonb_build_object('azione','giro'))
  where exists (select 1 from public.acquisti where stato = 'attivo' and (consegna_il is null or consegna_file is false)) $$);
