import { defineDocuments, defineLocations, type PresentationPluginOptions } from 'sanity/presentation'

const ROUTABLE = `_type in ["page", "article", "route", "county"]`

/** Documents store their full public path in `slug.current` (e.g. `/eng/news/x`), so the URL maps 1:1. */
const pathLocation = defineLocations({
  select: { title: 'title', path: 'slug.current' },
  resolve: (doc) => ({ locations: doc?.path ? [{ title: doc.title ?? 'Uten tittel', href: doc.path }] : [] }),
})

/**
 * Repeating params (`:path*`) arrive as an ARRAY of segments (path-to-regexp v6 semantics),
 * e.g. ["ruteoversikt", "moere-og-romsdal", "aukra-hollingsholmen"] – so join them in GROQ.
 * The language is implied by the URL: nynorsk at `/`, English under `/eng`.
 */
export const resolve: PresentationPluginOptions['resolve'] = {
  mainDocuments: defineDocuments([
    { route: '/', filter: `${ROUTABLE} && slug.current == "/"` },
    { route: '/eng', filter: `${ROUTABLE} && slug.current == "/eng"` },
    { route: '/eng/:path*', filter: `${ROUTABLE} && slug.current == "/eng/" + array::join($path, "/")` },
    { route: '/:path*', filter: `${ROUTABLE} && slug.current == "/" + array::join($path, "/")` },
  ]),
  locations: {
    page: pathLocation,
    article: pathLocation,
    route: pathLocation,
    county: pathLocation,
    // A strekningsside lives on its samband's URL, selected by query params
    routeLeg: defineLocations({
      select: { routeTitle: 'route.title', path: 'route.slug.current', from: 'leg.from.id', to: 'leg.to.id', fromName: 'leg.from.name', toName: 'leg.to.name' },
      resolve: (doc) => ({
        locations:
          doc?.path && doc.from && doc.to
            ? [
                { title: `${doc.fromName} → ${doc.toName}`, href: `${doc.path}?${new URLSearchParams({ from: doc.from, to: doc.to })}` },
                { title: doc.routeTitle ?? 'Samband', href: doc.path },
              ]
            : [],
      }),
    }),
  },
}
