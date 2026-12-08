import { Container } from '@/components/ui/container'
import { PortableText } from '@/components/ui/portable-text'
import { Section } from '@/components/ui/section'
import type { BlockProps } from '@/components/page-builder/types'

export default function RichTextBlock({ block, context }: BlockProps<'richTextBlock'>) {
  const content = <PortableText value={block.content} />
  if (context.inColumn) return content
  return (
    <Section>
      <Container size="narrow">{content}</Container>
    </Section>
  )
}
