import { stegaClean } from 'next-sanity'
import { Container } from '@/components/ui/container'
import { SanityImage } from '@/components/ui/sanity-image'
import type { BlockProps } from '@/components/page-builder/types'

export default function ImageBlock({ block, context }: BlockProps<'imageBlock'>) {
  const size = stegaClean(block.size) ?? 'content'
  if (size === 'icon') {
    return <SanityImage image={block.image} sizes="96px" className="size-24 object-contain" />
  }
  const figure = (
    <figure>
      <SanityImage image={block.image} sizes={size === 'full' ? '100vw' : '(min-width: 1024px) 1024px, 100vw'} className="w-full rounded-lg" />
      {block.image?.caption && <figcaption className="mt-2 text-sm text-slate-600">{block.image.caption}</figcaption>}
    </figure>
  )
  if (context.inColumn) return figure
  return size === 'full' ? <div className="my-8">{figure}</div> : <Container className="my-8">{figure}</Container>
}
