import type { DocumentOf } from '@/sanity/types'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { PortableText } from '@/components/ui/portable-text'
import { PageBuilder } from '@/components/page-builder/page-builder'
import type { BlockContext } from '@/components/page-builder/types'

export function CountyTemplate({ doc, context }: { doc: DocumentOf<'county'>; context: BlockContext }) {
  return (
    <article>
      <header className="pb-4 pt-8">
        <Container size="narrow" className="space-y-4">
          <Heading as="h1">{doc.title}</Heading>
          <PortableText value={doc.lead} className="prose-lg text-slate-700" />
        </Container>
      </header>
      <PageBuilder blocks={doc.pageBuilder} context={context} />
    </article>
  )
}
