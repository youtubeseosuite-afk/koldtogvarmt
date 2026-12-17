# Artikler

Én fil pr. artikel: `content/artikler/<kategori>/<slug>.md`. Kategorierne er `isbad`, `sauna`, `infraroed` og `kontrastterapi`.
Adressen bliver `koldtogvarmt.dk/<kategori>/<slug>`.

Øverst i filen står oplysningerne om artiklen:

```
---
title: "Bedste isbad 2027 – top 5 fra 499 til 6.999 kr."
teaser: "Kort indledning, der vises under titlen og på kortene."
seo_title: "Bedste isbad 2027: top 5 til hjemmet"
seo_description: "120-160 tegn til Google."
focus_keyword: "bedste isbad"
tags: ["isbad", "køber"]
is_pillar: false
published_at: "2027-01-10T07:00:00+01:00"
cover: "/billeder/bedste-isbad.webp"
cover_alt: "Isbad i en have om vinteren"
draft: false
---
```

- `published_at` i fremtiden = planlagt. Artiklen dukker op af sig selv (inden for en time).
- `draft: true` skjuler artiklen.
- Forsidebilleder lægges i `public/billeder/`. Produktbilleder hentes fra butikkens server (cdn.shopify.com) og må ikke gemmes her.
- Priser skrives som koder: `{{pris:polax.dk/air-plus-isbad|2299}}` eller `{{pris:smeltsauna.dk/glod-telt:Basic|7695}}`.
- Et affiliate-link alene i et afsnit bliver til en købsknap.
- Bokse: `> [!fakta]`, `> [!tip]` og `> [!advarsel]`.
- "## Ofte stillede spørgsmål" med `###`-spørgsmål bliver til FAQ-opmærkning til Google.

## Affiliate-links (Partner-ads)

Link-format: `https://www.partner-ads.com/dk/klikbanner.php?partnerid=35220&bannerid=<banner-id>&htmlurl=<URL-encoded produkt-URL>`

| Butik | Partner-id | Banner-id |
|---|---|---|
| Smelt Sauna (smeltsauna.dk) | 35220 | 114748 |
| Polax (polax.dk) | 35220 | mangler |
| Restly (restly.dk) | 35220 | 114298 |

Et affiliate-link alene i sit eget afsnit bliver til en købsknap og får automatisk `rel="sponsored nofollow"`.
