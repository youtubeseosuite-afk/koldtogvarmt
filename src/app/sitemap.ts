// src/app/sitemap.ts
// OPDATERET (artiklerne læses fra markdown-filerne). koldtogvarmt.dk/sitemap.xml. Bygges på ny hver time, så planlagte artikler kommer med.

import type { MetadataRoute } from "next";
import { ARTICLE_CATEGORIES, articlePath, categoryPath } from "@/lib/article-options";
import { listArticles } from "@/lib/articles";

export const revalidate = 3600;

const SITE = "https://koldtogvarmt.dk";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articles = await listArticles({ limit: 5000 });
  return [
    { url: `${SITE}/`, changeFrequency: "daily", priority: 1 },
    ...ARTICLE_CATEGORIES.map((c) => ({ url: `${SITE}${categoryPath(c.key)}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...articles.map((a) => ({
      url: `${SITE}${articlePath(a)}`,
      lastModified: a.updated_at,
      changeFrequency: "weekly" as const,
      priority: a.is_pillar ? 0.9 : 0.7,
    })),
  ];
}
