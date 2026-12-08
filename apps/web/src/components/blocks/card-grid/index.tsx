import { stegaClean } from 'next-sanity'
import { cn } from '@/lib/cn'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { PortableText } from '@/components/ui/portable-text'
import { SanityImage } from '@/components/ui/sanity-image'
import { SanityLink } from '@/components/ui/sanity-link'
import { Section } from '@/components/ui/section'
import { arrayItemAttr } from '@/components/page-builder/data-attribute'
import type { BlockProps } from '@/components/page-builder/types'

const cols: Record<number, string> = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' }

export default function CardGrid({ block, context }: BlockProps<'cardGrid'>) {
  const variant = stegaClean(block.variant) ?? 'standard'
  const grid = (
    <ul className={cn('grid gap-6', cols[block.columns ?? 3] ?? cols[3])}>
      {block.cards?.map((card) => (
        <li key={card._key} data-sanity={arrayItemAttr(context, 'cards', card._key)} className={cn('group relative flex flex-col overflow-hidden rounded-xl', variant === 'bordered' ? 'border border-slate-200 bg-white' : '', variant === 'text' ? 'bg-sky-50 p-6' : '')}>
          {variant !== 'text' && card.image && (
            <SanityImage image={card.image} aspectRatio={16 / 10} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="aspect-[16/10] w-full object-cover transition-transform group-hover:scale-[1.02]" />
          )}
          <div className={cn('flex flex-1 flex-col gap-2', variant !== 'text' && 'p-5')}>
            <h3 className="text-lg font-semibold text-brand-900">
              <SanityLink link={card.link} className="after:absolute after:inset-0 hover:underline">
                {card.title}
              </SanityLink>
            </h3>
            <PortableText value={card.text} prose={false} className="text-slate-700" />
          </div>
        </li>
      ))}
    </ul>
  )
  if (context.inColumn) return grid
  return (
    <Section>
      <Container>
        {block.heading && <Heading as={context.headingLevel} className="mb-2">{block.heading}</Heading>}
        <PortableText value={block.intro} className="mb-6" />
        {grid}
      </Container>
    </Section>
  )
}
