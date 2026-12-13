// src/lib/article-options.ts
// NY FIL (kopieret fra FiskoMan og tilpasset). Kategorierne (pillars), adresser og hjælpefunktioner. Bruges både i browseren og på serveren.

export const ARTICLE_CATEGORIES = [
  {
    key: "isbad",
    label: "Isbad",
    description: "Isbad derhjemme: typer, temperatur, køler, tilbehør og hvad du skal vide, før du køber.",
  },
  {
    key: "sauna",
    label: "Sauna",
    description: "Saunatelte og mobil sauna til haven, terrassen og sommerhuset.",
  },
  {
    key: "infraroed",
    label: "Infrarød sauna",
    description: "Saunatæpper og infrarød sauna, når der ikke er plads til en rigtig sauna.",
  },
  {
    key: "kontrastterapi",
    label: "Kontrastterapi",
    description: "Skift mellem varmt og koldt: sauna og isbad sammen, vildmarksbade og gode rutiner.",
  },
] as const;

export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number]["key"];

export function articleCategory(key: string | null | undefined) {
  return ARTICLE_CATEGORIES.find((c) => c.key === key) ?? null;
}

export function articleImageUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/article-images/${path}`;
}

export function categoryPath(category: string) {
  return `/${category}`;
}

export function articlePath(a: { category: string; slug: string }) {
  return `/${a.category}/${a.slug}`;
}

// "Havørred om foråret – 5 tips!" → "havoerred-om-foraaret-5-tips"
export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/ø/g, "oe")
    .replace(/å/g, "aa")
    .replace(/&/g, " og ")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90)
    .replace(/-+$/g, "");
}

// Overskrift → id til indholdsfortegnelsen
export function headingId(text: string) {
  return slugify(text) || "afsnit";
}

// Overskrifter (##) til indholdsfortegnelsen
export function tableOfContents(markdown: string) {
  const out: { id: string; text: string }[] = [];
  const seen = new Map<string, number>();
  for (const line of markdown.split("\n")) {
    const m = /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (!m) continue;
    const text = m[1].replace(/[*_`]/g, "");
    let id = headingId(text);
    const n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    if (n > 0) id = `${id}-${n}`;
    out.push({ id, text });
  }
  return out;
}

// Spørgsmål og svar (til Google): alle ### under en ## der hedder "Spørgsmål og svar" eller "FAQ"
export function faqFromMarkdown(markdown: string) {
  const lines = markdown.split("\n");
  const out: { q: string; a: string }[] = [];
  let inFaq = false;
  let q: string | null = null;
  let a: string[] = [];
  const flush = () => {
    if (q && a.join(" ").trim()) out.push({ q, a: a.join(" ").replace(/\s+/g, " ").trim() });
    q = null;
    a = [];
  };
  for (const line of lines) {
    const h2 = /^##\s+(.+)/.exec(line);
    if (h2 && !line.startsWith("###")) {
      flush();
      inFaq = /spørgsmål og svar|faq|ofte stillede/i.test(h2[1]);
      continue;
    }
    if (!inFaq) continue;
    const h3 = /^###\s+(.+)/.exec(line);
    if (h3) {
      flush();
      q = h3[1].trim();
      continue;
    }
    if (q) a.push(line.replace(/[*_`>#]/g, "").trim());
  }
  flush();
  return out;
}

// YouTube-adresse → video-id
export function youtubeId(url: string) {
  const m = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/.exec(url);
  return m ? m[1] : null;
}
