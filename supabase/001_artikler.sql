-- supabase/001_artikler.sql
-- NY FIL. Kør i Supabase → SQL Editor. Kopieret fra FiskoMan (020, 022 og 047) og tilpasset Koldt og Varmt.
-- Tabeller: site_admins, articles, affiliate_prices
-- Lager: article-images (forsidebilleder og billeder i teksten, kun admins kan lægge op)
-- Funktioner: is_site_admin, count_article_view

-- =========================================================
-- ADMINS (tilføj dig selv bagefter, se nederst)
-- =========================================================
create table if not exists public.site_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.site_admins enable row level security;
-- Ingen policies: kun service role og funktionen herunder kan læse tabellen.

create or replace function public.is_site_admin(uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.site_admins where user_id = uid);
$$;
grant execute on function public.is_site_admin(uuid) to anon, authenticated;

-- =========================================================
-- ARTIKLER
-- =========================================================
create table if not exists public.articles (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  category         text not null check (category in ('isbad','sauna','infraroed','kontrastterapi')),
  title            text not null check (char_length(trim(title)) between 5 and 120),
  teaser           text check (char_length(teaser) <= 300),
  body             text not null default '' check (char_length(body) <= 100000),   -- Markdown
  cover_path       text,                                                            -- sti i article-images
  cover_alt        text check (char_length(cover_alt) <= 200),
  tags             text[] not null default '{}',
  focus_keyword    text check (char_length(focus_keyword) <= 80),
  is_pillar        boolean not null default false,                                  -- kategoriens store guide
  status           text not null default 'draft' check (status in ('draft','published')),
  published_at     timestamptz,                                                     -- i fremtiden = planlagt
  seo_title        text check (char_length(seo_title) <= 70),
  seo_description  text check (char_length(seo_description) <= 170),
  reading_minutes  int not null default 1,
  views            int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists articles_public_idx   on public.articles (published_at desc) where status = 'published';
create index if not exists articles_category_idx on public.articles (category, published_at desc) where status = 'published';
create index if not exists articles_tags_idx     on public.articles using gin (tags);
-- Højst én pillar-guide pr. kategori
create unique index if not exists articles_one_pillar_idx on public.articles (category) where is_pillar;
-- Unikt fokusord pr. artikel (mod kannibalisering)
create unique index if not exists articles_focus_keyword_idx on public.articles (lower(focus_keyword)) where focus_keyword is not null;

-- Læsetid, opdateret-tid og udgivelsestid sættes af databasen
create or replace function public.articles_before_write()
returns trigger language plpgsql set search_path = '' as $$
declare
  words int;
begin
  -- Kun visninger ændret? Så rør ikke "opdateret"
  if tg_op = 'UPDATE' and (new.slug, new.category, new.title, new.teaser, new.body, new.cover_path, new.cover_alt, new.tags,
      new.focus_keyword, new.is_pillar, new.status, new.published_at, new.seo_title, new.seo_description)
    is not distinct from (old.slug, old.category, old.title, old.teaser, old.body, old.cover_path, old.cover_alt, old.tags,
      old.focus_keyword, old.is_pillar, old.status, old.published_at, old.seo_title, old.seo_description) then
    return new;
  end if;

  words := coalesce(array_length(regexp_split_to_array(trim(coalesce(new.body, '')), '\s+'), 1), 0);
  new.reading_minutes := greatest(1, round(words / 200.0)::int);
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  if tg_op = 'INSERT' then
    new.views := 0;
    new.created_at := now();
  end if;
  return new;
end; $$;

drop trigger if exists articles_before_write on public.articles;
create trigger articles_before_write
  before insert or update on public.articles
  for each row execute function public.articles_before_write();

alter table public.articles enable row level security;

drop policy if exists "articles: læs udgivne" on public.articles;
create policy "articles: læs udgivne"
  on public.articles for select
  using ((status = 'published' and published_at <= now()) or public.is_site_admin(auth.uid()));
drop policy if exists "articles: admin opretter" on public.articles;
create policy "articles: admin opretter"
  on public.articles for insert to authenticated
  with check (public.is_site_admin(auth.uid()));
drop policy if exists "articles: admin retter" on public.articles;
create policy "articles: admin retter"
  on public.articles for update to authenticated
  using (public.is_site_admin(auth.uid())) with check (public.is_site_admin(auth.uid()));
drop policy if exists "articles: admin sletter" on public.articles;
create policy "articles: admin sletter"
  on public.articles for delete to authenticated
  using (public.is_site_admin(auth.uid()));

-- Visninger (alle kan tælle en visning op, også gæster)
create or replace function public.count_article_view(p_article uuid)
returns void language sql security definer set search_path = '' as $$
  update public.articles set views = views + 1
  where id = p_article and status = 'published' and published_at <= now();
$$;
grant execute on function public.count_article_view(uuid) to anon, authenticated;

-- =========================================================
-- BILLEDER (kun admins kan lægge op og slette)
-- =========================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('article-images', 'article-images', true, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;

drop policy if exists "article-images: admin uploader" on storage.objects;
create policy "article-images: admin uploader"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'article-images' and public.is_site_admin(auth.uid()));
drop policy if exists "article-images: admin sletter" on storage.objects;
create policy "article-images: admin sletter"
  on storage.objects for delete to authenticated
  using (bucket_id = 'article-images' and public.is_site_admin(auth.uid()));
drop policy if exists "article-images: admin ser" on storage.objects;
create policy "article-images: admin ser"
  on storage.objects for select to authenticated
  using (bucket_id = 'article-images' and public.is_site_admin(auth.uid()));

-- =========================================================
-- LEVENDE PRISER (opdateres hver morgen af /api/cron/priser, kommer i en senere PR)
-- Kode i teksten: {{pris:<butik>/<handle>:<variant>|<reservepris>}}, fx {{pris:polax.dk/air-plus-isbad|2299}}
-- =========================================================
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

-- =========================================================
-- GØR DIG SELV TIL ADMIN (når du har oprettet din bruger i Authentication → Users):
--   insert into public.site_admins (user_id)
--   select id from auth.users where email = 'din@mail.dk';
-- =========================================================
