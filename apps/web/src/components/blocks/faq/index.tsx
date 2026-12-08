import { toPlainText } from '@portabletext/react'
import type { PortableTextBlock } from '@portabletext/types'
import { Accordion } from '@/components/ui/accordion'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { PortableText } from '@/components/ui/portable-text'
import { Section } from '@/components/ui/section'
import { arrayItemAttr } from '@/components/page-builder/data-attribute'
import type { BlockProps } from '@/components/page-builder/types'

export default function FaqBlock({ block, context }: BlockProps<'faqBlock'>) {
  const items = (block.items ?? []).filter((item) => item._id).map((item) => ({
    id: item._key,
    dataSanity: arrayItemAttr(context, 'items', item._key),
    title: item.question,
    content: <PortableText value={item.answer} />,
  }))
  if (!items.length) return null

  // FAQPage structured data for search engines
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: (block.items ?? []).filter((i) => i._id).map((i) => ({ '@type': 'Question', name: i.question, acceptedAnswer: { '@type': 'Answer', text: toPlainText((i.answer ?? []) as PortableTextBlock[]) } })),
  }
  const content = (
    <>
      {block.heading && <Heading as={context.headingLevel} className="mb-6">{block.heading}</Heading>}
      <Accordion items={items} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  )
  if (context.inColumn) return content
  return (
    <Section>
      <Container size="narrow">{content}</Container>
    </Section>
  )
}
