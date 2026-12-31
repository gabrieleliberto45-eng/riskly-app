-- Riskly News: archivio gratis (31 dicembre 2026). DA ESEGUIRE SOLO DOPO IL SÌ DI GABRIELE.
-- Gli articoli usciti da più di 7 giorni li legge chiunque, anche Google; quelli recenti restano per gli abbonati.
-- Per tornare indietro: drop policy "notizie_archivio" on public.notizie;
drop policy if exists "notizie_archivio" on public.notizie;
create policy "notizie_archivio" on public.notizie for select to anon, authenticated
using (pubblicato and data < (now() at time zone 'Europe/Rome')::date - 7);
