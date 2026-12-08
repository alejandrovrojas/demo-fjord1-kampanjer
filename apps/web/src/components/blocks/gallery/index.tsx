import { stegaClean } from 'next-sanity'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { SanityImage } from '@/components/ui/sanity-image'
import { arrayItemAttr } from '@/components/page-builder/data-attribute'
import type { BlockProps } from '@/components/page-builder/types'

/** Grid or CSS scroll-snap slider (no JS carousel needed). */
export default function Gallery({ block, context }: BlockProps<'galleryBlock'>) {
  const slider = stegaClean(block.display) === 'slider'
  return (
    <Container className="my-8">
      {block.heading && <Heading as={context.headingLevel} className="mb-4">{block.heading}</Heading>}
      <ul
        className={slider ? 'flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4' : 'grid grid-cols-2 gap-4 md:grid-cols-3'}
        tabIndex={slider ? 0 : undefined}
        aria-label={slider ? (block.heading ?? 'Galleri') : undefined}
      >
        {block.images?.map((img) => (
          <li key={img._key} data-sanity={arrayItemAttr(context, 'images', img._key)} className={slider ? 'w-4/5 shrink-0 snap-center sm:w-1/2' : ''}>
            <SanityImage image={img} aspectRatio={4 / 3} sizes="(min-width: 768px) 33vw, 80vw" className="aspect-[4/3] w-full rounded-lg object-cover" />
          </li>
        ))}
      </ul>
    </Container>
  )
}
