import Link from 'next/link'
import { ROUTE_OVERVIEW_QUERY } from '@/sanity/queries'
import { cachedSanity } from '@/sanity/live'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import type { BlockProps } from '@/components/page-builder/types'

/** Ruteoversikt – routes grouped by county. On a county page it shows only that county. */
export default async function RouteOverview({ block, context }: BlockProps<'routeOverview'>) {
  const countyId = block.countyId ?? context.countyId ?? null
  const { data: counties } = await cachedSanity({ query: ROUTE_OVERVIEW_QUERY, params: { locale: context.locale, countyId }, ...context.fetchOptions })
  const groups = counties.filter((c) => c.routes.length)
  return (
    <Container className="my-8">
      {block.heading && <Heading as={context.headingLevel} className="mb-6">{block.heading}</Heading>}
      <div className="grid gap-10 md:grid-cols-2">
        {groups.map((county) => (
          <section key={county._id} aria-labelledby={`county-${county._id}`}>
            {!countyId && (
              <h3 id={`county-${county._id}`} className="mb-3 text-xl font-semibold text-brand-900">
                {county.path ? <Link href={county.path} className="hover:underline">{county.title}</Link> : county.title}
              </h3>
            )}
            <ul className="divide-y divide-slate-200 border-y border-slate-200">
              {county.routes.map((r) => (
                <li key={r._id}>
                  <Link href={r.path ?? '#'} className="flex justify-between py-3 font-semibold text-brand-700 hover:text-brand-900">
                    {r.title} <span aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Container>
  )
}
