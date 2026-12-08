import { stegaClean } from 'next-sanity'
import { cn } from '@/lib/cn'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { PageBuilder } from '@/components/page-builder/page-builder'
import { arrayItemAttr } from '@/components/page-builder/data-attribute'
import type { BlockProps } from '@/components/page-builder/types'

const grids = { one: '', two: 'md:grid-cols-2', three: 'md:grid-cols-3' }

/** Themed container with 1–3 columns. Nested blocks render with `inColumn` + h3 headings. */
export default function SectionBlock({ block, context }: BlockProps<'sectionBlock'>) {
  const layout = (stegaClean(block.layout) as keyof typeof grids | undefined) ?? 'one'
  const columnContext = { ...context, inColumn: true, headingLevel: 'h3' as const }
  return (
    <Section theme={block.theme}>
      <Container size={layout === 'one' ? 'narrow' : 'default'}>
        {block.heading && <Heading as={context.headingLevel} className="mb-8">{block.heading}</Heading>}
        <div className={cn('grid gap-8', grids[layout])}>
          {block.columns?.map((column) => (
            <div key={column._key} className="space-y-6" data-sanity={arrayItemAttr(context, 'columns', column._key)}>
              <PageBuilder
                blocks={column.content}
                context={columnContext}
                path={`${context.blockPath}.columns[_key=="${column._key}"].content`}
              />
            </div>
          ))}
        </div>
      </Container>
    </Section>
  )
}
