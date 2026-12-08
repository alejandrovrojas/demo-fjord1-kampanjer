import type { RouteVessels } from '@/sanity/types'
import { getDictionary } from '@/i18n/dictionary'
import type { Locale } from '@/i18n/config'
import { stegaClean } from 'next-sanity'
import { SanityImage } from '@/components/ui/sanity-image'

const AMENITIES = ['vendingMachine', 'selfServiceKiosk', 'kiosk'] as const

export function AmenityTable({ vessels, locale }: { vessels: RouteVessels; locale: Locale }) {
  const t = getDictionary(locale)
  if (!vessels?.length) return null
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead className="border-b-2 border-brand-700 text-sm text-slate-600">
          <tr>
            <th scope="col" className="py-2">{t.vessel}</th>
            {AMENITIES.map((a) => <th key={a} scope="col" className="py-2 text-center">{t.amenities[a]}</th>)}
          </tr>
        </thead>
        <tbody>
          {vessels.map((v) => (
            <tr key={v._id} className="border-b border-slate-200">
              <th scope="row" className="flex items-center gap-3 py-3 font-semibold">
                <SanityImage image={v.image} aspectRatio={1} sizes="40px" className="size-10 rounded-full object-cover" />
                {v.name}
              </th>
              {AMENITIES.map((a) => {
                const has = stegaClean(v.amenities)?.includes(a)
                return (
                  <td key={a} className="py-3 text-center">
                    <span aria-hidden className={has ? 'font-bold text-emerald-700' : 'text-slate-400'}>{has ? '✓' : '–'}</span>
                    <span className="sr-only">{`${v.name} ${has ? t.has : t.hasNot} ${t.amenities[a].toLowerCase()}`}</span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
