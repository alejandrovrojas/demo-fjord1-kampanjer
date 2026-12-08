import type { MetadataRoute } from 'next'
import { SITEMAP_QUERY } from '@/sanity/queries'
import { cachedSanity } from '@/sanity/live'
import { HTML_LANG, type Locale } from '@/i18n/config'

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.fjord1.no'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data } = await cachedSanity({ query: SITEMAP_QUERY, perspective: 'published', stega: false })
  return data.map((d) => ({
    url: `${SITE}${d.path}`,
    lastModified: d._updatedAt,
    alternates: {
      languages: Object.fromEntries((d.translations ?? []).filter((t) => t.path).map((t) => [HTML_LANG[t.language as Locale] ?? t.language, `${SITE}${t.path}`])),
    },
  }))
}
