import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { getDictionary } from '@/i18n/dictionary'
import type { BlockProps } from '@/components/page-builder/types'
import { SearchBox } from './search-box.client'

export default function ContentSearch({ block, context }: BlockProps<'contentSearch'>) {
  const t = getDictionary(context.locale)
  return (
    <Container size="narrow" className="my-8">
      {block.heading && <Heading as={context.headingLevel} className="mb-4">{block.heading}</Heading>}
      <SearchBox locale={context.locale} label={t.search} placeholder={t.searchPlaceholder} faqLabel={t.searchFaq} />
    </Container>
  )
}
