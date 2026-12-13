// src/components/article-body.tsx
// NY FIL (kopieret fra FiskoMan). Viser en artikel skrevet i Markdown: overskrifter med ankre (til indholdsfortegnelsen),
// billeder, tabeller, faktabokse ("> [!fakta]"), tip-bokse ("> [!tip]"), advarsler ("> [!advarsel]"), YouTube-videoer (et link alene på en linje)
// og købsknapper (et affiliate-link alene i et afsnit, fx "[Se isbadet hos Polax](https://www.partner-ads.com/...)").
// Affiliate-links får rel="sponsored nofollow", og artiklen får en annoncemarkering øverst.
// Bruges både i admin-editorens forhåndsvisning og på artikelsiden.

import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Info, Lightbulb, AlertTriangle, ExternalLink } from "lucide-react";
import { headingId, youtubeId } from "@/lib/article-options";
import { fillPrices } from "@/lib/affiliate-prices";

function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node) {
    return textOf((node as { props: { children?: React.ReactNode } }).props.children);
  }
  return "";
}

// Finder "> [!fakta]" osv., fjerner markeringen fra teksten og husker boksens type
type HastNode = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: HastNode[] };
function rehypeBoxes() {
  const visit = (node: HastNode) => {
    if (node.type === "element" && node.tagName === "blockquote") {
      const firstP = node.children?.find((c) => c.type === "element" && c.tagName === "p");
      const firstText = firstP?.children?.[0];
      if (firstText?.type === "text" && firstText.value) {
        const m = /^\s*\[!(fakta|tip|advarsel)\]\s*/i.exec(firstText.value);
        if (m) {
          node.properties = { ...(node.properties ?? {}), dataBox: m[1].toLowerCase() };
          firstText.value = firstText.value.slice(m[0].length);
          // Var markeringen alene i afsnittet, fjernes det tomme afsnit
          if (firstP && !firstText.value && (firstP.children?.length ?? 0) <= 1) {
            node.children = node.children?.filter((c) => c !== firstP);
          } else if (firstP && !firstText.value && firstP.children?.[1]?.type === "element" && firstP.children[1].tagName === "br") {
            firstP.children = firstP.children.slice(2);
          }
        }
      }
    }
    node.children?.forEach(visit);
  };
  return (tree: HastNode) => visit(tree);
}

const BOXES = {
  fakta: { label: "Fakta", icon: Info, cls: "bg-night-900 text-sand-50 [&_strong]:text-ember-400 [&_a]:text-ember-400 [&_li]:marker:text-ember-400", title: "text-ember-400" },
  tip: { label: "Tip", icon: Lightbulb, cls: "bg-ice-300/30 text-night-950", title: "text-night-900" },
  advarsel: { label: "Vigtigt", icon: AlertTriangle, cls: "bg-red-50 text-night-950", title: "text-red-700" },
} as const;

// Links via affiliate-netværk (Partner-ads) er reklame: de markeres som sponsored, så Google ikke tæller dem som anbefalinger,
// og artiklen får en annoncemarkering (markedsføringsloven kræver, at reklame tydeligt fremgår som reklame).
const AFFILIATE_HOSTS = ["partner-ads.com"];

