// src/app/robots.ts
// NY FIL. koldtogvarmt.dk/robots.txt: Google må besøge alt undtagen admin, og finder sitemap'et her.

import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/auth/", "/api/"] }],
    sitemap: "https://koldtogvarmt.dk/sitemap.xml",
    host: "https://koldtogvarmt.dk",
  };
}
