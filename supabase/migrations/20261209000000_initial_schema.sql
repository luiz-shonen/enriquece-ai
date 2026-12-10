-- Enriquece aí: one household's money per wallet, shared by its members.
-- Amounts are whole cents (bigint). Months are 'YYYY-MM' text; days are `date`.
-- Every table but profiles hangs off a wallet and is guarded by is_wallet_member().

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text check (char_length(name) <= 80),
  email text,
  photo_url text,
  current_wallet_id uuid,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- wallets
create table public.wallets (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Minha carteira' check (char_length(name) between 1 and 60),
  owner_id uuid not null references auth.users on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.profiles
  add constraint profiles_current_wallet_fk
  foreign key (current_wallet_id) references public.wallets on delete set null;

create table public.wallet_members (
  wallet_id uuid not null references public.wallets on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  email text,
  name text,
  joined_at timestamptz not null default now(),
  primary key (wallet_id, user_id)
);

create table public.wallet_invites (
  wallet_id uuid not null references public.wallets on delete cascade,
  email text not null check (email = lower(email) and position('@' in email) > 1),
  invited_by uuid references auth.users on delete set null,
  invited_by_name text,
  created_at timestamptz not null default now(),
  primary key (wallet_id, email)
);

-- ---------------------------------------------------------------- money
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  kind text not null check (kind in ('despesa', 'receita')),
  hue text not null default 'gray',
  budget bigint not null default 0 check (budget >= 0)
);

create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  owner text not null default '' check (char_length(owner) <= 40),
  type text not null default 'pix'
    check (type in ('pix', 'credito', 'debito', 'conta', 'boleto', 'dinheiro')),
  hue text not null default 'gray'
);

