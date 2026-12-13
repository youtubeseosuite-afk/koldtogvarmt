// src/lib/seo-check.ts
// NY FIL (kopieret fra FiskoMan). SEO-tjek af en artikel. Ren beregning (ingen AI). Giver en score fra 0 til 100 og en tjekliste.
// Bruges af scripts/seo-tjek.ts, som tjekker artikelfilerne i content/artikler.

import { faqFromMarkdown, slugify, tableOfContents } from "@/lib/article-options";

export type SeoInput = {
  focus: string;
  title: string;
  slug: string;
  teaser: string;
  body: string;
  seoTitle: string;
  seoDescription: string;
  coverPath: string | null;
  coverAlt: string;
  isPillar: boolean;
  pillarPath: string | null; // kategoriens pillar-guide (null hvis ingen, eller hvis denne artikel er den)
};

export type SeoItem = { ok: boolean; warn?: boolean; text: string; weight: number };

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

export function countWords(md: string) {
  const t = md.replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/[#>*_`|[\]()-]/g, " ").trim();
  return t ? t.split(/\s+/).length : 0;
}

export function seoCheck(i: SeoInput): { score: number; items: SeoItem[] } {
  const focus = norm(i.focus);
  // Hele fokusordet, eller alle dets ord som begyndelsen af ord i teksten (dansk bøjning: havørred → havørreden)
  const focusWords = focus.split(/[^a-zæøå0-9]+/).filter((w) => w.length > 1);
  const has = (s: string) => {
    if (!focus) return false;
    const t = norm(s);
    if (t.includes(focus)) return true;
    const words = t.split(/[^a-zæøå0-9]+/);
    return focusWords.length > 0 && focusWords.every((f) => words.some((w) => w.startsWith(f)));
  };
  const effTitle = i.seoTitle.trim() || `${i.title.trim()} · Koldt og Varmt`;
  const effDesc = i.seoDescription.trim() || i.teaser.trim();
  const words = countWords(i.body);
  const minWords = i.isPillar ? 1500 : 600;
  const h2 = tableOfContents(i.body);
  const firstPart = i.body.replace(/^#+.*$/gm, "").trim().slice(0, 600);
  const images = [...i.body.matchAll(/!\[([^\]]*)\]\(/g)];
  const imagesNoAlt = images.filter((m) => !m[1].trim()).length;
  // Interne links: til en kategori eller en artikel (/isbad, /sauna/...), relativt eller med fuld adresse
  const internal = /\]\((https?:\/\/(www\.)?koldtogvarmt\.dk)?\/(isbad|sauna|infraroed|kontrastterapi)(\/|\)|#)/.test(i.body);
  const linksPillar = !i.pillarPath || i.body.includes(`](${i.pillarPath})`);
  const faq = faqFromMarkdown(i.body).length;
  const focusSlug = slugify(i.focus);

  const items: SeoItem[] = [
    { ok: !!focus, text: focus ? `Fokusord: "${i.focus.trim()}"` : "Skriv et fokusord (det folk søger på)", weight: 10 },
    { ok: has(i.title), text: "Fokusordet står i titlen", weight: 12 },
    { ok: has(effTitle), text: "Fokusordet står i SEO-titlen", weight: 8 },
    { ok: has(effDesc), text: "Fokusordet står i metabeskrivelsen", weight: 6 },
    { ok: has(firstPart), text: "Fokusordet står i første afsnit", weight: 8 },
    { ok: h2.some((h) => has(h.text)), text: "Fokusordet står i en mellemrubrik (##)", weight: 6 },
    { ok: !!focusSlug && i.slug.includes(focusSlug), text: "Fokusordet står i adressen", weight: 5 },
    {
      ok: effTitle.length >= 30 && effTitle.length <= 60,
      warn: effTitle.length > 60,
      text: `SEO-titel: ${effTitle.length} tegn (bedst 30-60)`,
      weight: 6,
    },
    {
      ok: effDesc.length >= 120 && effDesc.length <= 160,
      warn: effDesc.length > 0,
      text: `Metabeskrivelse: ${effDesc.length} tegn (bedst 120-160)`,
      weight: 6,
    },
    {
      ok: words >= minWords,
      warn: words >= minWords / 2,
      text: `${words} ord (${i.isPillar ? "en pillar-guide bør have" : "bedst"} mindst ${minWords})`,
      weight: 9,
    },
    { ok: h2.length >= 3, warn: h2.length > 0, text: `${h2.length} mellemrubrikker (mindst 3 giver indholdsfortegnelse)`, weight: 5 },
    { ok: !!i.coverPath && !!i.coverAlt.trim(), text: "Forsidebillede med alt-tekst", weight: 5 },
    {
      ok: images.length > 0 && imagesNoAlt === 0,
      text: images.length === 0 ? "Ingen billeder i teksten (mindst ét)" : imagesNoAlt ? `${imagesNoAlt} billede(r) mangler billedtekst` : "Alle billeder har billedtekst",
      warn: false,
      weight: 3,
    },
    {
      ok: internal && linksPillar,
      warn: internal,
      text: !internal ? "Ingen links til andre artikler eller emner på sitet" : linksPillar ? "Linker til andre artikler" : "Link til kategoriens pillar-guide mangler",
      weight: 7,
    },
    { ok: faq >= 2, warn: faq === 1, text: faq ? `${faq} spørgsmål og svar` : "Ingen spørgsmål og svar (kan vises i Google)", weight: 4 },
  ];

  const total = items.reduce((s, x) => s + x.weight, 0);
  const got = items.reduce((s, x) => s + (x.ok ? x.weight : x.warn ? x.weight / 2 : 0), 0);
  return { score: Math.round((got / total) * 100), items };
}

// Forslag til interne links: kategoriens pillar-guide først, så artikler med flest fælles ord med fokusord og titel
export type LinkTarget = { id: string; title: string; path: string; category: string; is_pillar: boolean };
export function suggestLinks(targets: LinkTarget[], opts: { selfId: string; category: string; focus: string; title: string; body: string }, max = 5) {
  const stop = new Set(["og", "i", "på", "til", "med", "for", "af", "en", "et", "den", "det", "de", "om", "at", "er", "du", "sådan", "hvordan", "din", "dit"]);
  const words = new Set(
    norm(`${opts.focus} ${opts.title}`)
      .split(/[^a-zæøå0-9]+/)
      .filter((w) => w.length > 2 && !stop.has(w))
  );
  return targets
    .filter((t) => t.id !== opts.selfId && !opts.body.includes(`](${t.path})`))
    .map((t) => {
      const overlap = norm(t.title)
        .split(/[^a-zæøå0-9]+/)
        .filter((w) => words.has(w)).length;
      const score = (t.is_pillar && t.category === opts.category ? 100 : 0) + (t.category === opts.category ? 10 : 0) + overlap * 5;
      return { t, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((x) => x.t);
}
