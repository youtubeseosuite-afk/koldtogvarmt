// src/app/layout.tsx
// NY FIL. Rodlayout for hele sitet: sprog, metadata, header og footer med reklamenote.

import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Koldt og Varmt – guides til isbad, sauna og kuldeterapi",
    template: "%s · Koldt og Varmt",
  },
  description:
    "Uafhængige guides og købsguider til isbad, saunatelte, saunatæpper og kuldeterapi derhjemme. Skrevet på dansk, med priser der opdateres dagligt.",
  metadataBase: new URL("https://koldtogvarmt.dk"),
  applicationName: "Koldt og Varmt",
  openGraph: { siteName: "Koldt og Varmt", locale: "da_DK", type: "website" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#10222f",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="da">
      <body className="flex min-h-dvh flex-col">
        <header className="bg-night-900 text-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
            <Link href="/" className="text-lg font-bold tracking-tight">
              <span className="text-ice-300">Koldt</span> og <span className="text-ember-400">Varmt</span>
            </Link>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-night-950 text-sm text-ice-100/80">
          <div className="mx-auto max-w-5xl space-y-2 px-4 py-8">
            <p>
              Koldt og Varmt indeholder reklamelinks. Køber du via et link, får vi en lille provision fra butikken. Det
              koster ikke dig noget ekstra.
            </p>
            <p>
              Priserne bliver opdateret dagligt, men de kan ændre sig, og varer kan blive udsolgt. Tjek altid prisen hos
              butikken, før du køber.
            </p>
            <p className="pt-2 text-ice-100/50">© {new Date().getFullYear()} koldtogvarmt.dk</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