create table public.debts (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets on delete cascade,
  creditor text not null check (char_length(creditor) between 1 and 60),
  description text not null default '' check (char_length(description) <= 80),
  total_amount bigint not null check (total_amount > 0),
  -- Monthly interest in percent (2.5 = 2,5% a.m.), informative only.
  interest_rate numeric(6, 3) check (interest_rate is null or interest_rate >= 0),
  start_month text not null check (start_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  status text not null default 'ativa' check (status in ('ativa', 'quitada')),
  category_id uuid references public.categories on delete set null,
  payment_method_id uuid references public.payment_methods on delete set null,
  notes text not null default '' check (char_length(notes) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets on delete cascade,
  kind text not null check (kind in ('despesa', 'receita')),
  description text not null check (char_length(description) between 1 and 80),
  amount bigint not null check (amount >= 0),
  due_day int not null check (due_day between 1 and 31),
  start_month text not null check (start_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  end_month text check (end_month is null or end_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  installments int check (installments is null or installments between 1 and 600),
  category_id uuid references public.categories on delete set null,
  payment_method_id uuid references public.payment_methods on delete set null,
  debt_id uuid references public.debts on delete cascade,
  active boolean not null default true,
  notes text not null default '' check (char_length(notes) <= 300),
  launched_months text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets on delete cascade,
  kind text not null check (kind in ('despesa', 'receita')),
  description text not null check (char_length(description) between 1 and 80),
  amount bigint not null check (amount >= 0),
  status text not null default 'pendente' check (status in ('pendente', 'pago')),
  month text not null check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  due_date date,
  paid_at date,
  nature text not null default 'variavel' check (nature in ('fixa', 'variavel')),
  category_id uuid references public.categories on delete set null,
  payment_method_id uuid references public.payment_methods on delete set null,
  recurring_id uuid references public.recurring_rules on delete set null,
  debt_id uuid references public.debts on delete set null,
  installment jsonb,
  notes text not null default '' check (char_length(notes) <= 300),
  created_by uuid references auth.users on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A fixed entry is launched at most once per month, even with two phones open.
create unique index transactions_recurring_month_key
  on public.transactions (recurring_id, month) where recurring_id is not null;
create index transactions_wallet_month on public.transactions (wallet_id, month);
create index recurring_rules_wallet on public.recurring_rules (wallet_id);
create index categories_wallet on public.categories (wallet_id);
create index payment_methods_wallet on public.payment_methods (wallet_id);
create index debts_wallet on public.debts (wallet_id);
create index wallet_members_user on public.wallet_members (user_id);
create index wallet_invites_email on public.wallet_invites (email);

-- ---------------------------------------------------------------- access
create or replace function public.is_wallet_member(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.wallet_members
    where wallet_id = target and user_id = auth.uid()
  );
$$;

create or replace function public.is_wallet_owner(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.wallets where id = target and owner_id = auth.uid()
  );
$$;

alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.wallet_members enable row level security;
alter table public.wallet_invites enable row level security;
alter table public.categories enable row level security;
alter table public.payment_methods enable row level security;
alter table public.debts enable row level security;
alter table public.recurring_rules enable row level security;
alter table public.transactions enable row level security;

create policy "own profile" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

create policy "members read wallet" on public.wallets
  for select using (public.is_wallet_member(id));
create policy "members update wallet" on public.wallets
  for update using (public.is_wallet_member(id)) with check (public.is_wallet_member(id));
create policy "owner deletes wallet" on public.wallets
  for delete using (owner_id = auth.uid());
-- Wallets are created by ensure_wallet(); the owner never changes from the app.
revoke update on public.wallets from authenticated;
grant update (name, settings) on public.wallets to authenticated;

create policy "members see members" on public.wallet_members
  for select using (public.is_wallet_member(wallet_id));
create policy "owner removes, member leaves" on public.wallet_members
  for delete using (
    (public.is_wallet_owner(wallet_id) and role <> 'owner') or user_id = auth.uid() and role <> 'owner'
  );

create policy "members and invitee see invites" on public.wallet_invites
  for select using (
    public.is_wallet_member(wallet_id) or email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
create policy "members invite" on public.wallet_invites
  for insert with check (public.is_wallet_member(wallet_id) and invited_by = auth.uid());
create policy "members and invitee drop invites" on public.wallet_invites
  for delete using (
    public.is_wallet_member(wallet_id) or email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

create policy "members manage categories" on public.categories
  for all using (public.is_wallet_member(wallet_id)) with check (public.is_wallet_member(wallet_id));
create policy "members manage payment methods" on public.payment_methods
  for all using (public.is_wallet_member(wallet_id)) with check (public.is_wallet_member(wallet_id));
create policy "members manage debts" on public.debts
  for all using (public.is_wallet_member(wallet_id)) with check (public.is_wallet_member(wallet_id));
create policy "members manage recurring" on public.recurring_rules
  for all using (public.is_wallet_member(wallet_id)) with check (public.is_wallet_member(wallet_id));
create policy "members manage transactions" on public.transactions
  for all using (public.is_wallet_member(wallet_id)) with check (public.is_wallet_member(wallet_id));

-- ---------------------------------------------------------------- functions

-- The wallet of whoever signed in: the current one, else the first they belong to, else an
-- invite waiting for their e-mail (accepted), else a new wallet with the default categories.
create or replace function public.ensure_wallet()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  my_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  my_name text := coalesce(
    auth.jwt() -> 'user_metadata' ->> 'full_name',
    auth.jwt() -> 'user_metadata' ->> 'name',
    split_part(my_email, '@', 1)
  );
  chosen uuid;
  invite record;
begin
  if me is null then
    raise exception 'not signed in';
  end if;

  insert into public.profiles (id, name, email)
  values (me, my_name, my_email)
  on conflict (id) do update set email = excluded.email;

  select p.current_wallet_id into chosen
  from public.profiles p
  where p.id = me and public.is_wallet_member(p.current_wallet_id);

  if chosen is null then
    select wallet_id into chosen from public.wallet_members
    where user_id = me order by joined_at limit 1;
  end if;

  if chosen is null then
    select * into invite from public.wallet_invites
    where email = my_email order by created_at limit 1;
    if found then
      insert into public.wallet_members (wallet_id, user_id, role, email, name)
      values (invite.wallet_id, me, 'member', my_email, my_name)
      on conflict do nothing;
      delete from public.wallet_invites where wallet_id = invite.wallet_id and email = my_email;
      chosen := invite.wallet_id;
    end if;
  end if;

  if chosen is null then
    insert into public.wallets (name, owner_id) values ('Minha carteira', me) returning id into chosen;
    insert into public.wallet_members (wallet_id, user_id, role, email, name)
    values (chosen, me, 'owner', my_email, my_name);
    insert into public.categories (wallet_id, name, kind, hue) values
      (chosen, 'Moradia', 'despesa', 'teal'),
      (chosen, 'Mercado', 'despesa', 'lime'),
      (chosen, 'Assinaturas', 'despesa', 'violet'),
      (chosen, 'Transporte', 'despesa', 'blue'),
      (chosen, 'Cartão de crédito', 'despesa', 'indigo'),
      (chosen, 'Seguros', 'despesa', 'cyan'),
      (chosen, 'Saúde', 'despesa', 'red'),
      (chosen, 'Beleza e cuidados', 'despesa', 'pink'),
      (chosen, 'Lazer', 'despesa', 'orange'),
      (chosen, 'Educação', 'despesa', 'grape'),
      (chosen, 'Dívidas e empréstimos', 'despesa', 'yellow'),
      (chosen, 'Outros', 'despesa', 'gray'),
      (chosen, 'Salário', 'receita', 'teal'),
      (chosen, 'Renda extra', 'receita', 'yellow');
    insert into public.payment_methods (wallet_id, name, owner, type, hue)
    values (chosen, 'Pix', '', 'pix', 'teal');
  end if;

  update public.profiles set current_wallet_id = chosen where id = me;
  return chosen;
end;
$$;

-- Joins the wallet of an invite sent to my e-mail and makes it my current wallet.
create or replace function public.accept_wallet_invite(target uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  my_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if not exists (
    select 1 from public.wallet_invites where wallet_id = target and email = my_email
  ) then
    raise exception 'invite not found';
  end if;
  insert into public.wallet_members (wallet_id, user_id, role, email, name)
  values (
    target, me, 'member', my_email,
    coalesce((select name from public.profiles where id = me), split_part(my_email, '@', 1))
  )
  on conflict do nothing;
  delete from public.wallet_invites where wallet_id = target and email = my_email;
  update public.profiles set current_wallet_id = target where id = me;
  return target;
end;
$$;

-- Switches which of my wallets the app shows.
create or replace function public.switch_wallet(target uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_wallet_member(target) then
    raise exception 'not a member';
  end if;
  update public.profiles set current_wallet_id = target where id = auth.uid();
  return target;
end;
$$;

revoke all on function public.ensure_wallet() from public, anon;
revoke all on function public.accept_wallet_invite(uuid) from public, anon;
revoke all on function public.switch_wallet(uuid) from public, anon;
grant execute on function public.ensure_wallet() to authenticated;
grant execute on function public.accept_wallet_invite(uuid) to authenticated;
grant execute on function public.switch_wallet(uuid) to authenticated;

-- ---------------------------------------------------------------- realtime
alter publication supabase_realtime add table
  public.wallets,
  public.wallet_members,
  public.wallet_invites,
  public.categories,
  public.payment_methods,
  public.debts,
  public.recurring_rules,
  public.transactions;
