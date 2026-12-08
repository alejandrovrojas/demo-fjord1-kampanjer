import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { PortableText } from '@/components/ui/portable-text'
import type { BlockProps } from '@/components/page-builder/types'

export default function HeadingBlock({ block, context }: BlockProps<'headingBlock'>) {
  const content = (
    <div className="pt-4">
      <Heading as={context.headingLevel}>{block.heading}</Heading>
      <PortableText value={block.intro} className="mt-3 text-lg" />
    </div>
  )
  return context.inColumn ? content : <Container>{content}</Container>
}
