import { TARIFF_ZONE_QUERY } from '@/sanity/queries'
import { cachedSanity } from '@/sanity/live'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { getDictionary } from '@/i18n/dictionary'
import type { BlockProps } from '@/components/page-builder/types'
import { PriceTable } from './price-table'

export default async function TicketPrices({ block, context }: BlockProps<'ticketPrices'>) {
  if (!block.tariffZoneId) return null
  const { data: zone } = await cachedSanity({ query: TARIFF_ZONE_QUERY, params: { id: block.tariffZoneId }, ...context.fetchOptions })
  return (
    <Container className="my-8">
      <Heading as={context.headingLevel} className="mb-4">{block.heading ?? getDictionary(context.locale).prices}</Heading>
      <PriceTable zone={zone} locale={context.locale} />
    </Container>
  )
}
