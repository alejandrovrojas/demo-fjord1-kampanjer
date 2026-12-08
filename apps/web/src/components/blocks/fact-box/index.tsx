import { Container } from '@/components/ui/container'
import { PortableText } from '@/components/ui/portable-text'
import type { BlockProps } from '@/components/page-builder/types'

export default function FactBox({ block, context }: BlockProps<'factBox'>) {
  const box = (
    <aside className="my-6 rounded-lg border-l-4 border-brand-700 bg-sky-50 p-6">
      {block.heading && <p className="mb-2 text-lg font-semibold text-brand-900">{block.heading}</p>}
      <PortableText value={block.content} />
    </aside>
  )
  return context.inColumn ? box : <Container size="narrow">{box}</Container>
}
