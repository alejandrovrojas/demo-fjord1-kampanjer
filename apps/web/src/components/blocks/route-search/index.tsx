import { stegaClean } from 'next-sanity'
import { ROUTE_SEARCH_QUERY } from '@/sanity/queries'
import { cachedSanity } from '@/sanity/live'
import { getRouteNetworks } from '@/integrations/entur/network'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { getDictionary } from '@/i18n/dictionary'
import type { BlockProps } from '@/components/page-builder/types'
import { JourneySearch } from '@/components/journey-search/journey-search.client'
import { buildJourneyIndex } from '@/components/journey-search/journey-index'
import { journeyLabels } from '@/components/journey-search/types'

/** Rutesøk – "Frå → Til + dato" across every samband; opens the samband page for the chosen strekning. */
export default async function RouteSearch({ block, context }: BlockProps<'routeSearch'>) {
  const { data: routes } = await cachedSanity({
    query: ROUTE_SEARCH_QUERY,
    params: { locale: context.locale },
    ...context.fetchOptions,
  })
  const t = getDictionary(context.locale)

  const inputs = routes.map((r) => ({
    title: stegaClean(r.title) ?? '',
    path: stegaClean(r.path) ?? '',
    lineIds: (r.lineIds ?? []).map((id) => stegaClean(id)),
    ends: [r.from, r.to].flatMap((s) =>
      s?.enturStopPlaceId && s.name
        ? [{ id: stegaClean(s.enturStopPlaceId), name: stegaClean(s.name) }]
        : [],
    ),
  }))
  const networks = await getRouteNetworks(
    inputs.map((r) => ({ lineIds: r.lineIds, endStopIds: r.ends.map((e) => e.id) })),
  ).catch(() => inputs.map(() => null))
  const index = buildJourneyIndex(inputs.map((r, i) => ({ ...r, network: networks[i] ?? null })))

  return (
    <section className="bg-brand-900 py-10 text-white md:py-14">
      <Container>
        <Heading as={context.headingLevel} className="mb-5 text-white">
          {block.heading ?? t.findRoute}
        </Heading>
        <JourneySearch
          index={index}
          labels={{ ...journeyLabels(t), fromPlaceholder: block.placeholder ?? t.fromPlaceholder }}
          mode="navigate"
        />
      </Container>
    </section>
  )
}
