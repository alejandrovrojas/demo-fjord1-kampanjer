import { Alert } from '@/components/ui/alert'
import { Container } from '@/components/ui/container'
import { PortableText } from '@/components/ui/portable-text'
import { SanityLink } from '@/components/ui/sanity-link'
import { getDictionary } from '@/i18n/dictionary'
import type { BlockProps } from '@/components/page-builder/types'

export default function ImportantMessage({ block, context }: BlockProps<'importantMessage'>) {
  const t = getDictionary(context.locale)
  return (
    <Container size="narrow" className="my-6">
      <Alert severity={block.severity} title={block.heading}>
        <PortableText value={block.content} prose={false} />
        {block.link && (
          <SanityLink link={block.link} className="mt-2 inline-block font-semibold underline">
            {t.readMore}
          </SanityLink>
        )}
      </Alert>
    </Container>
  )
}
