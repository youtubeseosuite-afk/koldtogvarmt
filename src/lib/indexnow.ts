// src/lib/indexnow.ts
// NY FIL (kopieret fra FiskoMan). IndexNow: giver Bing (og andre søgemaskiner, der bruger IndexNow) besked, når sider er nye eller ændret,
// så de ikke skal vente på næste crawl. Nøglen er offentlig efter protokollen og ligger også som /<nøgle>.txt i public/.
// Fejl ignoreres altid.

const SITE = "https://koldtogvarmt.dk";
export const INDEXNOW_KEY = "b038d7c8bfad72205754c3cad753110d";

export async function submitIndexNow(paths: string[]) {
  // Kun på produktion, så preview-deploys og lokale test ikke sender noget
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") return { skipped: true };

  const urlList = [...new Set(paths.filter(Boolean).map((p) => (p.startsWith("http") ? p : `${SITE}${p}`)))].slice(0, 10000);
  if (urlList.length === 0) return { sent: 0 };

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: "koldtogvarmt.dk", key: INDEXNOW_KEY, keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`, urlList }),
      signal: AbortSignal.timeout(8000),
    });
    return { sent: urlList.length, status: res.status };
  } catch (e) {
    console.error("IndexNow", e);
    return { sent: 0, error: true };
  }
}
