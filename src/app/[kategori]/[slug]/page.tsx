// src/app/[kategori]/[slug]/page.tsx
// NY FIL (kopieret fra FiskoMan og forenklet). Én artikel: brødkrummer, forsidebillede, indholdsfortegnelse, teksten med levende priser,
// pillar-guidens liste over alle artikler i kategorien og "Læs også".
// Opmærkning til Google: Article, BreadcrumbList og FAQPage (fra "Ofte stillede spørgsmål").
// Admins kan se kladder og planlagte artikler med en markering øverst. Alle andre ser kun udgivne.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, CalendarDays, ListOrdered } from "lucide-react";
import { articleCategory, articleImageUrl, articlePath, categoryPath, faqFromMarkdown, tableOfContents } from "@/lib/article-options";
import { getArticle, isLive, listArticles, pricesFor, relatedArticles } from "@/lib/articles";
import { fillPrices } from "@/lib/affiliate-prices";
import ArticleBody from "@/components/article-body";
import ArticleCard from "@/components/article-card";
import Breadcrumbs, { JsonLd } from "@/components/breadcrumbs";
import ViewCounter from "@/components/view-counter";

type Params = { kategori: string; slug: string };

const SITE = "https://koldtogvarmt.dk";

function dkDate(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("da-DK", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Copenhagen" });
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { kategori, slug } = await params;
  const a = await getArticle(kategori, slug);
  if (!a) return { title: "Artiklen findes ikke", robots: { index: false } };
  // Titler og beskrivelser må love et prisspænd, men aldrig indeholde priskoder
  const title = fillPrices(a.seo_title || a.title);
  const description = fillPrices(a.seo_description || a.teaser || "") || undefined;
  const image = a.cover_path ? articleImageUrl(a.cover_path) : undefined;
  return {
    // absolute: SEO-titlen er skrevet til Google og skal ikke have " · Koldt og Varmt" bagpå, hvis den allerede er lang
    title: title.length > 45 ? { absolute: title } : title,
    description,
    alternates: { canonical: articlePath(a) },
    robots: isLive(a) ? undefined : { index: false, follow: false },
    openGraph: {
      title,
      description,
      type: "article",
      url: articlePath(a),
      locale: "da_DK",
      publishedTime: a.published_at ?? undefined,
      modifiedTime: a.updated_at,
      section: articleCategory(a.category)?.label,
      tags: a.tags,
      images: image ? [{ url: image, alt: a.cover_alt ?? a.title }] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description },
  };
}

export default async function ArticlePage({ params }: { params: Promise<Params> }) {
  const { kategori, slug } = await params;
  const category = articleCategory(kategori);
  if (!category) notFound();
  const a = await getArticle(category.key, slug);
  if (!a) notFound();

  const live = isLive(a);
  const [related, clusterAll, prices] = await Promise.all([
    relatedArticles(a),
    // Pillar-guiden linker til alle udgivne artikler i kategorien, så nye artikler får et link ind med det samme
    a.is_pillar ? listArticles({ category: category.key, limit: 200 }) : Promise.resolve([]),
    pricesFor(a.body),
  ]);
  // Teksten med priserne sat ind bruges alle steder, så koder aldrig vises i indholdsfortegnelse, FAQ-data eller brødtekst
  const body = fillPrices(a.body, prices);
  const title = fillPrices(a.title, prices);
  const teaser = a.teaser ? fillPrices(a.teaser, prices) : null;
  const toc = tableOfContents(body);
  const faq = faqFromMarkdown(body);
  const cover = a.cover_path ? articleImageUrl(a.cover_path) : null;
  const updatedLater = a.published_at && new Date(a.updated_at).getTime() - new Date(a.published_at).getTime() > 24 * 3600 * 1000;
  const others = clusterAll.filter((x) => x.id !== a.id).sort((p, q) => p.title.localeCompare(q.title, "da"));

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-8">
      {live && <ViewCounter articleId={a.id} />}

      {!live && (
        <p className="mb-4 rounded-xl bg-ember-400 px-4 py-2 text-sm font-semibold text-night-950">
          {a.status === "draft" ? "Kladde" : `Planlagt til ${dkDate(a.published_at)}`}: kun admins kan se artiklen.{" "}
          <Link href={`/admin/artikler/${a.id}`} className="underline">
            Redigér
          </Link>
        </p>
      )}

      <Breadcrumbs
        items={[
          { label: category.label, href: categoryPath(category.key) },
          { label: title, href: articlePath(a) },
        ]}
      />

      <article className="mt-4">
        <header>
          <h1 className="text-3xl font-bold leading-tight text-night-950 sm:text-4xl">{title}</h1>
          {teaser && <p className="mt-3 text-xl leading-relaxed text-night-800">{teaser}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-night-700">
            <span className="font-medium text-night-900">Koldt og Varmt</span>
            <span className="flex items-center gap-1">
              <CalendarDays className="h-4 w-4" aria-hidden />
              <time dateTime={a.published_at ?? undefined}>{dkDate(a.published_at)}</time>
              {updatedLater && <span>· opdateret {dkDate(a.updated_at)}</span>}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" aria-hidden /> {a.reading_minutes} min. læsning
            </span>
          </div>
        </header>

        {cover && (
          <figure className="mt-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover} alt={a.cover_alt ?? ""} className="aspect-[16/9] w-full rounded-2xl object-cover" fetchPriority="high" />
          </figure>
        )}

        {toc.length >= 3 && (
          <nav aria-labelledby="toc" className="mt-6 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-sand-100">
            <details open className="group">
              <summary id="toc" className="flex cursor-pointer list-none items-center gap-2 font-semibold text-night-950">
                <ListOrdered className="h-4 w-4" aria-hidden /> Indhold
                <span className="ml-auto text-xs font-normal text-night-700 group-open:hidden">Vis</span>
              </summary>
              <ol className="mt-2 list-decimal space-y-1 pl-6 text-[17px] marker:text-night-700">
                {toc.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="text-night-800 hover:text-night-950 hover:underline">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </details>
          </nav>
        )}

        <div className="mt-6">
          <ArticleBody markdown={body} />
        </div>
      </article>

      {a.is_pillar && others.length > 0 && (
        <section aria-labelledby="alle-artikler" className="mt-10">
          <h2 id="alle-artikler" className="mb-3 text-xl font-bold text-night-950">
            Alle artikler om {category.label.toLowerCase()}
          </h2>
          <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {others.map((x) => (
              <li key={x.id}>
                <Link href={articlePath(x)} className="font-medium text-night-700 hover:underline">
                  {fillPrices(x.title)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {related.length > 0 && (
        <section aria-labelledby="relateret" className="mt-10">
          <h2 id="relateret" className="mb-3 text-xl font-bold text-night-950">
            Læs også
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {related.map((r) => (
              <ArticleCard key={r.id} a={r} showCategory={r.category !== a.category} />
            ))}
          </div>
        </section>
      )}

      <p className="mt-8 text-sm">
        <Link href={categoryPath(category.key)} className="font-medium text-night-700 hover:underline">
          Alle artikler om {category.label.toLowerCase()}
        </Link>
      </p>

      {live && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Article",
            headline: title.slice(0, 110),
            description: fillPrices(a.seo_description || a.teaser || "", prices) || undefined,
            image: cover ? [cover] : undefined,
            datePublished: a.published_at,
            dateModified: a.updated_at,
            inLanguage: "da-DK",
            articleSection: category.label,
            keywords: a.tags.join(", ") || undefined,
            mainEntityOfPage: `${SITE}${articlePath(a)}`,
            author: { "@type": "Organization", name: "Koldt og Varmt", url: SITE },
            publisher: { "@type": "Organization", name: "Koldt og Varmt", url: SITE },
          }}
        />
      )}
      {live && faq.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          }}
        />
      )}
    </div>
  );
}
