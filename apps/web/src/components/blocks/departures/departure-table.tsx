import { getDepartures, type Departure } from '@/integrations/entur/departures'
import { getDictionary } from '@/i18n/dictionary'
import type { Locale } from '@/i18n/config'
import { Alert } from '@/components/ui/alert'
import { cn } from '@/lib/cn'

const time = (iso: string) =>
  new Intl.DateTimeFormat('nb-NO', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Oslo',
  }).format(new Date(iso))

type Stop = { name?: string | null; enturStopPlaceId?: string | null } | null | undefined

type Props = {
  from: Stop
  to: Stop
  locale: Locale
  limit?: number
  /** Show a whole day (YYYY-MM-DD) instead of the next `limit` departures; `fromNow` skips those already gone (today). */
  date?: string
  fromNow?: boolean
}

/** Live departures from Entur – shared by the route template and the `departures` block. */
export async function DepartureTable({ from, to, locale, limit = 10, date, fromNow }: Props) {
  const t = getDictionary(locale)
  if (!from?.enturStopPlaceId || !to?.enturStopPlaceId)
    return <Alert severity="info" title={t.departuresUnavailable} />

  let departures: Departure[]
  try {
    departures = await getDepartures(from.enturStopPlaceId, to.enturStopPlaceId, {
      count: limit,
      lang: locale,
      date,
      fromNow,
    })
  } catch {
    return <Alert severity="warning" title={t.departuresUnavailable} />
  }
  if (!departures.length) return <p className="text-slate-600">{t.noDepartures}</p>

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <caption className="sr-only">{`${t.departures}: ${from.name} – ${to.name}`}</caption>
        <thead className="border-b-2 border-brand-700 text-sm text-slate-600">
          <tr>
            <th scope="col" className="py-2 pr-4">
              {t.departure}
            </th>
            <th scope="col" className="py-2 pr-4">
              {t.stops}
            </th>
            <th scope="col" className="py-2 pr-4">
              {t.crossingTime}
            </th>
            <th scope="col" className="py-2">
              {t.notes}
            </th>
          </tr>
        </thead>
        <tbody>
          {departures.map((d) => {
            const delayed = d.expectedStart !== d.aimedStart
            return (
              <tr
                key={d.id + d.aimedStart}
                className={cn('border-b border-slate-200', d.cancelled && 'text-slate-400')}
              >
                <td className="py-3 pr-4">
                  <span
                    className={cn(
                      'text-lg font-bold tabular-nums text-brand-900',
                      (d.cancelled || delayed) && 'line-through',
                    )}
                  >
                    <time dateTime={d.aimedStart}>{time(d.aimedStart)}</time>
                  </span>
                  {delayed && !d.cancelled && (
                    <time dateTime={d.expectedStart} className="ml-2 font-bold text-amber-700">
                      {time(d.expectedStart)}
                    </time>
                  )}
                  <span className="block text-sm text-slate-600">
                    {from.name} → {to.name} {time(d.expectedEnd)}
                  </span>
                </td>
                <td className="py-3 pr-4">{d.stops === 0 ? t.direct : d.stops}</td>
                <td className="py-3 pr-4 tabular-nums">ca. {d.durationMinutes} min</td>
                <td className="py-3 text-sm">
                  {d.cancelled && <strong className="text-red-700">{t.cancelled}. </strong>}
                  {d.notes.join(' ')}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-slate-500">Sanntid frå Entur</p>
    </div>
  )
}
