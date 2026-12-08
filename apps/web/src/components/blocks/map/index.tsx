import { stegaClean } from 'next-sanity'
import { ROUTE_ENTUR_QUERY } from '@/sanity/queries'
import { cachedSanity } from '@/sanity/live'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import type { BlockProps } from '@/components/page-builder/types'

/**
 * Kart. POC uses the key-less OpenStreetMap embed; the estimate covers an interactive
 * map (Google Maps / MapLibre) with all route lines from Entur.
 */
export default async function MapBlock({ block, context }: BlockProps<'mapBlock'>) {
  const mode = stegaClean(block.mode)
  let bbox = '3.5,58.5,16.5,68.5' // Western Norway → Nordland
  let marker: string | undefined
  if (mode === 'custom' && block.location?.lat && block.location.lng) {
    const { lat, lng } = block.location
    bbox = `${lng - 0.15},${lat - 0.08},${lng + 0.15},${lat + 0.08}`
    marker = `${lat},${lng}`
  } else if (mode === 'route' && context.routeId) {
    const { data } = await cachedSanity({ query: ROUTE_ENTUR_QUERY, params: { id: context.routeId }, ...context.fetchOptions })
    void data // coordinates live on the route stops (from.location); fetched in the full implementation
  }
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik${marker ? `&marker=${marker}` : ''}`
  return (
    <Container className="my-8">
      {block.heading && <Heading as={context.headingLevel} className="mb-4">{block.heading}</Heading>}
      <iframe title={block.heading ?? 'Kart'} src={src} className="aspect-[16/9] w-full rounded-xl border-0" loading="lazy" />
    </Container>
  )
}
