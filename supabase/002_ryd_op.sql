-- supabase/002_ryd_op.sql
-- NY FIL. Kør i Supabase → SQL Editor, uanset om du har kørt den gamle 001 eller ej. Kan køres flere gange.
-- Fjerner artikel- og admin-tabellerne fra den gamle 001 (artiklerne ligger nu som filer i repoet)
-- og sikrer, at pristabellen findes. Bucket'en article-images bliver liggende tom; den kan slettes under Storage, hvis du vil.

drop policy if exists "article-images: admin uploader" on storage.objects;
drop policy if exists "article-images: admin sletter" on storage.objects;
drop policy if exists "article-images: admin ser" on storage.objects;

drop table if exists public.articles cascade;
drop function if exists public.articles_before_write() cascade;
drop function if exists public.count_article_view(uuid);
drop function if exists public.is_site_admin(uuid) cascade;
drop table if exists public.site_admins cascade;

create table if not exists public.affiliate_prices (
  shop       text not null,
  handle     text not null,
  variant    text not null,
  price      numeric not null,
  compare_at numeric,
  available  boolean not null default true,
  checked_at timestamptz not null default now(),
  primary key (shop, handle, variant)
);
alter table public.affiliate_prices enable row level security;
drop policy if exists "affiliate_prices kan læses af alle" on public.affiliate_prices;
create policy "affiliate_prices kan læses af alle" on public.affiliate_prices for select using (true);
