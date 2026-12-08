import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { SanityImage } from '@/components/ui/sanity-image'
import { arrayItemAttr } from '@/components/page-builder/data-attribute'
import type { BlockProps } from '@/components/page-builder/types'

export default function PersonList({ block, context }: BlockProps<'personList'>) {
  return (
    <Container className="my-8">
      {block.heading && <Heading as={context.headingLevel} className="mb-6">{block.heading}</Heading>}
      <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {block.people?.filter((p) => p._id).map((p) => (
          <li key={p._key} data-sanity={arrayItemAttr(context, 'people', p._key)}>
            <SanityImage image={p.image} aspectRatio={520 / 676} sizes="(min-width: 1024px) 33vw, 50vw" className="aspect-[520/676] w-full rounded-xl object-cover" />
            <p className="mt-3 text-lg font-semibold text-brand-900">{p.name}</p>
            {p.role && <p className="text-slate-700">{p.role}</p>}
            {p.email && <a href={`mailto:${p.email}`} className="block text-brand-700 underline">{p.email}</a>}
            {p.phone && <a href={`tel:${p.phone.replace(/\s/g, '')}`} className="block text-brand-700">{p.phone}</a>}
          </li>
        ))}
      </ul>
    </Container>
  )
}
