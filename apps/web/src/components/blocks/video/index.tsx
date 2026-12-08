import { stegaClean } from 'next-sanity'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import type { BlockProps } from '@/components/page-builder/types'

const youtubeId = (url?: string | null) => url?.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/)?.[1]

/** YouTube (privacy-enhanced domain) or Mux. Mux uses its hosted player – no extra client bundle. */
export default function Video({ block, context }: BlockProps<'videoBlock'>) {
  const provider = stegaClean(block.provider)
  const id = youtubeId(stegaClean(block.youtubeUrl))
  const title = block.heading ?? block.caption ?? 'Video'
  const src =
    provider === 'mux' && block.mux?.playbackId
      ? `https://player.mux.com/${block.mux.playbackId}`
      : id
        ? `https://www.youtube-nocookie.com/embed/${id}`
        : null
  if (!src) return null
  const player = (
    <figure>
      {block.heading && <Heading as={context.headingLevel} className="mb-4">{block.heading}</Heading>}
      <div className="aspect-video overflow-hidden rounded-xl bg-slate-900">
        <iframe src={src} title={title} className="size-full" loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      </div>
      {block.caption && <figcaption className="mt-2 text-sm text-slate-600">{block.caption}</figcaption>}
    </figure>
  )
  return context.inColumn ? player : <Container className="my-8">{player}</Container>
}
