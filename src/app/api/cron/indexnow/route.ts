// src/app/api/cron/indexnow/route.ts
// NY FIL (kopieret fra FiskoMan). Giver Bing besked (IndexNow) om artikler, der er gået live det seneste døgn, fx planlagte artikler kl. 7.
// Bygger også siderne på ny, så de nye artikler står på forsiden, kategorisiden og i sitemap'et med det samme.
// Kaldes af Vercel Cron hver morgen (se vercel.json). Kræver CRON_SECRET som de andre cron-jobs.

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { articlePath, categoryPath } from "@/lib/article-options";
import { articlesPublishedBetween } from "@/lib/articles";
import { submitIndexNow } from "@/lib/indexnow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Ikke tilladt" }, { status: 401 });
  }

  const now = new Date();
  const since = new Date(now.getTime() - 25 * 60 * 60 * 1000); // lidt over et døgn, så intet falder mellem to kørsler
  const rows = articlesPublishedBetween(since, now);
  if (rows.length === 0) return NextResponse.json({ sent: 0 });

  revalidatePath("/sitemap.xml");
  revalidatePath("/");
  const paths = ["/"];
  for (const r of rows) {
    revalidatePath(categoryPath(r.category));
    revalidatePath(articlePath(r));
    paths.push(articlePath(r), categoryPath(r.category));
  }

  const result = await submitIndexNow(paths);
  console.log("indexnow cron", rows.length, result);
  return NextResponse.json({ articles: rows.length, ...result });
}
