import { stegaClean } from 'next-sanity'
import { cn } from '@/lib/cn'
import { Container } from '@/components/ui/container'
import { PortableText } from '@/components/ui/portable-text'
import { SanityImage } from '@/components/ui/sanity-image'
import { SanityLink } from '@/components/ui/sanity-link'
import type { BlockProps } from '@/components/page-builder/types'

/** Text panel colours for split banners. */
const panelThemes: Record<string, string> = {
  light_blue: 'bg-sky-50 text-slate-700 [--title:var(--color-brand-900)]',
  yellow: 'bg-amber-100 text-slate-800 [--title:var(--color-brand-900)]',
  dark_blue: 'bg-brand-900 text-white/90 [--title:white]',
}

/** Tint over the photo when the text sits on top of it – always dark enough for white text. */
const overlayThemes: Record<string, string> = {
  light_blue: 'from-brand-900/80 via-brand-900/45',
  yellow: 'from-slate-950/80 via-slate-950/45',
  dark_blue: 'from-brand-900/90 via-brand-900/60',
}

/**
 * Banner block. Renders a saved banner (`banner` document, reused across pages) when one is picked,
 * otherwise the block's own content. Layouts: photo left/right of the text, or text on top of the photo.
 */
export default function Banner({ block, context }: BlockProps<'bannerBlock'>) {
  const content = block.saved ?? block
  const layout = stegaClean(content.imagePosition) ?? 'left'
  const theme = stegaClean(content.theme) ?? 'light_blue'
  const centered = stegaClean(content.textAlign) === 'center'
  const overlay = layout === 'background' && !!content.image
  const Title = context.headingLevel

  const text = (
    <>
      {content.tagline && (
        <p className="text-sm font-semibold tracking-wide uppercase opacity-80">{content.tagline}</p>
      )}
      <Title className={cn('text-2xl font-bold sm:text-3xl', !overlay && 'text-(--title)')}>
        <SanityLink link={content.link} className="after:absolute after:inset-0 group-hover:underline">
          {content.title}
        </SanityLink>
      </Title>
      <PortableText value={content.text} prose={false} className="text-lg" />
    </>
  )

  const banner = overlay ? (
    <article className="group relative isolate flex min-h-80 overflow-hidden rounded-2xl text-white sm:min-h-96">
      <SanityImage
        image={content.image}
        fill
        sizes="(min-width: 1280px) 1200px, 100vw"
        className="-z-20 object-cover"
      />
      <div
        className={cn(
          'absolute inset-0 -z-10 to-transparent',
          centered ? 'bg-radial' : 'bg-linear-to-r',
          overlayThemes[theme] ?? overlayThemes.light_blue,
        )}
      />
      <div
        className={cn(
          'flex w-full flex-col justify-end gap-3 p-6 sm:justify-center sm:p-10',
          centered ? 'items-center text-center' : 'max-w-xl',
        )}
      >
        {text}
      </div>
    </article>
  ) : (
    <article
      className={cn(
        'group relative grid overflow-hidden rounded-2xl md:grid-cols-12',
        panelThemes[theme] ?? panelThemes.light_blue,
      )}
    >
      {content.image && (
        <div className={cn('md:col-span-7', layout === 'right' && 'md:order-2')}>
          <SanityImage
            image={content.image}
            aspectRatio={3 / 2}
            sizes="(min-width: 768px) 58vw, 100vw"
            className="h-full w-full object-cover"
          />
        </div>
      )}
      <div
        className={cn(
          'flex flex-col justify-center gap-3 p-6 md:p-10',
          content.image ? 'md:col-span-5' : 'md:col-span-12',
        )}
      >
        {text}
      </div>
    </article>
  )
  return context.inColumn ? banner : <Container className="my-6">{banner}</Container>
}
