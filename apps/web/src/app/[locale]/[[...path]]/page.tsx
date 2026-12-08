import type { Metadata } from 'next'
import { draftMode } from 'next/headers'
import { notFound, permanentRedirect } from 'next/navigation'
import { stegaClean } from 'next-sanity'
import { Suspense } from 'react'
import { DOCUMENT_BY_PATH_QUERY, DOCUMENT_SEO_QUERY, LAYOUT_QUERY, PATH_CASE_INSENSITIVE_QUERY, STATIC_PATHS_QUERY } from '@/sanity/queries'
import { PUBLISHED, cachedSanity, getFetchOptions, type FetchOptions } from '@/sanity/live'
import { urlFor } from '@/sanity/image'
import { HTML_LANG, isLocale, publicPath, toParams, type Locale } from '@/i18n/config'
import { SiteHeader } from '@/components/layout/site-header'
import { SiteFooter } from '@/components/layout/site-footer'
import { GlobalMessage } from '@/components/layout/global-message'
import { PageTemplate } from '@/components/templates/page-template'
import { ArticleTemplate } from '@/components/templates/article-template'
import { RouteTemplate } from '@/components/templates/route-template'
import { CountyTemplate } from '@/components/templates/county-template'
import type { BlockContext } from '@/components/page-builder/types'

type Props = PageProps<'/[locale]/[[...path]]'>

export async function generateStaticParams() {
  const { data: paths } = await cachedSanity({ query: STATIC_PATHS_QUERY, perspective: 'published', stega: false })
  return paths.map((p) => toParams(p))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, path } = await params
  if (!isLocale(locale)) return {}
  const { data: doc } = await cachedSanity({ query: DOCUMENT_SEO_QUERY, params: { path: publicPath(locale, path) }, perspective: 'published', stega: false })
  if (!doc) return {}
  const image = doc.seo.image ?? doc.fallbackImage
  const imageUrl = image?.asset ? urlFor(image).width(1200).height(630).url() : image?.legacyUrl
  const languages = Object.fromEntries(
    (doc.translations ?? []).filter((t) => t.language && t.path).map((t) => [HTML_LANG[t.language as Locale] ?? t.language, t.path!]),
  )
  return {
    title: doc.path === '/' || doc.path === '/eng' ? { absolute: doc.seo.title ?? 'Fjord1' } : doc.seo.title,
    description: doc.seo.description,
    alternates: { canonical: doc.path, languages },
    robots: doc.seo.noIndex ? { index: false } : undefined,
    openGraph: {
      title: doc.seo.title ?? undefined,
      description: doc.seo.description ?? undefined,
      type: doc._type === 'article' ? 'article' : 'website',
      locale: HTML_LANG[locale].replace('-', '_'),
      images: imageUrl ? [{ url: imageUrl, width: 1200, height: 630 }] : undefined,
    },
  }
}

/** Params and draft mode are read inside <Suspense>; paths from generateStaticParams still prerender fully. */
export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<main id="main" className="flex-1" aria-busy="true" />}>
      <ResolvedPage params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function ResolvedPage({ params, searchParams }: Pick<Props, 'params' | 'searchParams'>) {
  const { locale, path } = await params
  if (!isLocale(locale)) notFound()
  const { isEnabled: isDraftMode } = await draftMode()
  const fetchOptions = isDraftMode ? await getFetchOptions() : PUBLISHED
  return <CachedPage locale={locale} path={publicPath(locale, path)} fetchOptions={fetchOptions} searchParams={searchParams} />
}

type CachedPageProps = { locale: Locale; path: string; fetchOptions: FetchOptions; searchParams: Props['searchParams'] }

async function CachedPage({ locale, path, fetchOptions, searchParams }: CachedPageProps) {
  const [{ data: doc }, { data: layout }] = await Promise.all([
    cachedSanity({ query: DOCUMENT_BY_PATH_QUERY, params: { path }, ...fetchOptions }),
    cachedSanity({ query: LAYOUT_QUERY, params: { locale }, ...fetchOptions }),
  ])
  if (!doc) {
    const { data: canonical } = await cachedSanity({ query: PATH_CASE_INSENSITIVE_QUERY, params: { path }, perspective: 'published', stega: false })
    if (canonical && canonical !== path) permanentRedirect(canonical)
    notFound()
  }

  const context: BlockContext = {
    locale,
    documentId: doc._id,
    documentType: doc._type,
    routeId: doc._type === 'route' ? doc._id : undefined,
    countyId: doc._type === 'county' ? doc._id : undefined,
    fetchOptions,
    headingLevel: 'h2',
  }
  const alternate = doc.translations?.find((t) => t.language && stegaClean(t.language) !== locale)?.path
  const alternatePath = alternate ? stegaClean(alternate) : null

  return (
    <>
      <SiteHeader locale={locale} navigation={layout.navigation} alternatePath={alternatePath} />
      <GlobalMessage message={layout.settings?.globalMessage} />
      <main id="main" className="flex-1">
        {doc._type === 'page' && <PageTemplate doc={doc} context={context} isHome={path === (layout.settings?.homePath ?? '/')} />}
        {doc._type === 'article' && <ArticleTemplate doc={doc} context={context} />}
        {doc._type === 'route' && <RouteTemplate doc={doc} context={context} searchParams={searchParams} />}
        {doc._type === 'county' && <CountyTemplate doc={doc} context={context} />}
      </main>
      <SiteFooter footer={layout.footer} />
    </>
  )
}
