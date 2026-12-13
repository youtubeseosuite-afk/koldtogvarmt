// src/lib/affiliate-prices.ts
// NY FIL (kopieret fra FiskoMan, udvidet med butik). Levende priser i købsguiderne. Skriv en pris i artiklen som en kode:
//   {{pris:polax.dk/air-plus-isbad|2299}}           → laveste aktuelle pris for produktet hos polax.dk
//   {{pris:smeltsauna.dk/glod-telt:Basic|7695}}      → aktuel pris for varianten "Basic"
// "handle" er det sidste stykke af produktets adresse i butikken (<butik>/products/<handle>).
// Tallet efter | er reserveprisen, som vises i admin-forhåndsvisningen, og hvis prisen ikke er hentet endnu.
// Priserne hentes hver morgen af /api/cron/priser og ligger i tabellen affiliate_prices.

export const PRICE_TOKEN = /\{\{pris:([a-z0-9][a-z0-9.-]*)\/([a-z0-9][a-z0-9-]*)(?::([^|}]+))?(?:\|([\d.,]+))?\}\}/gi;

export type PriceRow = { shop: string; handle: string; variant: string; price: number; compare_at: number | null; available: boolean };
export type ProductRef = { shop: string; handle: string };

export function formatKr(n: number) {
  const hasOre = Math.round(n * 100) % 100 !== 0;
  return (
    n.toLocaleString("da-DK", { minimumFractionDigits: hasOre ? 2 : 0, maximumFractionDigits: hasOre ? 2 : 0 }) + " kr."
  );
}

const parseFallback = (s?: string) => (s ? Number(s.replace(/\./g, "").replace(",", ".")) : NaN);

// Alle produkter (butik + handle), der bruges i en tekst
export function priceProducts(markdown: string): ProductRef[] {
  const seen = new Map<string, ProductRef>();
  for (const m of markdown.matchAll(PRICE_TOKEN)) {
    const shop = m[1].toLowerCase().replace(/^www\./, "");
    const handle = m[2].toLowerCase();
    seen.set(`${shop}/${handle}`, { shop, handle });
  }
  return [...seen.values()];
}

// Kun handles (til databaseforespørgslen; butikken matches bagefter)
export function priceHandles(markdown: string) {
  return [...new Set(priceProducts(markdown).map((p) => p.handle))];
}

const norm = (s: string) => s.toLowerCase().replace(/[\s"'’]/g, "");

export function pickPrice(rows: PriceRow[], shop: string, handle: string, variant?: string): PriceRow | null {
  const own = rows.filter((r) => r.shop === shop.toLowerCase().replace(/^www\./, "") && r.handle === handle.toLowerCase());
  if (!own.length) return null;
  if (!variant) return own.reduce((a, b) => (b.price < a.price ? b : a));
  const v = norm(variant);
  return own.find((r) => norm(r.variant) === v) ?? own.find((r) => norm(r.variant).includes(v)) ?? null;
}

// Sætter priser ind i teksten. Uden rækker (fx i admin-forhåndsvisningen) bruges reserveprisen.
export function fillPrices(markdown: string, rows: PriceRow[] = []) {
  return markdown.replace(
    PRICE_TOKEN,
    (_m, shop: string, handle: string, variant: string | undefined, fb: string | undefined) => {
      const row = pickPrice(rows, shop, handle, variant?.trim());
      if (row) return formatKr(Number(row.price)) + (row.available ? "" : " (udsolgt lige nu)");
      const f = parseFallback(fb);
      return Number.isFinite(f) ? formatKr(f) : "se pris i butikken";
    }
  );
}
