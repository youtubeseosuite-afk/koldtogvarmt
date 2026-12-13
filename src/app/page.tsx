// src/app/page.tsx
// OPDATERET (emnerne linker til kategorisiderne, og de nyeste artikler vises). Forside.

import Link from "next/link";
import { ARTICLE_CATEGORIES, categoryPath } from "@/lib/article-options";
import { listArticles } from "@/lib/articles";
import ArticleCard from "@/components/article-card";

// Nye og planlagte artikler kommer med inden for en time
export const revalidate = 3600;

const farver: Record<string, string> = {
  isbad: "bg-ice-100 border-ice-300",
  kontrastterapi: "bg-ice-100 border-ice-300",
};

export default async function Home() {
  const latest = await listArticles({ limit: 6 });

  return (
    <>
      <section className="bg-night-900 text-white">
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-12">
          <h1 className="max-w-2xl text-3xl font-bold leading-tight sm:text-4xl">
            Guides til isbad, sauna og kuldeterapi derhjemme
          </h1>
          <p className="mt-4 max-w-xl text-ice-100/80">
            Vi samler det, du skal vide, før du køber isbad, saunatelt eller saunatæppe. På dansk og med priser, der
            bliver opdateret hver dag.
          </p>
        </div>
      </section>

      <section aria-label="Emner" className="mx-auto grid max-w-5xl gap-4 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        {ARTICLE_CATEGORIES.map((c) => (
          <Link
            key={c.key}
            href={categoryPath(c.key)}
            className={`rounded-xl border p-5 transition hover:shadow-md ${farver[c.key] ?? "bg-sand-100 border-ember-400/40"}`}
          >
            <h2 className="text-lg font-semibold">{c.label}</h2>
            <p className="mt-2 text-sm text-night-800">{c.description}</p>
          </Link>
        ))}
      </section>

      {latest.length > 0 && (
        <section aria-labelledby="nyeste" className="mx-auto max-w-5xl px-4 pb-12">
          <h2 id="nyeste" className="mb-4 text-2xl font-bold text-night-950">
            Nyeste artikler
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((a) => (
              <ArticleCard key={a.id} a={a} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
