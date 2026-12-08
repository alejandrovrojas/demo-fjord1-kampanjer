import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { SanityLink } from '@/components/ui/sanity-link'
import { arrayItemAttr } from '@/components/page-builder/data-attribute'
import type { BlockProps } from '@/components/page-builder/types'

/** «Lenke vidare til andre sider» / «Les meir» */
export default function LinkList({ block, context }: BlockProps<'linkList'>) {
  const list = (
    <nav aria-label={block.heading ?? undefined}>
      {block.heading && <Heading as={context.headingLevel} className="mb-4">{block.heading}</Heading>}
      <ul className="divide-y divide-slate-200 border-y border-slate-200">
        {block.links?.map((l) => (
          <li key={l._key} data-sanity={arrayItemAttr(context, 'links', l._key)}>
            <SanityLink link={l.link} className="flex items-center justify-between gap-4 py-4 font-semibold text-brand-700 hover:text-brand-900">
              <span>
                {l.label}
                {l.description && <span className="block text-sm font-normal text-slate-600">{l.description}</span>}
              </span>
              <span aria-hidden>→</span>
            </SanityLink>
          </li>
        ))}
      </ul>
    </nav>
  )
  return context.inColumn ? list : <Container size="narrow" className="my-8">{list}</Container>
}
