import type { MetadataRoute } from 'next'

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.fjord1.no'

export default function robots(): MetadataRoute.Robots {
  // Opt-in only: this site is a replica of fjord1.no and must not compete with it in search.
  const allowIndexing = process.env.ALLOW_INDEXING === 'true'
  return {
    rules: allowIndexing ? { userAgent: '*', allow: '/', disallow: ['/api/'] } : { userAgent: '*', disallow: '/' },
    sitemap: `${SITE}/sitemap.xml`,
  }
}
