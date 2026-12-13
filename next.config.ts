// next.config.ts
// OPDATERET (ingen admin; artikelfilerne i content/ kommer med på serveren). Next.js-konfiguration for Koldt og Varmt.
// - Produktbilleder vises fra butikkernes Shopify-CDN (de må ikke gemmes lokalt).
// - www.koldtogvarmt.dk sendes permanent videre til koldtogvarmt.dk.

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.shopify.com" }],
  },
  // Artiklerne læses fra content/ ved hver opdatering af siderne, så filerne skal med i serverpakken
  outputFileTracingIncludes: {
    "/**": ["./content/**/*"],
  },
  async redirects() {
    return [
      { source: "/:path*", has: [{ type: "host", value: "www.koldtogvarmt.dk" }], destination: "https://koldtogvarmt.dk/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
