// src/app/[kategori]/page.tsx
// NY FIL (kopieret fra FiskoMan og forenklet). En kategori (fx /isbad): den store guide øverst og alle artikler i kategorien.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ARTICLE_CATEGORIES, articleCategory, articlePath, categoryPath } from "@/lib/article-options";
import { listArticles } from "@/lib/articles";
import ArticleCard from "@/components/article-card";
import Breadcrumbs, { JsonLd } from "@/components/breadcrumbs";

type Params = { kategori: string };

export const revalidate = 3600;
export function generateStaticParams() {
  return ARTICLE_CATEGORIES.map((c) => ({ kategori: c.key }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { kategori } = await params;
  const c = articleCategory(kategori);
  if (!c) return { title: "Siden findes ikke", robots: { index: false } };
  const title = `${c.label}: guides og købsguider`;
  return {
    title,
    description: c.description,
    alternates: { canonical: categoryPath(c.key) },
    openGraph: { title: `${title} – Koldt og Varmt`, description: c.description, url: categoryPath(c.key), type: "website" },
  };
}

export default async function CategoryPage({ params }: { params: Promise<Params> }) {
  const { kategori } = await params;
  const c = articleCategory(kategori);
  if (!c) notFound();

  const articles = await listArticles({ category: c.key, limit: 200 });
  const pillar = articles.find((a) => a.is_pillar) ?? null;
  const rest = articles.filter((a) => a !== pillar);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:py-8">
      <Breadcrumbs items={[{ label: c.label, href: categoryPath(c.key) }]} />
      <header>
        <h1 className="text-3xl font-bold text-night-950 sm:text-4xl">{c.label}</h1>
        <p className="mt-2 max-w-2xl text-night-800">{c.description}</p>
      </header>

      {pillar && <ArticleCard a={pillar} showCategory={false} large />}

      {rest.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((a) => (
            <ArticleCard key={a.id} a={a} showCategory={false} />
          ))}
        </div>
      ) : (
        !pillar && (
          <p className="rounded-2xl bg-white p-6 text-center text-sm text-night-800 shadow-sm ring-1 ring-sand-100">
            De første artikler om emnet er på vej.
          </p>
        )
      )}

      <section aria-label="Andre emner" className="border-t border-sand-100 pt-5">
        <p className="mb-2 text-sm font-semibold text-night-900">Andre emner</p>
        <div className="flex flex-wrap gap-2">
          {ARTICLE_CATEGORIES.filter((x) => x.key !== c.key).map((x) => (
            <Link
              key={x.key}
              href={categoryPath(x.key)}
              className="rounded-full bg-white px-3 py-1 text-sm font-medium text-night-800 ring-1 ring-sand-100 hover:ring-night-700"
            >
              {x.label}
            </Link>
          ))}
        </div>
      </section>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: c.label,
          description: c.description,
          url: `https://koldtogvarmt.dk${categoryPath(c.key)}`,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: articles.map((a, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `https://koldtogvarmt.dk${articlePath(a)}`,
              name: a.title,
            })),
          },
        }}
      />
    </div>
  );
}
