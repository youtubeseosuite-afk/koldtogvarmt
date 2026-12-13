// src/app/sitemap.ts
// NY FIL. koldtogvarmt.dk/sitemap.xml. Indtil videre kun forsiden. Artikler og pillar-sider kommer med artikelmodulet.

import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: "https://koldtogvarmt.dk/", changeFrequency: "daily", priority: 1 }];
}
