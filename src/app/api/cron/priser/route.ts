// src/app/api/cron/priser/route.ts
// NY FIL (kopieret fra FiskoMan og udvidet til flere butikker). Henter aktuelle priser for alle produkter, der bruges med
// {{pris:<butik>/<handle>...}} i artiklerne (udgivne og planlagte), og gemmer dem i affiliate_prices.
// Opdaterer derefter de sider, der viser priserne. Kaldes af Vercel Cron hver morgen (se vercel.json). Kræver CRON_SECRET.
// Butikkerne skal køre Shopify (<butik>/products/<handle>.js). Andre butikker kommer på listen "missing", og siden viser reserveprisen.

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { serviceSupabase } from "@/lib/supabase/service";
import { articlePath, categoryPath } from "@/lib/article-options";
import { priceProducts, type ProductRef } from "@/lib/affiliate-prices";
import { articlesWithPrices } from "@/lib/articles";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type ShopifyVariant = { title: string; price: number; compare_at_price: number | null; available: boolean };

async function fetchProduct({ shop, handle }: ProductRef): Promise<ShopifyVariant[] | null> {
  try {
    const res = await fetch(`https://${shop}/products/${handle}.js`, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
      headers: { "user-agent": "Koldt og Varmt prisopdatering (koldtogvarmt.dk)" },
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { variants?: ShopifyVariant[] };
    return j.variants ?? null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Ikke tilladt" }, { status: 401 });
  }
  const db = serviceSupabase();
  const articles = articlesWithPrices();

  const seen = new Map<string, ProductRef>();
  for (const a of articles) for (const p of priceProducts(a.text)) seen.set(`${p.shop}/${p.handle}`, p);
  const products = [...seen.values()];

  const now = new Date().toISOString();
  const rows: Record<string, unknown>[] = [];
  const missing: string[] = [];
  for (let i = 0; i < products.length; i += 5) {
    const batch = products.slice(i, i + 5);
    const results = await Promise.all(batch.map(fetchProduct));
    batch.forEach((p, k) => {
      const variants = results[k];
      if (!variants?.length) return void missing.push(`${p.shop}/${p.handle}`);
      for (const v of variants) {
        rows.push({
          shop: p.shop,
          handle: p.handle,
          variant: v.title === "Default Title" ? "standard" : v.title,
          price: v.price / 100, // Shopify .js giver prisen i øre
          compare_at: v.compare_at_price ? v.compare_at_price / 100 : null,
          available: !!v.available,
          checked_at: now,
        });
      }
    });
  }
  if (rows.length) {
    const { error } = await db.from("affiliate_prices").upsert(rows, { onConflict: "shop,handle,variant" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Siderne med priser bygges på ny med det samme (titler med priser vises også på forsiden og kategorisiderne)
  for (const a of articles) revalidatePath(articlePath(a));
  for (const c of new Set(articles.map((a) => a.category))) revalidatePath(categoryPath(c));
  revalidatePath("/");

  return NextResponse.json({ products: products.length, variants: rows.length, missing });
}
