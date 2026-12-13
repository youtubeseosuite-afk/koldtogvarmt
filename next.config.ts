// next.config.ts
// NY FIL. Next.js-konfiguration for Koldt og Varmt.
// - Billeder fra Supabase Storage (forsidebilleder) og butikkernes Shopify-CDN (produktbilleder, vises fra butikkens server).
// - www.koldtogvarmt.dk sendes permanent videre til koldtogvarmt.dk.
// - Admin-siden får X-Robots-Tag: noindex.

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
      { protocol: "https", hostname: "cdn.shopify.com" },
    ],
  },
  async redirects() {
    return [
      { source: "/:path*", has: [{ type: "host", value: "www.koldtogvarmt.dk" }], destination: "https://koldtogvarmt.dk/:path*", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/admin", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
    ];
  },
};

export default nextConfig;
