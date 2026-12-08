import { ROUTE_VESSELS_QUERY } from '@/sanity/queries'
import { cachedSanity } from '@/sanity/live'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { getDictionary } from '@/i18n/dictionary'
import type { BlockProps } from '@/components/page-builder/types'
import { AmenityTable } from './amenity-table'

export default async function ServingInfo({ block, context }: BlockProps<'servingInfo'>) {
  const routeId = block.routeId ?? context.routeId
  if (!routeId) return null
  const { data: vessels } = await cachedSanity({ query: ROUTE_VESSELS_QUERY, params: { id: routeId }, ...context.fetchOptions })
  return (
    <Container className="my-8">
      <Heading as={context.headingLevel} className="mb-4">{block.heading ?? getDictionary(context.locale).serving}</Heading>
      <AmenityTable vessels={vessels} locale={context.locale} />
    </Container>
  )
}
