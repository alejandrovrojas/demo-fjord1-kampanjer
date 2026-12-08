import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { enturQuery } from './client'
import { osloDate, osloMidnight } from '@/lib/oslo-date'

export type Departure = {
  id: string
  aimedStart: string
  expectedStart: string
  expectedEnd: string
  durationMinutes: number
  stops: number
  lineCode?: string
  operator?: string
  cancelled: boolean
  notes: string[]
}

const TRIP_QUERY = /* GraphQL */ `
  query Departures($from: String!, $to: String!, $n: Int!, $dateTime: DateTime, $window: Int) {
    trip(
      from: { place: $from }
      to: { place: $to }
      numTripPatterns: $n
      dateTime: $dateTime
      searchWindow: $window
      modes: { accessMode: foot, egressMode: foot, transportModes: [{ transportMode: water }] }
    ) {
      tripPatterns {
        expectedStartTime
        expectedEndTime
        aimedStartTime
        duration
        legs {
          mode
          serviceJourney {
            id
          }
          line {
            publicCode
            operator {
              name
            }
          }
          intermediateQuays {
            id
          }
          fromEstimatedCall {
            cancellation
          }
          situations {
            summary {
              value
              language
            }
          }
        }
      }
    }
  }
`

type TripResponse = {
  trip: {
    tripPatterns: {
      expectedStartTime: string
      expectedEndTime: string
      aimedStartTime: string
      duration: number
      legs: {
        mode: string
        serviceJourney?: { id: string }
        line?: { publicCode?: string; operator?: { name?: string } }
        intermediateQuays: { id: string }[]
        fromEstimatedCall?: { cancellation?: boolean }
        situations: { summary: { value: string; language?: string }[] }[]
      }[]
    }[]
  }
}

type DepartureOptions = {
  count?: number
  lang?: 'nn' | 'en'
  /**
   * A day (YYYY-MM-DD, Norwegian time): every departure that day. With `fromNow` (today) only the
   * ones still to come. Without a day: the next `count` departures from now.
   */
  date?: string
  fromNow?: boolean
}

/**
 * Departures between two NSR stop places (water legs only, so no bus/walk alternatives).
 * Cached for one minute – Entur real-time data changes, but not per request.
 */
export async function getDepartures(
  from: string,
  to: string,
  { count = 10, lang = 'nn', date, fromNow }: DepartureOptions = {},
): Promise<Departure[]> {
  'use cache'
  cacheLife({ stale: 30, revalidate: 60, expire: 300 })
  cacheTag('entur', `entur:${from}:${to}`)

  const variables = date
    ? { from, to, n: 100, window: 24 * 60, dateTime: fromNow ? undefined : osloMidnight(date) }
    : { from, to, n: count, window: 12 * 60 }
  const data = await enturQuery<TripResponse>(TRIP_QUERY, variables)
  return data.trip.tripPatterns
    .filter((p) => p.legs.length === 1 && p.legs[0]!.mode === 'water')
    .filter((p) => !date || osloDate(p.aimedStartTime) === date)
    .map((p) => {
      const leg = p.legs[0]!
      const summaries = leg.situations.flatMap((s) => s.summary)
      const preferred = summaries.filter((s) =>
        lang === 'en' ? s.language === 'en' : s.language !== 'en',
      )
      return {
        id: leg.serviceJourney?.id ?? p.aimedStartTime,
        aimedStart: p.aimedStartTime,
        expectedStart: p.expectedStartTime,
        expectedEnd: p.expectedEndTime,
        durationMinutes: Math.round(p.duration / 60),
        stops: leg.intermediateQuays.length,
        lineCode: leg.line?.publicCode,
        operator: leg.line?.operator?.name,
        cancelled: !!leg.fromEstimatedCall?.cancellation,
        notes: [...new Set((preferred.length ? preferred : summaries).map((s) => s.value))],
      }
    })
}
