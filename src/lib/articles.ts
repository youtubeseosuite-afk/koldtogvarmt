// src/lib/articles.ts
// NY FIL (kopieret fra FiskoMan og forenklet). Henter udgivne artikler, én artikel, relaterede artikler og priser.
// Row Level Security viser kun udgivne artikler til almindelige besøgende. Admins kan også se kladder (til forhåndsvisning).

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { priceHandles, type PriceRow } from "@/lib/affiliate-prices";

export type ArticleCard = {
  id: string;
  slug: string;
  category: string;
  title: string;
  teaser: string | null;
  cover_path: string | null;
  cover_alt: string | null;
  is_pillar: boolean;
  reading_minutes: number;
  published_at: string | null;
  updated_at: string;
};

export type Article = ArticleCard & {
  body: string;
  tags: string[];
  status: "draft" | "published";
  seo_title: string | null;
  seo_description: string | null;
  views: number;
};

const CARD = "id, slug, category, title, teaser, cover_path, cover_alt, is_pillar, reading_minutes, published_at, updated_at";

// Udgivet og ikke planlagt til senere
export function isLive(a: { status?: string; published_at: string | null }) {
  return (a.status ?? "published") === "published" && !!a.published_at && new Date(a.published_at).getTime() <= Date.now();
}

export async function listArticles({ category, limit = 50 }: { category?: string; limit?: number } = {}) {
  const supabase = await createClient();
  let q = supabase
    .from("articles")
    .select(CARD)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(limit);
  if (category) q = q.eq("category", category);
  const { data } = await q;
  return (data ?? []) as ArticleCard[];
}

export const getArticle = cache(async (category: string, slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("articles")
    .select(`${CARD}, body, tags, status, seo_title, seo_description, views`)
    .eq("category", category)
    .eq("slug", slug)
    .maybeSingle();
  return (data as Article) ?? null;
});

// PostgREST-liste til .or(): {"a","b c"} med citationstegn escaped
const pgList = (xs: string[]) => `{${xs.map((x) => `"${x.replace(/["\\]/g, "\\$&")}"`).join(",")}}`;

// "Læs også": samme kategori først, men også artikler fra andre kategorier med samme tags. Pillar-guider vises ikke her.
export async function relatedArticles(a: Article, limit = 3) {
  const supabase = await createClient();
  const ors = [`category.eq.${a.category}`];
  if (a.tags.length) ors.push(`tags.ov.${pgList(a.tags)}`);
  const base = () =>
    supabase
      .from("articles")
      .select(`${CARD}, tags`)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .neq("id", a.id)
      .eq("is_pillar", false)
      .order("published_at", { ascending: false })
      .limit(60);
  let { data, error } = await base().or(ors.join(","));
  // Afviser databasen filteret (fx et tag med mærkelige tegn), vises bare artikler fra samme kategori
  if (error) ({ data, error } = await base().eq("category", a.category));
  const rows = (data ?? []) as (ArticleCard & { tags: string[] })[];
  const score = (x: (typeof rows)[number]) => x.tags.filter((t) => a.tags.includes(t)).length + (x.category === a.category ? 2 : 0);
  return rows
    .map((x, i) => ({ x, s: score(x) * 100 - i }))
    .sort((p, q) => q.s - p.s)
    .slice(0, limit)
    .map(({ x: { tags: _t, ...card } }) => card as ArticleCard);
}

// Aktuelle priser for de produkter, artiklen bruger ({{pris:...}} i teksten). Fejler hentningen, bruges reserveprisen.
export async function pricesFor(markdown: string): Promise<PriceRow[]> {
  const handles = priceHandles(markdown);
  if (!handles.length) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("affiliate_prices")
    .select("shop, handle, variant, price, compare_at, available")
    .in("handle", handles);
  return (data ?? []) as PriceRow[];
}
