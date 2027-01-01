-- What a shop needs to work on these tables every day: whole prices, first settings and sign-in.

alter table staff rename column user_id to id;
create or replace function my_role() returns staff_role
language sql stable security definer set search_path = public as $$
  select role from staff where id = auth.uid()
$$;

-- The range alone does not give back the exact price it was made from.
alter table quote_prices
  add column total integer not null check (total between low and high),
  add column final_low integer,
  add column final_high integer;

alter table quote_log add column line integer not null check (line >= 0), add unique (quote_id, line);

-- A shop on its first day. The owner checks both before the first real quote.
insert into cost_shares (line, share) values
  ('base', 0.58), ('wall', 0.58), ('corner', 0.62), ('tall', 0.57), ('island', 0.6), ('door', 0.55), ('finish', 0.52), ('hardware', 0.64), ('crown', 0.6), ('softClose', 0.55), ('install', 0.74);
insert into price_books (version, starts_on, note, prices) values ('2020-1', '2020-01-06', 'Example prices, to be replaced',
  '{"baseBox":560,"baseInch":28,"wallBox":345,"wallInch":18,"drawerBank":240,"openShelf":70,"cornerBase":2120,"cornerWall":1110,"tall":3100,"islandBack":330,"slab":0.95,"shaker":1,"beadboard":1.08,"inset":1.18,"painted":1,"oak":1.12,"walnut":1.28,"knob":9,"cup":14,"bar":18,"push":26,"crownFoot":24,"softCloseDrawer":32,"installVisit":1400,"installBox":115}');

-- The order in which rows were added. The app reads them back in it.
alter table price_books add column seq bigint generated always as identity;
alter table cost_shares add column seq bigint generated always as identity;
alter table quotes add column seq bigint generated always as identity;
alter table quote_prices add column seq bigint generated always as identity;
alter table deposits add column seq bigint generated always as identity;
alter table visits add column seq bigint generated always as identity;
alter table quote_log add column seq bigint generated always as identity;
alter table earlier_months add column seq bigint generated always as identity;
alter table stripe_events add column seq bigint generated always as identity;

-- ---------- Sign-in ----------

create table accounts (
  person_id uuid primary key references staff on delete cascade,
  email text not null unique check (email = lower(email) and email like '%_@_%'),
  password_hash text not null,               -- scrypt, with a salt of its own
  failed_tries integer not null default 0 check (failed_tries >= 0),
  locked_until timestamptz
);

create table sessions (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'), -- the token itself is only in the browser
  person_id uuid not null references accounts on delete cascade,
  expires_at timestamptz not null
);
create index on sessions (person_id);

-- Only the server reads these: there are no policies and no grants.
alter table accounts enable row level security;
alter table sessions enable row level security;
revoke all on accounts, sessions from anon, authenticated;
