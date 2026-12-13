// scripts/seo-tjek.ts
// NY FIL. Tjekker artikelfiler med SEO-tjekket (src/lib/seo-check.ts) og andre faste regler for sitet.
// Kør: npx tsx scripts/seo-tjek.ts                   (alle artikler)
//      npx tsx scripts/seo-tjek.ts content/artikler/isbad/isbad-derhjemme.md
// Afslutter med fejlkode, hvis en artikel ikke scorer 100, eller hvis en fast regel er brudt.

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { seoCheck } from "../src/lib/seo-check";
import { fillPrices } from "../src/lib/affiliate-prices";

const ROOT = path.join(process.cwd(), "content", "artikler");

function files(): string[] {
  const args = process.argv.slice(2);
  if (args.length) return args;
  return fs
    .readdirSync(ROOT)
    .flatMap((cat) => {
      const dir = path.join(ROOT, cat);
      return fs.statSync(dir).isDirectory() ? fs.readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => path.join(dir, f)) : [];
    });
}

// Alle fokusord på tværs af artiklerne (mod kannibalisering)
const focusOwners = new Map<string, string[]>();

let failed = false;
const all = files();
const parsed = all.map((file) => ({ file, ...matter(fs.readFileSync(file, "utf8")) }));
for (const p of parsed) {
  const f = String(p.data.focus_keyword ?? "").trim().toLowerCase();
  if (f) focusOwners.set(f, [...(focusOwners.get(f) ?? []), p.file]);
}

for (const { file, data, content } of parsed) {
  const category = path.basename(path.dirname(file));
  const slug = path.basename(file, ".md");
  const isPillar = data.is_pillar === true;
  const pillarFile = fs.existsSync(path.join(ROOT, category))
    ? fs.readdirSync(path.join(ROOT, category)).find((f) => {
        if (!f.endsWith(".md") || f === `${slug}.md`) return false;
        return matter(fs.readFileSync(path.join(ROOT, category, f), "utf8")).data.is_pillar === true;
      })
    : undefined;

  // Tjekket køres på teksten, som læseren ser den (priskoder erstattet af reservepriser)
  const body = fillPrices(content);
  const { score, items } = seoCheck({
    focus: String(data.focus_keyword ?? ""),
    title: fillPrices(String(data.title ?? "")),
    slug,
    teaser: fillPrices(String(data.teaser ?? "")),
    body,
    seoTitle: fillPrices(String(data.seo_title ?? "")),
    seoDescription: fillPrices(String(data.seo_description ?? "")),
    coverPath: data.cover ? String(data.cover) : null,
    coverAlt: String(data.cover_alt ?? ""),
    isPillar,
    pillarPath: isPillar || !pillarFile ? null : `/${category}/${pillarFile.replace(/\.md$/, "")}`,
  });

  // Faste regler (Partner-ads og sitets egne)
  const rules: { ok: boolean; text: string }[] = [];
  const affiliate = /partner-ads\.com/i.test(content);
  const hasPrices = /\{\{pris:/.test(content);
  if (hasPrices || affiliate) {
    rules.push({
      ok: /priserne bliver opdateret dagligt/i.test(content),
      text: "Prisnote i teksten (\"Priserne bliver opdateret dagligt ...\")",
    });
  }
  rules.push({
    ok:
      !/\b\d{1,3}(\.\d{3})*(,\d{2})? kr\.?/.test(
        content
          .replace(/\{\{pris:[^}]*\}\}/g, "")
          // Prisspænd og -løfter er fast tekst og er tilladt: "fra 499 til 5.499 kr.", "under 3.000 kr."
          .replace(/\bfra [\d.]+ til [\d.]+ kr\.?/gi, "")
          .replace(/\b(under|op til|over) [\d.]+ kr\.?/gi, "")
      ) || data.allow_fixed_prices === true,
    text: "Ingen faste produktpriser i brødteksten (brug {{pris:...}}). Prisspænd i titel/intro er ok.",
  });
  for (const m of content.matchAll(/!\[[^\]]*\]\((\/[^)\s]+)\)/g)) {
    rules.push({ ok: fs.existsSync(path.join(process.cwd(), "public", m[1])), text: `Billedet findes i public: ${m[1]}` });
  }
  if (data.cover) {
    rules.push({ ok: fs.existsSync(path.join(process.cwd(), "public", String(data.cover))), text: `Forsidebilledet findes i public: ${data.cover}` });
  }
  const owners = focusOwners.get(String(data.focus_keyword ?? "").trim().toLowerCase()) ?? [];
  rules.push({ ok: owners.length <= 1, text: owners.length > 1 ? `Fokusordet bruges også i: ${owners.filter((o) => o !== file).join(", ")}` : "Unikt fokusord" });
  rules.push({ ok: !!data.published_at, text: "published_at er sat" });

  const broken = rules.filter((r) => !r.ok);
  const ok = score === 100 && broken.length === 0;
  if (!ok) failed = true;

  console.log(`\n${ok ? "✅" : "❌"} ${file}: ${score}/100`);
  for (const it of items) console.log(`   ${it.ok ? "✓" : it.warn ? "~" : "✗"} ${it.text}`);
  for (const r of rules) console.log(`   ${r.ok ? "✓" : "✗"} ${r.text}`);
}

if (all.length === 0) console.log("Ingen artikler fundet.");
process.exit(failed ? 1 : 0);
