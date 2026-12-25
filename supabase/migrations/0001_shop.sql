-- Tallowmere Cabinetry: quotes, deposits, visits and price books.
-- The public site has no direct access to any table. Its routes run on the server with the service role,
-- because the server has to work out the price itself before a quote is saved.

create type staff_role as enum ('owner', 'estimator', 'measurer');
create type quote_status as enum ('new', 'deposit', 'measured', 'sent', 'won', 'lost');
create type deposit_status as enum ('none', 'waiting', 'paid', 'refunded');

create table staff (
  user_id uuid primary key,
  name text not null,
  role staff_role not null
);

create table price_books (
  version text primary key,
  starts_on date not null unique,
  note text not null check (length(note) >= 3),
  prices jsonb not null
);

-- What each price line costs the shop. A table of its own, so that a policy can keep it for the owner.
create table cost_shares (
  line text primary key,
  share numeric(4, 3) not null check (share between 0 and 1)
);

create table quotes (
  id bigint generated always as identity (start with 1001) primary key,
  key uuid not null unique default gen_random_uuid(),
  created_on date not null default current_date,
  customer_name text not null check (length(customer_name) between 2 and 80),
  email text not null check (position('@' in email) > 1),
  area text not null,
  note text not null default '',
  kitchen jsonb not null,
  measured_kitchen jsonb,
  measured_on date,
  sent_on date,
  status quote_status not null default 'new',
  closed_on date,
  check ((status in ('won', 'lost')) = (closed_on is not null)),
  check ((measured_kitchen is null) = (measured_on is null)),
  check (status not in ('measured', 'sent', 'won') or measured_kitchen is not null)
);

-- Money lives apart from the quote: the measurer reads quotes, but not this table.
create table quote_prices (
  quote_id bigint primary key references quotes on delete cascade,
  book_version text not null references price_books,
  low integer not null check (low >= 0),
  high integer not null check (high >= low),
  lines jsonb not null,
  final_total integer check (final_total > 0),
  final_lines jsonb
);

create table deposits (
  quote_id bigint primary key references quotes on delete cascade,
  status deposit_status not null default 'none',
  amount_cents integer not null default 25000 check (amount_cents = 25000),
  session_id text unique,
  payment_intent text unique,
  paid_on date,
  extra_session_id text,
  check ((status in ('paid', 'refunded')) = (paid_on is not null))
);

create table visits (
  quote_id bigint primary key references quotes on delete cascade,
  visit_date date not null check (extract(isodow from visit_date) < 6),
  visit_time time not null check (visit_time in ('09:00', '11:30', '14:00')),
  -- Empty means booked. A time in the future means the customer is on the payment page.
  held_until timestamptz
);
-- One measurer: two booked visits can never share a time, whatever the code does.
create unique index one_booked_visit_per_time on visits (visit_date, visit_time) where held_until is null;

create table quote_log (
  id bigint generated always as identity primary key,
  quote_id bigint not null references quotes on delete cascade,
  logged_on date not null default current_date,
  entry text not null
);
create index quote_log_by_quote on quote_log (quote_id);

-- Sales from before this program, copied once from the old books. The chart of the office home needs them.
create table earlier_months (
  month date primary key check (extract(day from month) = 1),
  quoted integer not null check (quoted >= 0),
  ordered integer not null check (ordered >= 0),
  lost integer not null check (lost >= 0)
);

-- Every webhook we have acted on. The primary key makes a repeated event harmless.
create table stripe_events (
  id text primary key,
  received_at timestamptz not null default now()
);

-- Books the visit for a paid deposit. The event, the money and the visit are saved together or not at all.
create function settle_deposit(p_event text, p_quote_key uuid, p_session text, p_intent text, p_amount integer)
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_quote bigint;
  v_deposit deposits;
begin
  select id into v_quote from quotes where key = p_quote_key;
  if v_quote is null then return 'unknown'; end if;
  if p_amount <> 25000 then raise exception 'The payment is not the $250 deposit'; end if;

  insert into stripe_events (id) values (p_event) on conflict do nothing;
  if not found then return 'repeated'; end if;

  -- The lock makes a second event for the same quote wait for the first.
  select * into v_deposit from deposits where quote_id = v_quote for update;
  if v_deposit.status in ('paid', 'refunded') then
    if v_deposit.session_id is distinct from p_session then
      update deposits set extra_session_id = p_session where quote_id = v_quote;
    end if;
    return 'repeated';
  end if;

  update deposits set status = 'paid', session_id = p_session, payment_intent = p_intent, paid_on = current_date where quote_id = v_quote;
  update quotes set status = 'deposit', closed_on = null where id = v_quote;
  begin
    update visits set held_until = null where quote_id = v_quote;
  exception when unique_violation then
    -- Someone else booked this time after the hold ran out. The office picks a new one.
    delete from visits where quote_id = v_quote;
  end;
  return 'settled';
end $$;
revoke execute on function settle_deposit from public;

create function my_role() returns staff_role
language sql stable security definer set search_path = public as $$
  select role from staff where user_id = auth.uid()
$$;

alter table staff enable row level security;
alter table price_books enable row level security;
alter table cost_shares enable row level security;
alter table quotes enable row level security;
alter table quote_prices enable row level security;
alter table deposits enable row level security;
alter table visits enable row level security;
alter table quote_log enable row level security;
alter table earlier_months enable row level security;
alter table stripe_events enable row level security;

create policy "staff read themselves" on staff for select using (user_id = auth.uid());
create policy "owner reads all staff" on staff for select using (my_role() = 'owner');

create policy "staff read quotes" on quotes for select using (my_role() is not null);
create policy "staff read visits" on visits for select using (my_role() is not null);
create policy "office reads prices" on quote_prices for select using (my_role() in ('owner', 'estimator'));
create policy "office reads deposits" on deposits for select using (my_role() in ('owner', 'estimator'));
create policy "office reads the log" on quote_log for select using (my_role() in ('owner', 'estimator'));
create policy "office reads earlier months" on earlier_months for select using (my_role() in ('owner', 'estimator'));
create policy "office reads price books" on price_books for select using (my_role() in ('owner', 'estimator'));
create policy "owner reads costs" on cost_shares for select using (my_role() = 'owner');

-- A price book is only ever added. There is no update policy on purpose: old quotes rely on old prices.
create policy "owner adds price books" on price_books for insert with check (my_role() = 'owner');
