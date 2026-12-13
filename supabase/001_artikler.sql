-- supabase/001_artikler.sql
-- OPDATERET (kun pristabellen; artiklerne ligger nu som markdown-filer i repoet, og der er ingen admin).
-- Kør i Supabase → SQL Editor på et nyt projekt. Har du kørt den gamle udgave, så kør 002_ryd_op.sql i stedet.

-- LEVENDE PRISER (opdateres hver morgen af /api/cron/priser, kommer i en senere PR)
-- Kode i teksten: {{pris:<butik>/<handle>:<variant>|<reservepris>}}, fx {{pris:polax.dk/air-plus-isbad|2299}}
create table if not exists public.affiliate_prices (
  shop       text not null,           -- fx polax.dk
  handle     text not null,           -- sidste del af /products/<handle>
  variant    text not null,
  price      numeric not null,
  compare_at numeric,
  available  boolean not null default true,
  checked_at timestamptz not null default now(),
  primary key (shop, handle, variant)
);
alter table public.affiliate_prices enable row level security;
-- Alle må læse priserne (de vises på offentlige sider). Kun service role (cron-jobbet) skriver.
drop policy if exists "affiliate_prices kan læses af alle" on public.affiliate_prices;
create policy "affiliate_prices kan læses af alle" on public.affiliate_prices for select using (true);
