import { PortableText as PT, type PortableTextComponents } from '@portabletext/react'
import type { PortableTextBlock } from '@portabletext/types'
import { cn } from '@/lib/cn'
import { SanityImage } from './sanity-image'
import { SanityLink } from './sanity-link'
import { DataTable } from './table'
import type { SanityFigure, SanityLinkValue } from '@/sanity/types'

const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p>{children}</p>,
    h2: ({ children }) => <h2>{children}</h2>,
    h3: ({ children }) => <h3>{children}</h3>,
    h4: ({ children }) => <h4>{children}</h4>,
    lead: ({ children }) => <p className="text-xl text-slate-700">{children}</p>,
    blockquote: ({ children }) => <blockquote>{children}</blockquote>,
  },
  marks: {
    link: ({ value, children }) => (
      <SanityLink link={value as SanityLinkValue} className="text-brand-700 underline underline-offset-2 hover:text-brand-900">
        {children}
      </SanityLink>
    ),
  },
  types: {
    figure: ({ value }) => (
      <figure>
        <SanityImage image={value as SanityFigure} sizes="(min-width: 768px) 768px, 100vw" className="rounded-lg" />
        {(value as SanityFigure).caption && <figcaption>{(value as SanityFigure).caption}</figcaption>}
      </figure>
    ),
    table: ({ value }) => <DataTable headerRows={value.headerRows} rows={value.rows} />,
    factBox: ({ value }) => (
      <aside className="not-prose my-6 rounded-lg border-l-4 border-brand-700 bg-sky-50 p-5">
        {value.heading && <p className="mb-2 font-semibold text-brand-900">{value.heading}</p>}
        {value.content && <PortableText value={value.content} />}
      </aside>
    ),
  },
}

type Props = { value: PortableTextBlock[] | unknown[] | null | undefined; className?: string; prose?: boolean }

/** Rich text renderer. `prose` applies typographic defaults for long-form text. */
export function PortableText({ value, className, prose = true }: Props) {
  if (!value?.length) return null
  return (
    <div className={cn(prose && 'prose prose-slate max-w-none prose-headings:text-brand-900 prose-a:text-brand-700', className)}>
      <PT value={value as PortableTextBlock[]} components={components} />
    </div>
  )
}