function isAffiliateLink(href: string | undefined) {
  if (!href?.startsWith("http")) return false;
  try {
    const host = new URL(href).hostname.replace(/^www\./, "");
    return AFFILIATE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

function hasAffiliateLinks(markdown: string) {
  return /https?:\/\/[^\s)]*partner-ads\.com/i.test(markdown);
}

export default function ArticleBody({
  markdown,
  beforeHeading,
}: {
  markdown: string;
  // Indsæt noget før mellemrubrik nr. index (0 = første ##)
  beforeHeading?: { index: number; node: React.ReactNode };
}) {
  const seen = new Map<string, number>();
  let h2Count = 0;
  const idFor = (children: React.ReactNode) => {
    let id = headingId(textOf(children).replace(/[*_`]/g, ""));
    const n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    if (n > 0) id = `${id}-${n}`;
    return id;
  };

  const components: Components = {
    h2: ({ children }) => {
      const n = h2Count++;
      const heading = (
        <h2 id={idFor(children)} className="mt-10 scroll-mt-24 text-[26px] font-bold leading-tight text-night-950 sm:text-[28px]">
          {children}
        </h2>
      );
      if (beforeHeading && beforeHeading.index === n) {
        return (
          <>
            {beforeHeading.node}
            {heading}
          </>
        );
      }
      return heading;
    },
    h3: ({ children }) => <h3 className="mt-7 text-[21px] font-semibold leading-snug text-night-950 sm:text-[22px]">{children}</h3>,
    h4: ({ children }) => <h4 className="mt-5 font-semibold text-night-950">{children}</h4>,
    p: ({ children, node }) => {
      // Et YouTube-link alene i et afsnit bliver til en video
      const only = node?.children?.length === 1 ? node.children[0] : null;
      if (only && only.type === "element" && only.tagName === "a") {
        const href = String(only.properties?.href ?? "");
        // Et affiliate-link alene i et afsnit bliver til en købsknap
        if (isAffiliateLink(href)) {
          return (
            <span className="my-5 block">
              <a
                href={href}
                target="_blank"
                rel="sponsored nofollow noopener"
                className="inline-flex items-center gap-2 rounded-full bg-ember-400 px-5 py-3 text-[17px] font-semibold text-night-950 no-underline shadow-sm transition hover:bg-ember-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-night-700"
              >
                {textOf(children)}
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
              </a>
            </span>
          );
        }
        const id = youtubeId(href);
        if (id) {
          return (
            <span className="my-5 block aspect-video overflow-hidden rounded-xl bg-night-950">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${id}`}
                title="YouTube-video"
                loading="lazy"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </span>
          );
        }
      }
      return <p className="my-5">{children}</p>;
    },
    a: ({ href, children }) => {
      const external = href?.startsWith("http") && !href.includes("koldtogvarmt.dk");
      const sponsored = isAffiliateLink(href);
      return (
        <a
          href={href}
          className="font-medium text-night-700 underline decoration-ember-400 decoration-2 underline-offset-2 hover:text-night-950"
          {...(external ? { target: "_blank", rel: sponsored ? "sponsored nofollow noopener" : "noopener noreferrer" } : {})}
        >
          {children}
        </a>
      );
    },
    ul: ({ children }) => <ul className="my-4 list-disc space-y-2 pl-7 marker:text-ice-500">{children}</ul>,
    ol: ({ children }) => <ol className="my-4 list-decimal space-y-2 pl-7 marker:font-semibold marker:text-night-700">{children}</ol>,
    li: ({ children }) => <li>{children}</li>,
    strong: ({ children }) => <strong className="font-semibold text-night-950">{children}</strong>,
    hr: () => <hr className="my-8 border-sand-100" />,
    img: ({ src, alt }) => {
      // Produktbilleder vises direkte fra butikkens server (Partner-ads tillader ikke, at de gemmes lokalt).
      // De vises mindre og på hvid baggrund, så en lang stang eller et lille hjul ikke fylder hele kolonnen.
      const url = typeof src === "string" ? src : "";
      if (/^https:\/\/cdn\.shopify\.com\//.test(url)) {
        return (
          <span className="my-5 block">
            <span className="flex justify-center rounded-xl bg-white p-3 ring-1 ring-sand-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={alt ?? ""} loading="lazy" className="max-h-72 w-auto max-w-full object-contain" />
            </span>
            {alt && <span className="mt-1.5 block text-center text-sm text-night-700">{alt}</span>}
          </span>
        );
      }
      return (
      <span className="my-5 block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={typeof src === "string" ? src : ""} alt={alt ?? ""} loading="lazy" className="w-full rounded-xl" />
        {alt && <span className="mt-1.5 block text-center text-base text-night-700">{alt}</span>}
      </span>
      );
    },
    table: ({ children }) => (
      <div className="my-5 overflow-x-auto rounded-xl ring-1 ring-sand-100">
        <table className="w-full text-left text-base">{children}</table>
      </div>
    ),
    thead: ({ children }) => <thead className="bg-sand-50 text-night-900">{children}</thead>,
    th: ({ children }) => <th className="px-3 py-2 font-semibold">{children}</th>,
    td: ({ children }) => <td className="border-t border-sand-100 px-3 py-2">{children}</td>,
    code: ({ children }) => <code className="rounded bg-sand-100 px-1.5 py-0.5 text-[0.9em]">{children}</code>,
    blockquote: ({ children, node }) => {
      // "> [!fakta]", "> [!tip]" eller "> [!advarsel]" i første linje giver en farvet boks
      const kind = node?.properties?.dataBox as keyof typeof BOXES | undefined;
      if (kind && BOXES[kind]) {
        const box = BOXES[kind];
        const Icon = box.icon;
        return (
          <aside className={`my-5 rounded-xl p-4 ${box.cls}`}>
            <p className={`mb-1 flex items-center gap-2 text-sm font-bold uppercase tracking-wide ${box.title}`}>
              <Icon className="h-4 w-4" aria-hidden /> {box.label}
            </p>
            <div className="text-[18px] [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_p]:my-2">{children}</div>
          </aside>
        );
      }
      return <blockquote className="my-5 border-l-4 border-ember-400 pl-4 italic text-night-800">{children}</blockquote>;
    },
  };

  return (
    <div className="text-[19px] leading-[1.7] text-night-900 sm:text-[20px]">
      {hasAffiliateLinks(markdown) && (
        <p className="mb-6 rounded-lg bg-sand-50 px-4 py-2.5 text-[15px] leading-snug text-night-800 ring-1 ring-sand-100">
          <strong className="font-semibold text-night-950">Annonce:</strong> Artiklen indeholder affiliate-links. Køber du via et link, får
          Koldt og Varmt en lille provision. Det koster ikke dig noget ekstra.
        </p>
      )}
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeBoxes]} components={components}>
        {fillPrices(markdown)}
      </ReactMarkdown>
    </div>
  );
}
