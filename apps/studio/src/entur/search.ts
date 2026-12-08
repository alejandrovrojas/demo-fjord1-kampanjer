import { useEffect, useState } from 'react'
import { ENTUR_ENDPOINT, type EnturLine } from '@fjord1/entur'

const CLIENT_HEADERS = { 'ET-Client-Name': 'fjord1-studio' }
const GEOCODER = 'https://api.entur.io/geocoder/v1/autocomplete'
/** Geocoder categories for boat stops (ferjekaier, hurtigbåtkaier, hamner). */
const BOAT_CATEGORIES = ['ferryStop', 'harbourPort', 'ferryPort']

export type StopSearchHit = {
  id: string
  name: string
  locality?: string
  county?: string
  categories: string[]
  lat: number
  lng: number
}

type GeocoderResponse = {
  features: {
    geometry: { coordinates: [number, number] }
    properties: {
      id: string
      name: string
      locality?: string
      county?: string
      category?: string[]
    }
  }[]
}

/** Stop places in Entur's national stop register (NSR), via the geocoder. */
export async function searchStops(
  text: string,
  { boatOnly = true, signal }: { boatOnly?: boolean; signal?: AbortSignal } = {},
) {
  const params = new URLSearchParams({ text, layers: 'venue', size: '12', lang: 'no' })
  if (boatOnly) params.set('categories', BOAT_CATEGORIES.join(','))
  const res = await fetch(`${GEOCODER}?${params}`, { headers: CLIENT_HEADERS, signal })
  if (!res.ok) throw new Error(`Entur svarte ${res.status}`)
  const json = (await res.json()) as GeocoderResponse
  return json.features
    .filter((f) => f.properties.id.startsWith('NSR:StopPlace:'))
    .map<StopSearchHit>((f) => ({
      id: f.properties.id,
      name: f.properties.name,
      locality: f.properties.locality,
      county: f.properties.county,
      categories: f.properties.category ?? [],
      lng: f.geometry.coordinates[0],
      lat: f.geometry.coordinates[1],
    }))
}

const BOAT_LINES_QUERY = /* GraphQL */ `
  {
    lines(transportModes: [water]) {
      id
      name
      publicCode
      authority {
        name
      }
    }
  }
`

export type LineSearchHit = EnturLine & { authority?: { name?: string } | null }

/** All boat lines in Norway (a few hundred) – fetched once per Studio session, then searched locally. */
let boatLines: Promise<LineSearchHit[]> | undefined
function getBoatLines() {
  boatLines ??= fetch(ENTUR_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...CLIENT_HEADERS },
    body: JSON.stringify({ query: BOAT_LINES_QUERY }),
  })
    .then((res) => {
      if (!res.ok) throw new Error(`Entur svarte ${res.status}`)
      return res.json() as Promise<{ data?: { lines: LineSearchHit[] } }>
    })
    .then((json) => json.data?.lines ?? [])
    .catch((err) => {
      boatLines = undefined
      throw err
    })
  return boatLines
}

/** Boat lines matching a name ("Nordfjord"), line number ("890"), id or operator authority ("Skyss"). */
export async function searchLines(text: string): Promise<LineSearchHit[]> {
  const q = text.trim().toLocaleLowerCase('nb')
  const lines = await getBoatLines()
  return lines
    .map((line) => {
      const code = line.publicCode?.toLocaleLowerCase('nb') ?? ''
      const name = line.name?.toLocaleLowerCase('nb') ?? ''
      const score =
        code === q
          ? 0
          : name.startsWith(q)
            ? 1
            : name.includes(q)
              ? 2
              : code.startsWith(q)
                ? 3
                : line.id.toLowerCase().includes(q)
                  ? 4
                  : line.authority?.name?.toLocaleLowerCase('nb').includes(q)
                    ? 5
                    : -1
      return { line, score }
    })
    .filter((m) => m.score >= 0)
    .sort((a, b) => a.score - b.score || (a.line.name ?? '').localeCompare(b.line.name ?? '', 'nb'))
    .slice(0, 15)
    .map((m) => m.line)
}

/** Debounced search: runs `search` 250 ms after the query stops changing; cancels stale requests. */
export function useEnturSearch<T>(
  query: string,
  search: (text: string, signal: AbortSignal) => Promise<T[]>,
) {
  const [state, setState] = useState<{ results: T[]; loading: boolean; error?: string }>({
    results: [],
    loading: false,
  })
  useEffect(() => {
    const text = query.trim()
    if (text.length < 2) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      setState((s) => ({ ...s, loading: true }))
      search(text, controller.signal).then(
        (results) => setState({ results, loading: false }),
        (err: Error) =>
          err.name !== 'AbortError' &&
          setState({ results: [], loading: false, error: err.message }),
      )
    }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, search])
  return query.trim().length < 2 ? { results: [] as T[], loading: false } : state
}
