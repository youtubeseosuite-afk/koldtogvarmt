// src/lib/articles.ts
// OPDATERET (artiklerne ligger nu som markdown-filer i repoet i stedet for i databasen). Ingen admin og intet login.
// Én fil pr. artikel: content/artikler/<kategori>/<slug>.md, med oplysningerne øverst (se content/README.md).
// En artikel vises, når published_at er passeret og draft ikke er true. Planlagte artikler kommer altså frem af sig selv.

import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import matter from "gray-matter";
import { articleCategory } from "@/lib/article-options";
import { priceHandles, type PriceRow } from "@/lib/affiliate-prices";
import { publicSupabase } from "@/lib/supabase/public";

export type ArticleCard = {
  id: string; // = "<kategori>/<slug>"
  slug: string;
  category: string;
  title: string;
  teaser: string | null;
  cover: string | null; // fx /billeder/bedste-isbad.webp
  cover_alt: string | null;
  is_pillar: boolean;
  reading_minutes: number;
  published_at: string | null;
  updated_at: string;
};

export type Article = ArticleCard & {
  body: string;
  tags: string[];
  draft: boolean;
  focus_keyword: string | null;
  seo_title: string | null;
  seo_description: string | null;
};

const DIR = path.join(process.cwd(), "content", "artikler");

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : str(v) ? new Date(String(v)).toISOString() : null);

// Læser alle artikelfiler én gang pr. forespørgsel/bygning
const allArticles = cache((): Article[] => {
  if (!fs.existsSync(DIR)) return [];
  const out: Article[] = [];
  for (const cat of fs.readdirSync(DIR)) {
    if (!articleCategory(cat)) continue;
    const catDir = path.join(DIR, cat);
    if (!fs.statSync(catDir).isDirectory()) continue;
    for (const file of fs.readdirSync(catDir)) {
      if (!file.endsWith(".md")) continue;
      const slug = file.replace(/\.md$/, "");
      const { data, content } = matter(fs.readFileSync(path.join(catDir, file), "utf8"));
      const words = content.trim().split(/\s+/).filter(Boolean).length;
      const published = iso(data.published_at);
      out.push({
        id: `${cat}/${slug}`,
        slug,
        category: cat,
        title: str(data.title) ?? slug,
        teaser: str(data.teaser),
        cover: str(data.cover),
        cover_alt: str(data.cover_alt),
        is_pillar: data.is_pillar === true,
        reading_minutes: Math.max(1, Math.round(words / 200)),
        published_at: published,
        updated_at: iso(data.updated_at) ?? published ?? new Date(0).toISOString(),
        body: content,
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        draft: data.draft === true,
        focus_keyword: str(data.focus_keyword),
        seo_title: str(data.seo_title),
        seo_description: str(data.seo_description),
      });
    }
  }
  return out.sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""));
});

// Udgivet og ikke planlagt til senere
export function isLive(a: { draft?: boolean; published_at: string | null }) {
  return !a.draft && !!a.published_at && new Date(a.published_at).getTime() <= Date.now();
}

const toCard = ({ body: _b, tags: _t, draft: _d, focus_keyword: _f, seo_title: _s, seo_description: _sd, ...card }: Article): ArticleCard => card;

export async function listArticles({ category, limit = 50 }: { category?: string; limit?: number } = {}) {
  return allArticles()
    .filter((a) => isLive(a) && (!category || a.category === category))
    .slice(0, limit)
    .map(toCard);
}

// Kun udgivne artikler. Kladder og planlagte giver null (siden svarer "findes ikke").
export async function getArticle(category: string, slug: string) {
  const a = allArticles().find((x) => x.category === category && x.slug === slug);
  return a && isLive(a) ? a : null;
}

// Alle artikler, også planlagte (til at bygge siderne på forhånd)
export function allArticleParams() {
  return allArticles()
    .filter((a) => !a.draft)
    .map((a) => ({ kategori: a.category, slug: a.slug }));
}

// Artikler, der er gået live i tidsrummet (til IndexNow-cron'en)
export function articlesPublishedBetween(from: Date, to: Date) {
  return allArticles()
    .filter((a) => !a.draft && a.published_at && new Date(a.published_at) > from && new Date(a.published_at) <= to)
    .map((a) => ({ category: a.category, slug: a.slug }));
}

// Alle artikler med priskoder, også planlagte (til pris-cron'en, så priserne er klar, når artiklen udgives)
export function articlesWithPrices() {
  return allArticles()
    .filter((a) => !a.draft)
    .map((a) => ({ category: a.category, slug: a.slug, text: allText(a) }))
    .filter((a) => a.text.includes("{{pris:"));
}

// "Læs også": samme kategori først, derefter fælles tags. Pillar-guider vises ikke her.
export async function relatedArticles(a: Article, limit = 3) {
  const score = (x: Article) => x.tags.filter((t) => a.tags.includes(t)).length + (x.category === a.category ? 2 : 0);
  return allArticles()
    .filter((x) => isLive(x) && x.id !== a.id && !x.is_pillar && score(x) > 0)
    .map((x, i) => ({ x, s: score(x) * 100 - i }))
    .sort((p, q) => q.s - p.s)
    .slice(0, limit)
    .map(({ x }) => toCard(x));
}

// Al tekst i en artikel, der kan indeholde priskoder (titel, teaser, SEO-felter og brødtekst)
export function allText(a: Pick<Article, "title" | "teaser" | "seo_title" | "seo_description" | "body">) {
  return [a.title, a.teaser ?? "", a.seo_title ?? "", a.seo_description ?? "", a.body].join("\n");
}

// Aktuelle priser for de produkter, artiklen bruger ({{pris:...}} i teksten). Fejler hentningen, bruges reserveprisen.
export async function pricesFor(markdown: string): Promise<PriceRow[]> {
  const handles = priceHandles(markdown);
  const supabase = publicSupabase();
  if (!handles.length || !supabase) return [];
  const { data } = await supabase
    .from("affiliate_prices")
    .select("shop, handle, variant, price, compare_at, available")
    .in("handle", handles);
  return (data ?? []) as PriceRow[];
}
