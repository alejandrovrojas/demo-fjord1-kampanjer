import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import {
  LINE_NETWORK_QUERY,
  LINES_AT_STOPS_QUERY,
  QUAY_STOP_PLACES_QUERY,
  buildLineNetwork,
  isQuayId,
  linesServingAll,
  quayStopPlaces,
  type EnturStop,
  type LineNetwork,
  type LineNetworkResponse,
  type LinesAtStopsResponse,
  type QuayStopPlacesResponse,
} from '@fjord1/entur'
import { enturQuery } from './client'

/** What decides a samband's network: lines chosen in Sanity, else its two end stops. */
export type RouteNetworkInput = { lineIds: string[]; endStopIds: string[] }

const unique = <T>(values: T[]) => [...new Set(values)]

/**
 * Stops and strekningar for many samband in two Entur requests: one to find the boat lines between
 * end stops where no lines are chosen (same fallback as the Studio's "Strekningar" tab), one for the
 * journey patterns. Timetable structure changes rarely, so this is cached for hours.
 */
export async function getRouteNetworks(
  routes: RouteNetworkInput[],
): Promise<(LineNetwork | null)[]> {
  'use cache'
  cacheLife('hours')
  cacheTag('entur', 'entur:network')

  const discover = routes.filter((r) => !r.lineIds.length && r.endStopIds.length === 2)
  const stopIds = unique(discover.flatMap((r) => r.endStopIds))
  const atStops: LinesAtStopsResponse = stopIds.length
    ? await enturQuery<LinesAtStopsResponse>(
        LINES_AT_STOPS_QUERY,
        { ids: stopIds },
        { timeoutMs: 15000 },
      )
    : { stopPlaces: [] }
  const stopsById = new Map(atStops.stopPlaces.flatMap((s) => (s ? [[s.id, s] as const] : [])))

  const linesPerRoute = routes.map((r) => {
    if (r.lineIds.length) return r.lineIds
    if (r.endStopIds.length !== 2) return []
    return linesServingAll({ stopPlaces: r.endStopIds.map((id) => stopsById.get(id) ?? null) }).map(
      (l) => l.id,
    )
  })

  const allLines = unique(linesPerRoute.flat())
  const patterns: LineNetworkResponse = allLines.length
    ? await enturQuery<LineNetworkResponse>(
        LINE_NETWORK_QUERY,
        { ids: allLines },
        { timeoutMs: 15000 },
      )
    : { lines: [] }
  const linesById = new Map(patterns.lines.flatMap((l) => (l ? [[l.id, l] as const] : [])))

  return linesPerRoute.map((ids) => {
    if (!ids.length) return null
    const network = buildLineNetwork({ lines: ids.map((id) => linesById.get(id) ?? null) })
    return network.legs.length ? network : null
  })
}

/** One samband's network. */
export async function getRouteNetwork(
  lineIds: string[],
  endStopIds: string[],
): Promise<LineNetwork | null> {
  const [network] = await getRouteNetworks([{ lineIds, endStopIds }])
  return network ?? null
}

/** Quay ids (used in old and Entur links) → their stop place. Quays practically never move. */
export async function getQuayStopPlaces(quayIds: string[]): Promise<Record<string, EnturStop>> {
  'use cache'
  cacheLife('days')
  cacheTag('entur', 'entur:quays')

  const ids = quayIds.filter(isQuayId)
  if (!ids.length) return {}
  return quayStopPlaces(await enturQuery<QuayStopPlacesResponse>(QUAY_STOP_PLACES_QUERY, { ids }))
}
