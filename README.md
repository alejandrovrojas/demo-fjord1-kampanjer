# Fjord1: Next.js + Sanity (migration POC)

This is an AI-assisted proof of concept for moving **fjord1.no** from eZ Platform v2 + Netgen Layouts to **Next.js 16 (App Router, Cache Components) + Sanity v6**. Every page on the current site was scraped, clustered into blocks, and imported into Sanity (`0a52r4gv / production`).

```
apps/web            Next.js 16 – page builder, templates, Entur/Freshservice/Webcruiter integrations
apps/studio         Sanity Studio v6 – schemas, desk structure, i18n, Mux, Presentation
packages/sanity-types   TypeGen output shared by web + scripts
packages/entur          Entur queries + strekning logic shared by web + studio
scripts/migration   crawl → analyze → enrich-entur → transform → import
data/               crawl output + reports (raw HTML is git-ignored)
docs/               media-migration.md
estimate/           fjord1-estimat.xlsx
```

## Run it

```bash
pnpm install
pnpm --filter studio dev          # http://localhost:3333
pnpm --filter web dev             # http://localhost:3000  (Sanity CORS already allows :3000 and :3100)
```

## Migration pipeline (idempotent)

```bash
pnpm crawl                                    # sitemap + link BFS + ajax collections, robots.txt respected, ~1 req/s
pnpm analyze                                  # → data/block-inventory.md (types, variants, DOM signatures)
pnpm --filter migration exec tsx src/news-order.ts     # article order (old articles have no dates)
pnpm --filter migration exec tsx src/enrich-entur.ts   # stop names → NSR StopPlace ids (cached)
pnpm transform                                # → data/documents.ndjson + transform-report.md
pnpm run migrate:import                       # re-uses ids by natural key, prunes stale docs
pnpm typegen                                  # schema + GROQ → packages/sanity-types
```

## Architecture notes

- **Page builder.**
  - One shared `pageBuilder` array with 32 blocks, grouped in the insert menu.
  - Each block has a schema (`apps/studio/src/schemaTypes/blocks`), a GROQ fragment (`apps/web/src/sanity/queries/fragments/blocks.ts`) and a component folder (`apps/web/src/components/blocks/<name>`).
  - `components/page-builder/registry.ts` maps `_type → next/dynamic(import())`, so every block is its own chunk.
- **Queries.**
  - Projected fragments with no top-level spreads.
  - One query per URL (`DOCUMENT_BY_PATH_QUERY`) with type-conditional projections.
  - Everything is typed by TypeGen, and component props derive from `StegaBranded<…QUERY_RESULT>`.
- **Caching.**
  - `defineLive({ strict: true })` with a single `'use cache'` boundary (`cachedSanity`).
  - Pages are prerendered with `generateStaticParams` (428 at build).
  - Draft mode renders a dynamic variant inside `<Suspense>`.
  - Entur is cached for 60 s.
- **URLs.**
  - They are identical to the old site: nynorsk at `/`, English at `/eng`.
  - `proxy.ts` rewrites internally to `/[locale]/…`.
  - 502 legacy redirects live in Sanity (`redirect` docs) and load into `next.config.ts`. They include the 86 dead vessel pages and 300 route-tab URLs, which now go to `?fane=<tab>`.
  - Case-only differences are handled by a case-insensitive fallback.
- **i18n.** Document-level with `@sanity/document-internationalization`. Translations were linked from the old site's hreflang tags (111 pairs).
- **Entur.**
  - Departures come straight from JourneyPlanner v3 (`trip`, water legs only).
  - The old custom proxy API is gone.
  - Stop IDs were matched automatically for 90 of 94 names.
  - **Strekningar.** A samband's stops and strekningar come from its Entur lines (`enturLines`, or the boat lines between the end stops). Visitors pick one with `?from=&to=`, which accepts stop place, quay or old stop IDs.
  - **Search.** The front-page "Rutesøk" block searches Frå → Til + dato over every samband's stops and opens the samband that sails that strekning (`?from&to&date`). Samband pages use the same search, limited to their own stops.
  - A `routeLeg` (strekningsside) gives one strekning its own content and layout (`extend` / `replace` / `custom`), for one or both directions. Editors create these from the "Strekningar" tab on the samband.
- **Media.** Cloudinary URLs are kept as `legacyUrl` until the Media Library migration; see `docs/media-migration.md`.

## Known gaps (tracked in the estimate)

- Design system: the styling is placeholder Tailwind tokens.
- The map is a static OSM embed.
- Search is basic GROQ matching.
- Freshservice needs API credentials; without them, submissions are only validated and logged.
- The Webcruiter RSS URL needs confirming.
- 5 routes lack NSR stop IDs (express boats, and stops with no geocoder match).
- Articles have no publish dates (the old site never showed them).
- 524 images have no alt text.
- 4 `htmlEmbed` blocks need replacing.
