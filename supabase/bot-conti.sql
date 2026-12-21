-- Riskly: le operazioni dei bot dicono quale bot e quale conto MetaTrader le ha aperte.
-- Si può rieseguire senza danni. Parte da bot-scollega.sql.
create or replace function public.bot_invia_operazioni(p_chiave text, p_conto bigint, p_operazioni jsonb)
returns integer
language plpgsql volatile security definer set search_path = public
as $$
declare
  u uuid := public.bot_proprietario(p_chiave);
  imp jsonb; o jsonb; aggiunte integer := 0;
  strategia text; emozione text; conNota boolean; simboli text;
  bot_unico text; nome_bot text; nota_op text; det jsonb;
begin
  if u is null then raise exception 'chiave non valida' using errcode = '28000'; end if;
  if p_conto is null or p_operazioni is null or jsonb_typeof(p_operazioni) <> 'array' then raise exception 'dati non validi' using errcode = '22023'; end if;
  if exists (select 1 from public.bot_scollegati where utente = u and conto = p_conto) then return 0; end if;
  if jsonb_array_length(p_operazioni) > 200 then raise exception 'troppe operazioni' using errcode = '22023'; end if;
  select impostazioni into imp from public.bot_chiavi where utente = u;
  imp := coalesce(imp, '{}'::jsonb); strategia := left(coalesce(imp->>'strategia', ''), 60); emozione := coalesce(nullif(imp->>'emozione', ''), 'lucido');
  conNota := coalesce((imp->>'nota_auto')::boolean, true); simboli := upper(coalesce(imp->>'simboli', ''));
  -- se su questo conto lavora un solo bot, le operazioni sono sue
  select case when count(*) = 1 then min(bot) end into bot_unico from public.bot_stato where utente = u and conto = p_conto;
  for o in select * from jsonb_array_elements(p_operazioni) loop
    continue when (o->>'ticket') is null or (o->>'data') is null;
    continue when coalesce((imp->>'importa')::boolean, true) = false;
    continue when simboli <> '' and not (upper(o->>'simbolo') = any (select trim(s) from unnest(string_to_array(simboli, ',')) as s));
    insert into public.bot_ricevute (utente, conto, ticket) values (u, p_conto, (o->>'ticket')::bigint) on conflict do nothing;
    continue when not found;
    nome_bot := left(coalesce(nullif(o->'dettagli'->>'bot', ''), bot_unico, ''), 40);
    nota_op := left(coalesce(o->>'nota', ''), 500);
    if nota_op = '' then
      nota_op := trim(both ' ·' from concat_ws(' · ', nullif(nome_bot, ''), 'conto ' || p_conto,
                 upper(left(coalesce(o->>'simbolo', ''), 30)) || ' ' || case when o->>'direzione' = 'short' then 'short' else 'long' end));
    end if;
    det := coalesce(o->'dettagli', '{}'::jsonb) || jsonb_build_object('conto', p_conto);
    if nome_bot <> '' then det := det || jsonb_build_object('bot', nome_bot); end if;
    insert into public.operazioni (utente, data, ora, simbolo, direzione, pnl, rischio, strategia, emozione, nota, fonte, bot_dettagli)
    select r.utente, r.data, r.ora, r.simbolo, r.direzione, r.pnl, r.rischio, r.strategia, r.emozione, r.nota, r.fonte, r.bot_dettagli
    from jsonb_populate_record(null::public.operazioni, jsonb_build_object('utente', u, 'data', o->>'data', 'ora', coalesce(nullif(o->>'ora', ''), '00:00'),
      'simbolo', upper(left(coalesce(o->>'simbolo', ''), 30)), 'direzione', case when o->>'direzione' = 'short' then 'short' else 'long' end,
      'pnl', coalesce((o->>'pnl')::numeric, 0), 'rischio', greatest(coalesce((o->>'rischio')::numeric, 0), 0), 'strategia', strategia, 'emozione', emozione,
      'nota', case when conNota then nota_op else '' end, 'fonte', 'bot', 'bot_dettagli', det)) as r;
    aggiunte := aggiunte + 1;
  end loop;
  return aggiunte;
end; $$;
revoke all on function public.bot_invia_operazioni(text, bigint, jsonb) from public;
grant execute on function public.bot_invia_operazioni(text, bigint, jsonb) to anon, authenticated;
