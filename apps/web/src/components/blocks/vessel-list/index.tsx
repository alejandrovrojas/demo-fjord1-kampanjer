import { VESSELS_QUERY } from '@/sanity/queries'
import { cachedSanity } from '@/sanity/live'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { SanityImage } from '@/components/ui/sanity-image'
import { getDictionary } from '@/i18n/dictionary'
import type { BlockProps } from '@/components/page-builder/types'

export default async function VesselList({ block, context }: BlockProps<'vesselList'>) {
  const { data: vessels } = await cachedSanity({ query: VESSELS_QUERY, ...context.fetchOptions })
  const t = getDictionary(context.locale)
  return (
    <Container className="my-8">
      <Heading as={context.headingLevel} className="mb-6">{block.heading ?? t.vessels}</Heading>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="border-b-2 border-brand-700 text-sm text-slate-600">
            <tr>
              <th scope="col" className="py-2">{t.vessel}</th>
              <th scope="col" className="py-2 text-right">{t.built}</th>
              <th scope="col" className="py-2 text-right">{t.cars}</th>
              <th scope="col" className="py-2 text-right">{t.passengers}</th>
            </tr>
          </thead>
          <tbody>
            {vessels.map((v) => (
              <tr key={v._id} className="border-b border-slate-200">
                <th scope="row" className="flex items-center gap-3 py-2 font-semibold">
                  <SanityImage image={v.image} aspectRatio={1} sizes="40px" className="size-10 rounded-full object-cover" />
                  {v.name}
                </th>
                <td className="py-2 text-right tabular-nums">{v.specs?.built ?? '–'}</td>
                <td className="py-2 text-right tabular-nums">{v.specs?.cars ?? '–'}</td>
                <td className="py-2 text-right tabular-nums">{v.specs?.passengers ?? '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Container>
  )
}
