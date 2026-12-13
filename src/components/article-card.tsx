// src/components/article-card.tsx
// NY FIL (kopieret fra FiskoMan). Kort til en artikel: forsidebillede, kategori, titel, teaser og læsetid.

import Link from "next/link";
import { Clock, BookOpen } from "lucide-react";
import { articleCategory, articleImageUrl, articlePath } from "@/lib/article-options";
import type { ArticleCard as Card } from "@/lib/articles";

export default function ArticleCard({ a, showCategory = true, large = false }: { a: Card; showCategory?: boolean; large?: boolean }) {
  return (
    <Link
      href={articlePath(a)}
      className={`group flex overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-sand-100 transition hover:ring-night-700 ${
        large ? "flex-col sm:flex-row" : "flex-col"
      }`}
    >
      <div className={`relative shrink-0 overflow-hidden bg-night-900 ${large ? "aspect-[16/9] sm:aspect-auto sm:w-1/2" : "aspect-[16/9]"}`}>
        {a.cover_path ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={articleImageUrl(a.cover_path)}
            alt={a.cover_alt ?? ""}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-ice-300">
            <BookOpen className="h-8 w-8" aria-hidden />
          </span>
        )}
        {a.is_pillar && (
          <span className="absolute left-3 top-3 rounded-full bg-ember-400 px-2.5 py-1 text-xs font-bold text-night-950">Den store guide</span>
        )}
      </div>
      <div className={`flex flex-1 flex-col gap-1.5 ${large ? "p-5 sm:p-6" : "p-4"}`}>
        {showCategory && (
          <span className="text-xs font-semibold uppercase tracking-wide text-ice-500">{articleCategory(a.category)?.label}</span>
        )}
        <h3 className={`font-bold leading-snug text-night-950 group-hover:underline ${large ? "text-2xl" : "text-lg"}`}>{a.title}</h3>
        {a.teaser && <p className={`text-sm text-night-800 ${large ? "line-clamp-4" : "line-clamp-2"}`}>{a.teaser}</p>}
        <p className="mt-auto flex items-center gap-3 pt-1 text-xs text-night-700">
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden /> {a.reading_minutes} min.
          </span>
        </p>
      </div>
    </Link>
  );
}
