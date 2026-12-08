import { Suspense } from 'react'
import type { DocumentOf } from '@/sanity/types'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { PortableText } from '@/components/ui/portable-text'
import { QueryTabs } from '@/components/ui/tabs.client'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PriceTable } from '@/components/blocks/ticket-prices/price-table'
import { AmenityTable } from '@/components/blocks/serving-info/amenity-table'
import type { BlockContext } from '@/components/page-builder/types'
import { getDictionary } from '@/i18n/dictionary'
import { RouteBody } from './route/route-body'

/** Old `(page)/<tab>` URLs redirect to `?fane=<tab>` – map them to tab ids. */
const TAB_ALIASES: Record<string, string> = { prices: 'prices', info: 'info', pdf: 'pdf', serveringstilbod: 'serving' }

type Props = {
  doc: DocumentOf<'route'>
  context: BlockContext
  /** Picks the strekning (`?from=…&to=…`). Only awaited inside <Suspense>, so the page shell stays static. */
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export function RouteTemplate({ doc, context, searchParams }: Props) {
  const t = getDictionary(context.locale)
  const tabs = [
    doc.tariffZone?.prices?.length && { id: 'prices', label: t.prices, content: <PriceTable zone={doc.tariffZone} locale={context.locale} /> },
    (doc.generalInfo?.length || doc.operator) && {
      id: 'info',
      label: t.generalInfo,
      content: (
        <div className="space-y-2">
          {doc.operator && <p className="font-semibold">{doc.operator}</p>}
          <PortableText value={doc.generalInfo} />
        </div>
      ),
    },
    doc.timetables?.length && {
      id: 'pdf',
      label: t.timetablesPdf,
      content: (
        <ul className="space-y-2">
          {doc.timetables.map((tt) => (
            <li key={tt._key}>
              <a href={(tt.url ?? tt.legacyUrl) ?? '#'} className="font-semibold text-brand-700 underline" target="_blank" rel="noopener noreferrer">
                {tt.title} (PDF)
              </a>
            </li>
          ))}
        </ul>
      ),
    },
    doc.vessels?.length && { id: 'serving', label: t.serving, content: <AmenityTable vessels={doc.vessels} locale={context.locale} /> },
  ].filter((x): x is { id: string; label: string; content: React.ReactElement } => !!x)

  return (
    <article>
      <header className="pb-6 pt-8">
        <Container className="space-y-3">
          {doc.county && <Breadcrumbs items={[doc.county]} />}
          <Heading as="h1">{doc.title}</Heading>
        </Container>
      </header>
      <Suspense
        fallback={
          <Container>
            <div className="h-80 animate-pulse rounded-xl bg-slate-100" aria-busy="true" />
          </Container>
        }
      >
        <RouteBody
          doc={doc}
          context={context}
          searchParams={searchParams}
          tabs={tabs.length > 0 && <QueryTabs tabs={tabs} param="fane" aliases={TAB_ALIASES} />}
        />
      </Suspense>
    </article>
  )
}
