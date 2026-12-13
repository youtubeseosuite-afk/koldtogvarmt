// src/components/breadcrumbs.tsx
// NY FIL (kopieret fra FiskoMan). Brødkrummer, både synlige og som opmærkning til Google (BreadcrumbList).

import Link from "next/link";
import { ChevronRight } from "lucide-react";

export type Crumb = { label: string; href: string };

export function JsonLd({ data }: { data: object }) {
  // "<" escapes, så teksten aldrig kan afslutte script-tagget
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  const all = [{ label: "Forside", href: "/" }, ...items];
  return (
    <>
      <nav aria-label="Brødkrummer" className="text-sm text-night-700">
        <ol className="flex flex-wrap items-center gap-1">
          {all.map((c, i) => (
            <li key={c.href} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-night-700/60" aria-hidden />}
              {i < all.length - 1 ? (
                <Link href={c.href} className="hover:underline">
                  {c.label}
                </Link>
              ) : (
                <span aria-current="page" className="line-clamp-1 font-medium text-night-900">
                  {c.label}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: all.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: c.label,
            item: `https://koldtogvarmt.dk${c.href}`,
          })),
        }}
      />
    </>
  );
}
