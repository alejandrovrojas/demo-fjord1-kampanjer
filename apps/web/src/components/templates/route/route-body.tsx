import { Suspense, type ReactNode } from 'react'
import { stegaClean } from 'next-sanity'
import { legKey } from '@fjord1/entur'
import { DepartureTable } from '@/components/blocks/departures/departure-table'
import { PageBuilder } from '@/components/page-builder/page-builder'
import { dataAttr } from '@/components/page-builder/data-attribute'
import type { BlockContext } from '@/components/page-builder/types'
import { Alert } from '@/components/ui/alert'
import { Container } from '@/components/ui/container'
import { PortableText } from '@/components/ui/portable-text'
import { getDictionary } from '@/i18n/dictionary'
import type { DocumentOf } from '@/sanity/types'
import { JourneySearch } from '@/components/journey-search/journey-search.client'
import { journeyLabels, type JourneyIndex } from '@/components/journey-search/types'
import { MAX_DAYS_AHEAD, addDays, isIsoDate, osloDate } from '@/lib/oslo-date'
import { resolveLegSelection } from './leg-selection'

type Props = {
  doc: DocumentOf<'route'>
  context: BlockContext
  searchParams: Promise<Record<string, string | string[] | undefined>>
  /** Samband tabs (prices, info, PDF, serving) – rendered unless the strekningsside has its own layout. */
  tabs: ReactNode
}

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() || undefined

/** `?date=` when it is a day from today up to MAX_DAYS_AHEAD; otherwise today. */
function chosenDate(value: string | undefined, today: string) {
  return isIsoDate(value) && value >= today && value <= addDays(today, MAX_DAYS_AHEAD)
    ? value
    : today
}

const formatDay = (date: string, locale: string) =>
  new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'nn-NO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T12:00:00Z`))

/**
 * The part of a samband page that depends on the chosen strekning (`?from=…&to=…&date=…`): search,
 * departures for that day and – when the strekning has a strekningsside – its content and layout.
 */
export async function RouteBody({ doc, context, searchParams, tabs }: Props) {
  const query = await searchParams
  const t = getDictionary(context.locale)
  const selection = await resolveLegSelection(doc, { from: first(query.from), to: first(query.to) })
  const today = osloDate()
  const date = chosenDate(first(query.date), today)

  if (!selection) {
    return (
      <>
        <Container className="space-y-12">
          <section aria-labelledby="departures-heading">
            <h2 id="departures-heading" className="mb-4 text-2xl font-bold text-brand-900">
              {t.departures}
            </h2>
            <Alert severity="info" title={t.departuresUnavailable} />
          </section>
          {tabs}
        </Container>
        <PageBuilder blocks={doc.pageBuilder} context={context} />
      </>
    )
  }

  const { from, to, page, picker } = selection
  const layout = stegaClean(page?.layout) ?? 'extend'
  const fromNow = date === today
  const legContext: BlockContext = { ...context, leg: { from, to, date, fromNow } }
  const pageContext: BlockContext | null = page
    ? { ...legContext, documentId: page._id, documentType: 'routeLeg' }
    : null
  // Search limited to this samband's stops; without an Entur network, just its two end stops
  const path = stegaClean(doc.path) ?? ''
  const index: JourneyIndex = picker
    ? { stops: picker.stops, routes: [{ path, legs: picker.legs }] }
    : {
        stops: [from, to].map((s) => ({ id: s.enturStopPlaceId, name: s.name })),
        routes: [
          {
            path,
            legs: [
              legKey(from.enturStopPlaceId, to.enturStopPlaceId),
              legKey(to.enturStopPlaceId, from.enturStopPlaceId),
            ],
          },
        ],
      }

  return (
    <>
      <Container className="space-y-12">
        <section aria-labelledby="departures-heading" className="space-y-4">
          <JourneySearch
            key={`search:${from.enturStopPlaceId}>${to.enturStopPlaceId}@${date}`}
            index={index}
            labels={journeyLabels(t)}
            initial={{ from: from.enturStopPlaceId, to: to.enturStopPlaceId, date }}
            today={today}
            mode="update"
          />
          <h2
            id="departures-heading"
            className="text-2xl font-bold text-brand-900"
            data-sanity={pageContext ? dataAttr(pageContext, 'title') : undefined}
          >
            {page?.title ?? `${t.departures} ${from.name} – ${to.name}`}
          </h2>
          <p className="-mt-2 font-semibold text-slate-600 first-letter:uppercase">
            {fromNow ? t.today : formatDay(date, context.locale)}
          </p>
          {page?.intro?.length ? (
            <div
              className="rounded-lg border-l-4 border-brand-700 bg-sky-50 p-4"
              data-sanity={dataAttr(pageContext!, 'intro')}
            >
              <PortableText value={page.intro} />
            </div>
          ) : null}
          <Suspense
            key={`departures:${from.enturStopPlaceId}>${to.enturStopPlaceId}@${date}`}
            fallback={
              <div className="h-64 animate-pulse rounded-xl bg-slate-100" aria-busy="true" />
            }
          >
            <DepartureTable
              from={from}
              to={to}
              locale={context.locale}
              date={date}
              fromNow={fromNow}
            />
          </Suspense>
        </section>
        {layout !== 'custom' && tabs}
      </Container>
      {page && pageContext && <PageBuilder blocks={page.pageBuilder} context={pageContext} />}
      {layout === 'extend' && <PageBuilder blocks={doc.pageBuilder} context={legContext} />}
    </>
  )
}
