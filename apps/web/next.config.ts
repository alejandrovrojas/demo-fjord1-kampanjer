import type { NextConfig } from 'next'
import { createClient } from 'next-sanity'
import { sanity } from 'next-sanity/live/cache-life'

/** Escape path-to-regexp special characters in legacy eZ URLs, e.g. `/(page)/prices`. */
const escapeSource = (path: string) => path.replace(/[()[\]{}?*+:!]/g, (c) => `\\${c}`)

const nextConfig: NextConfig = {
  cacheComponents: true,
  transpilePackages: ['@fjord1/entur'],
  cacheLife: { default: sanity },
  images: {
    loader: 'custom',
    loaderFile: './src/lib/image-loader.ts',
  },
  logging: { fetches: { fullUrl: true } },
  async headers() {
    // Keep every response out of search indexes unless explicitly enabled (see robots.ts).
    if (process.env.ALLOW_INDEXING === 'true') return []
    return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
  },
  async redirects() {
    // On Vercel /studio is routed to the Studio service (vercel.json); locally it runs on its own port.
    const studio =
      process.env.NODE_ENV === 'development'
        ? [{ source: '/studio/:path*', destination: 'http://localhost:3333/:path*', permanent: false }]
        : []
    // Legacy URL map lives in Sanity (`redirect` documents) so editors can maintain it.
    const client = createClient({
      projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? 'cfeond31',
      dataset: process.env.NEXT_PUBLIC_SANITY_DATASET ?? 'production',
      apiVersion: '2026-09-01',
      useCdn: false,
    })
    const redirects = await client.fetch<{ source: string; destination: string; permanent: boolean }[]>(
      `*[_type == "redirect" && defined(source) && defined(destination)]{ source, destination, permanent }`,
    )
    // Next matches redirect sources case-insensitively, so case-only legacy redirects
    // (/Berekraft/x → /berekraft/x) would loop. Those are handled by the page's case-insensitive fallback.
    return [
      ...studio,
      ...redirects
        .filter((r) => r.source.toLowerCase() !== r.destination.split('?')[0]!.toLowerCase())
        .map((r) => ({ source: escapeSource(r.source), destination: r.destination, permanent: r.permanent !== false })),
    ]
  },
}

export default nextConfig
