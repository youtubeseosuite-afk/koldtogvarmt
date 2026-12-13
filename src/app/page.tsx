// src/app/page.tsx
// NY FIL. Forside (midlertidig). Viser de tre hovedemner. Artikellisterne kommer, når artikelmodulet er på plads.

const emner = [
  {
    titel: "Isbad",
    tekst: "Isbad derhjemme: typer, temperatur, køler og hvad du skal vide, før du køber.",
    farve: "bg-ice-100 border-ice-300",
  },
  {
    titel: "Sauna",
    tekst: "Saunatelte og mobil sauna til haven, terrassen og sommerhuset.",
    farve: "bg-sand-100 border-ember-400/40",
  },
  {
    titel: "Infrarød",
    tekst: "Saunatæpper og infrarød sauna, når der ikke er plads til en rigtig sauna.",
    farve: "bg-sand-100 border-ember-400/40",
  },
];

export default function Home() {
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

      <section className="mx-auto grid max-w-5xl gap-4 px-4 py-10 sm:grid-cols-3">
        {emner.map((e) => (
          <div key={e.titel} className={`rounded-xl border p-5 ${e.farve}`}>
            <h2 className="text-lg font-semibold">{e.titel}</h2>
            <p className="mt-2 text-sm text-night-800">{e.tekst}</p>
            <p className="mt-4 text-xs font-medium uppercase tracking-wide text-night-800/60">Kommer snart</p>
          </div>
        ))}
      </section>
    </>
  );
}
