-- Smoke test of the wallet rules, run in the SQL editor (or psql) as the postgres role.
-- Everything happens inside one transaction that ends in an error on purpose, so nothing is
-- kept: the error message is the report ("RESULTS: ok ... | ok ...").
begin;

create temp table results (check_name text, ok boolean, detail text) on commit drop;
grant all on results to authenticated, anon;

insert into auth.users (id, email, aud, role)
values
  ('00000000-0000-0000-0000-0000000000a1', 'ana.teste@enriquece.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b2', 'bia.teste@enriquece.invalid', 'authenticated', 'authenticated');

-- Ana signs in: a wallet with the default categories is created for her.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","email":"ana.teste@enriquece.invalid","role":"authenticated"}', true);
create temp table ana_wallet as select public.ensure_wallet() as id;
insert into results select 'ana gets a wallet', id is not null, id::text from ana_wallet;
insert into results select 'same wallet on the next sign-in',
  (select public.ensure_wallet()) = (select id from ana_wallet), null;
insert into results select 'default categories',
  (select count(*) from public.categories) = 14, (select count(*)::text from public.categories);
insert into public.transactions (wallet_id, kind, description, amount, month)
  select id, 'despesa', 'Água', 10500, '2026-12' from ana_wallet;
insert into results select 'ana writes an entry', (select count(*) from public.transactions) = 1, null;

-- A fixed entry is launched once per month, even if two phones try.
insert into public.recurring_rules (id, wallet_id, kind, description, amount, due_day, start_month)
  select '00000000-0000-0000-0000-0000000000c3', id, 'despesa', 'Luz', 22000, 7, '2026-12' from ana_wallet;
insert into public.transactions (wallet_id, kind, description, amount, month, recurring_id)
  select id, 'despesa', 'Luz', 22000, '2026-12', '00000000-0000-0000-0000-0000000000c3' from ana_wallet;
do $$
begin
  insert into public.transactions (wallet_id, kind, description, amount, month, recurring_id)
    select id, 'despesa', 'Luz', 22000, '2026-12', '00000000-0000-0000-0000-0000000000c3' from ana_wallet;
  insert into results values ('fixed entry launched twice', false, 'duplicate accepted');
exception when unique_violation then
  insert into results values ('fixed entry launched twice', true, 'refused');
end $$;

-- Ana invites Bia.
insert into public.wallet_invites (wallet_id, email, invited_by)
  select id, 'bia.teste@enriquece.invalid', '00000000-0000-0000-0000-0000000000a1' from ana_wallet;

-- Bia signs in: the invite puts her in Ana's wallet, she sees and writes its entries.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000b2","email":"bia.teste@enriquece.invalid","role":"authenticated"}', true);
insert into results select 'bia joins through the invite',
  public.ensure_wallet() = (select id from ana_wallet), null;
insert into results select 'bia sees the entries', (select count(*) from public.transactions) = 2, null;
insert into results select 'bia sees two members', (select count(*) from public.wallet_members) = 2, null;
do $$
begin
  update public.wallets set owner_id = '00000000-0000-0000-0000-0000000000b2';
  insert into results values ('member cannot take ownership', false, 'owner changed');
exception when insufficient_privilege then
  insert into results values ('member cannot take ownership', true, 'refused');
end $$;

-- A stranger sees nothing of Ana's wallet and cannot write into it.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000d4","email":"x@enriquece.invalid","role":"authenticated"}', true);
insert into results select 'stranger sees no entries', (select count(*) from public.transactions) = 0, null;
insert into results select 'stranger sees no wallet', (select count(*) from public.wallets) = 0, null;
do $$
begin
  insert into public.transactions (wallet_id, kind, description, amount, month)
    select id, 'despesa', 'Invasão', 1, '2026-12' from ana_wallet;
  insert into results values ('stranger cannot write', false, 'insert accepted');
exception when insufficient_privilege then
  insert into results values ('stranger cannot write', true, 'refused');
end $$;

-- Anonymous visitors get nothing either.
reset role;
set local role anon;
insert into results select 'anon sees no entries', (select count(*) from public.transactions) = 0, null;
reset role;

do $$
declare
  report text;
begin
  select string_agg((case when ok then 'ok   ' else 'FAIL ' end) || check_name, ' | ' order by check_name)
    into report from results;
  raise exception 'RESULTS: %', report;
end $$;
