import { ROUTE_ENTUR_QUERY } from '@/sanity/queries'
import { cachedSanity } from '@/sanity/live'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { getDictionary } from '@/i18n/dictionary'
import type { BlockProps } from '@/components/page-builder/types'
import { DepartureTable } from './departure-table'

export default async function DeparturesBlock({ block, context }: BlockProps<'departures'>) {
  const t = getDictionary(context.locale)
  // On a samband page with a chosen strekning, follow it unless the block points at another samband
  if (!block.routeId && context.leg) {
    const { from, to, date, fromNow } = context.leg
    return (
      <Container className="my-8">
        <Heading as={context.headingLevel} className="mb-4">
          {block.heading ?? `${t.departures} ${from.name} – ${to.name}`}
        </Heading>
        <DepartureTable
          from={from}
          to={to}
          locale={context.locale}
          limit={block.limit ?? 10}
          date={date}
          fromNow={fromNow}
        />
      </Container>
    )
  }
  const routeId = block.routeId ?? context.routeId
  if (!routeId) return null
  const { data: route } = await cachedSanity({
    query: ROUTE_ENTUR_QUERY,
    params: { id: routeId },
    ...context.fetchOptions,
  })
  if (!route) return null
  return (
    <Container className="my-8">
      <Heading as={context.headingLevel} className="mb-4">
        {block.heading ?? `${t.departures} – ${route.title}`}
      </Heading>
      <DepartureTable
        from={route.from}
        to={route.to}
        locale={context.locale}
        limit={block.limit ?? 10}
      />
    </Container>
  )
}
