import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { arrayItemAttr } from '@/components/page-builder/data-attribute'
import type { BlockProps } from '@/components/page-builder/types'

export default function KeyFigures({ block, context }: BlockProps<'keyFigures'>) {
  const list = (
    <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {block.figures?.map((f) => (
        <div key={f._key} data-sanity={arrayItemAttr(context, 'figures', f._key)} className="rounded-2xl bg-emerald-50 p-6 text-center">
          <dd className="text-3xl font-bold text-emerald-800">{f.value}</dd>
          <dt className="mt-2 text-slate-700">{f.label}</dt>
        </div>
      ))}
    </dl>
  )
  if (context.inColumn) return list
  return (
    <Section theme={block.theme}>
      <Container>
        {block.heading && <Heading as={context.headingLevel} className="mb-8">{block.heading}</Heading>}
        {list}
      </Container>
    </Section>
  )
}
