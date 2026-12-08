import type { DocumentOf } from '@/sanity/types'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { PortableText } from '@/components/ui/portable-text'
import { SanityImage } from '@/components/ui/sanity-image'
import { PageBuilder } from '@/components/page-builder/page-builder'
import type { BlockContext } from '@/components/page-builder/types'

export function ArticleTemplate({ doc, context }: { doc: DocumentOf<'article'>; context: BlockContext }) {
  const date = doc.publishedAt ? new Date(doc.publishedAt) : null
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: doc.title,
    ...(date ? { datePublished: date.toISOString() } : {}),
    publisher: { '@type': 'Organization', name: 'Fjord1' },
  }
  return (
    <article>
      <header className="pb-6 pt-8">
        <Container size="narrow" className="space-y-4">
          {date && <time dateTime={date.toISOString()} className="text-sm text-slate-600">{date.toLocaleDateString(context.locale === 'en' ? 'en-GB' : 'nb-NO', { dateStyle: 'long' })}</time>}
          <Heading as="h1">{doc.title}</Heading>
          <PortableText value={doc.lead} className="prose-lg text-slate-700" />
        </Container>
        {doc.mainImage && (
          <Container className="mt-8">
            <SanityImage image={doc.mainImage} aspectRatio={9 / 4} priority sizes="(min-width: 1152px) 1152px, 100vw" className="w-full rounded-2xl" />
          </Container>
        )}
      </header>
      <Container size="narrow">
        <PortableText value={doc.body} />
      </Container>
      <PageBuilder blocks={doc.pageBuilder} context={context} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </article>
  )
}
