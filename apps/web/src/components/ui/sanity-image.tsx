import Image from 'next/image'
import { stegaClean } from 'next-sanity'
import { urlFor } from '@/sanity/image'
import type { SanityFigure } from '@/sanity/types'

type Props = {
  image: SanityFigure | null | undefined
  /** Width/height ratio. Omit to keep the original ratio. */
  aspectRatio?: number
  sizes?: string
  className?: string
  priority?: boolean
  fill?: boolean
}

const BASE_WIDTH = 1600

/**
 * Renders a Sanity asset (with hotspot/crop) or – until the media migration is done –
 * the legacy Cloudinary URL. Both go through the shared image loader.
 */
export function SanityImage({ image, aspectRatio, sizes = '100vw', className, priority, fill }: Props) {
  if (!image) return null
  const alt = stegaClean(image.alt) ?? ''
  const dims = image.asset?.metadata?.dimensions
  const ratio = aspectRatio ?? dims?.aspectRatio ?? 16 / 9
  const width = BASE_WIDTH
  const height = Math.round(width / ratio)

  const src = image.asset
    ? urlFor(image).width(width).height(height).fit('crop').url()
    : image.legacyUrl
      ? stegaClean(image.legacyUrl)
      : null
  if (!src) return null

  const lqip = image.asset?.metadata?.lqip
  const common = {
    src,
    sizes,
    className,
    priority,
    placeholder: lqip ? ('blur' as const) : ('empty' as const),
    blurDataURL: lqip ?? undefined,
  }
  if (!fill) return <Image alt={alt} {...common} width={width} height={height} />
  // `fill` + object-cover crops in the browser, so aim it at the editor's hotspot (focus point)
  const hotspot = image.asset ? image.hotspot : null
  const objectPosition = hotspot?.x != null && hotspot.y != null ? `${hotspot.x * 100}% ${hotspot.y * 100}%` : undefined
  return <Image alt={alt} {...common} fill style={objectPosition ? { objectPosition } : undefined} />
}
