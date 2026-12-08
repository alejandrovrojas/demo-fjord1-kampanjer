import type { DocumentOf } from '@/sanity/types'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { PortableText } from '@/components/ui/portable-text'
import { SanityImage } from '@/components/ui/sanity-image'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageBuilder } from '@/components/page-builder/page-builder'
import type { BlockContext } from '@/components/page-builder/types'

export function PageTemplate({ doc, context, isHome }: { doc: DocumentOf<'page'>; context: BlockContext; isHome: boolean }) {
  return (
    <article>
      {!isHome && (
        <header className="pb-4 pt-8">
          <Container size="narrow" className="space-y-4">
            {doc.parent && <Breadcrumbs items={[doc.parent]} />}
            <Heading as="h1">{doc.title}</Heading>
            <PortableText value={doc.lead} className="prose-lg text-slate-700" />
          </Container>
          {doc.heroImage && (
            <Container className="mt-8">
              <SanityImage image={doc.heroImage} aspectRatio={21 / 9} priority sizes="100vw" className="w-full rounded-2xl" />
            </Container>
          )}
        </header>
      )}
      {isHome && <h1 className="sr-only">{doc.title}</h1>}
      <PageBuilder blocks={doc.pageBuilder} context={context} />
    </article>
  )
}
