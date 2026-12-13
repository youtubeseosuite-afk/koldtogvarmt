// src/app/sitemap.ts
// OPDATERET (kategorier og udgivne artikler). koldtogvarmt.dk/sitemap.xml. Bygges på ny mindst hver time, så planlagte artikler kommer med.

import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { ARTICLE_CATEGORIES, articlePath, categoryPath } from "@/lib/article-options";

export const revalidate = 3600;

const SITE = "https://koldtogvarmt.dk";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE}/`, changeFrequency: "daily", priority: 1 },
    ...ARTICLE_CATEGORIES.map((c) => ({ url: `${SITE}${categoryPath(c.key)}`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];

  // Uden cookies (sitemap'et er offentligt): læser kun det, alle må se
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return pages;
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data } = await supabase
    .from("articles")
    .select("slug, category, updated_at, is_pillar")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(5000);

  for (const a of data ?? []) {
    pages.push({ url: `${SITE}${articlePath(a)}`, lastModified: a.updated_at, changeFrequency: "weekly", priority: a.is_pillar ? 0.9 : 0.7 });
  }
  return pages;
}
