import type { TariffZone } from '@/sanity/types'
import { getDictionary } from '@/i18n/dictionary'
import type { Locale } from '@/i18n/config'

const nok = new Intl.NumberFormat('nb-NO', { style: 'currency', currency: 'NOK', maximumFractionDigits: 0 })

export function PriceTable({ zone, locale }: { zone: TariffZone; locale: Locale }) {
  const t = getDictionary(locale)
  if (!zone?.prices?.length) return null
  return (
    <div>
      <table className="w-full max-w-lg text-left">
        <caption className="mb-3 text-left">
          <span className="rounded-full bg-sky-100 px-3 py-1 text-sm font-semibold text-brand-900">{t.tariffZone} {zone.zone}</span>
        </caption>
        <thead className="border-b-2 border-brand-700 text-sm text-slate-600">
          <tr><th scope="col" className="py-2">{t.length}</th><th scope="col" className="py-2 text-right">{t.price}</th></tr>
        </thead>
        <tbody>
          {zone.prices.map((p) => (
            <tr key={p._key} className="border-b border-slate-200">
              <td className="py-2">{p.category}</td>
              <td className="py-2 text-right font-semibold tabular-nums">{p.amount != null ? nok.format(p.amount) : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
