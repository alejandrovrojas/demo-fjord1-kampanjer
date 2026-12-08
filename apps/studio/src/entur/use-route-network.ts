import { useEffect, useState } from 'react'
import {
  ENTUR_ENDPOINT,
  LINE_NETWORK_QUERY,
  LINES_AT_STOPS_QUERY,
  buildLineNetwork,
  linesServingAll,
  type EnturLine,
  type LineNetwork,
  type LineNetworkResponse,
  type LinesAtStopsResponse,
} from '@fjord1/entur'

async function enturQuery<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(ENTUR_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'ET-Client-Name': 'fjord1-studio' },
    body: JSON.stringify({ query, variables }),
  })
  if (!res.ok) throw new Error(`Entur svarte ${res.status}`)
  const json = (await res.json()) as { data?: T; errors?: { message: string }[] }
  if (json.errors?.length || !json.data)
    throw new Error(json.errors?.map((e) => e.message).join('; ') ?? 'Tomt svar fra Entur')
  return json.data
}

/** The fields of a samband that decide its Entur network. */
export type RouteEnturFields = {
  enturLines?: { lineId?: string }[] | null
  from?: { enturStopPlaceId?: string | null } | null
  to?: { enturStopPlaceId?: string | null } | null
  intermediateStops?: { enturStopPlaceId?: string | null }[] | null
}

const cache = new Map<string, Promise<unknown>>()
function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  if (!cache.has(key))
    cache.set(
      key,
      load().catch((err) => {
        cache.delete(key)
        throw err
      }),
    )
  return cache.get(key) as Promise<T>
}

export const findLinesBetween = (stopIds: string[]) =>
  cached(`lines:${stopIds.join(',')}`, async () =>
    linesServingAll(await enturQuery<LinesAtStopsResponse>(LINES_AT_STOPS_QUERY, { ids: stopIds })),
  )

const getNetwork = (lineIds: string[]) =>
  cached(`network:${lineIds.join(',')}`, async () =>
    buildLineNetwork(await enturQuery<LineNetworkResponse>(LINE_NETWORK_QUERY, { ids: lineIds })),
  )

/** The samband's end stops – used to find its lines when none are chosen. */
export const endStopIds = (route: RouteEnturFields) =>
  [route.from?.enturStopPlaceId, route.to?.enturStopPlaceId].filter((id): id is string => !!id)

export type RouteNetworkState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      network: LineNetwork
      /** True when lines were found from the end stops, not chosen by an editor. */ autoDetected: boolean
    }

/**
 * Stops and strekningar for a samband. Uses the chosen Entur lines, or – like the website –
 * falls back to the boat lines that call at both end stops.
 */
export function useRouteNetwork(route: RouteEnturFields | null | undefined): RouteNetworkState {
  const chosen = (route?.enturLines ?? []).map((l) => l.lineId).filter((id): id is string => !!id)
  const ends = route ? endStopIds(route) : []
  const key = `${chosen.join(',')}|${ends.join(',')}`
  const [state, setState] = useState<RouteNetworkState>({ status: 'loading' })

  useEffect(() => {
    if (!route) return
    let cancelled = false
    setState({ status: 'loading' })
    ;(async () => {
      const lines: EnturLine[] = chosen.length
        ? chosen.map((id) => ({ id, name: id }))
        : ends.length === 2
          ? await findLinesBetween(ends)
          : []
      if (!lines.length)
        throw new Error('Fann ingen Entur-linje. Legg til linja under «Rutedata → Entur-linjer».')
      return { network: await getNetwork(lines.map((l) => l.id)), autoDetected: !chosen.length }
    })().then(
      (result) => !cancelled && setState({ status: 'ready', ...result }),
      (err: Error) => !cancelled && setState({ status: 'error', message: err.message }),
    )
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures chosen + ends
  }, [key, !!route])

  return route ? state : { status: 'error', message: 'Velg samband først.' }
}
