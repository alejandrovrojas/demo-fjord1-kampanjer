/**
 * Entur JourneyPlanner v3 – queries and pure helpers shared by the web app and the Studio.
 * Each app sends the requests with its own client (server-side cache in web, browser fetch in Studio).
 */

export const ENTUR_ENDPOINT = 'https://api.entur.io/journey-planner/v3/graphql'

export type EnturStop = { id: string; name: string }
export type EnturLine = { id: string; name: string; publicCode?: string | null }
/** One strekning: travel from one stop place to a later one on the same journey pattern. */
export type Leg = { from: EnturStop; to: EnturStop }
/**
 * Every stop and every possible strekning for one or more lines. Stops use the top-level stop place id
 * (the multimodal parent when there is one, e.g. "Brekstad kai" rather than "Brekstad ferjekai"), which is
 * what the samband documents store. `aliases` maps child stop place ids to that id.
 */
export type LineNetwork = {
  lines: EnturLine[]
  stops: EnturStop[]
  legs: Leg[]
  aliases: Record<string, string>
}

type StopPlaceWithParent = EnturStop & { parent?: { id: string } | null }
const canonicalStop = (s: StopPlaceWithParent): EnturStop => ({
  id: s.parent?.id ?? s.id,
  name: s.name,
})

export const legKey = (from: string, to: string) => `${from}>${to}`

export const isStopPlaceId = (id: string) => /^NSR:StopPlace:\d+$/.test(id)
export const isQuayId = (id: string) => /^NSR:Quay:\d+$/.test(id)

// ---------------------------------------------------------------------------
// Line network (stops + strekningar)
// ---------------------------------------------------------------------------

export const LINE_NETWORK_QUERY = /* GraphQL */ `
  query LineNetwork($ids: [ID]!) {
    lines(ids: $ids) {
      id
      name
      publicCode
      journeyPatterns {
        directionType
        quays {
          stopPlace {
            id
            name
            parent {
              id
            }
          }
        }
      }
    }
  }
`

export type LineNetworkResponse = {
  lines: (
    | (EnturLine & {
        journeyPatterns: {
          directionType?: string | null
          quays: { stopPlace?: StopPlaceWithParent | null }[]
        }[]
      })
    | null
  )[]
}

/**
 * Turns journey patterns into stops (in sailing order, outbound first) and strekningar.
 * A strekning exists when some journey pattern visits `from` before `to`.
 */
export function buildLineNetwork(response: LineNetworkResponse): LineNetwork {
  const lines = response.lines.filter((l): l is NonNullable<typeof l> => !!l)
  const aliases: Record<string, string> = {}
  const patterns = lines
    .flatMap((line) => line.journeyPatterns)
    .sort((a, b) => Number(b.directionType === 'outbound') - Number(a.directionType === 'outbound'))
    .map((jp) =>
      jp.quays
        .map((q) => q.stopPlace)
        .filter((s): s is StopPlaceWithParent => !!s)
        .map((s) => {
          if (s.parent) aliases[s.id] = s.parent.id
          return canonicalStop(s)
        })
        // Two quays of the same stop place in a row are one stop
        .filter((s, i, all) => i === 0 || all[i - 1]!.id !== s.id),
    )

  const stops = new Map<string, EnturStop>()
  const legs = new Map<string, Leg>()
  for (const pattern of patterns) {
    for (const stop of pattern) if (!stops.has(stop.id)) stops.set(stop.id, stop)
    pattern.forEach((from, i) => {
      for (const to of pattern.slice(i + 1)) {
        if (to.id !== from.id && !legs.has(legKey(from.id, to.id)))
          legs.set(legKey(from.id, to.id), { from, to })
      }
    })
  }
  return {
    lines: lines.map(({ id, name, publicCode }) => ({ id, name, publicCode })),
    stops: [...stops.values()],
    legs: [...legs.values()],
    aliases,
  }
}

// ---------------------------------------------------------------------------
// Line discovery – which lines sail between the samband's stops
// ---------------------------------------------------------------------------

export const LINES_AT_STOPS_QUERY = /* GraphQL */ `
  query LinesAtStops($ids: [String]!) {
    stopPlaces(ids: $ids) {
      id
      quays {
        lines {
          id
          name
          publicCode
          transportMode
        }
      }
    }
  }
`

export type LinesAtStopsResponse = {
  stopPlaces: ({
    id: string
    quays: { lines: (EnturLine & { transportMode?: string | null })[] }[]
  } | null)[]
}

/** Boat lines that call at every one of the given stop places. */
export function linesServingAll(response: LinesAtStopsResponse): EnturLine[] {
  const perStop = response.stopPlaces
    .filter((s): s is NonNullable<typeof s> => !!s)
    .map((s) => {
      const lines = new Map<string, EnturLine>()
      for (const line of s.quays.flatMap((q) => q.lines)) {
        if (line.transportMode === 'water')
          lines.set(line.id, { id: line.id, name: line.name, publicCode: line.publicCode })
      }
      return lines
    })
  if (!perStop.length) return []
  const [first, ...rest] = perStop
  return [...first!.values()].filter((line) => rest.every((lines) => lines.has(line.id)))
}

// ---------------------------------------------------------------------------
// Quay → stop place (URLs from the old site and Entur links use quay ids)
// ---------------------------------------------------------------------------

export const QUAY_STOP_PLACES_QUERY = /* GraphQL */ `
  query QuayStopPlaces($ids: [String]) {
    quays(ids: $ids) {
      id
      stopPlace {
        id
        name
        parent {
          id
        }
      }
    }
  }
`

export type QuayStopPlacesResponse = {
  quays: ({ id: string; stopPlace?: StopPlaceWithParent | null } | null)[]
}

/** Quay id → its top-level stop place. */
export const quayStopPlaces = (response: QuayStopPlacesResponse): Record<string, EnturStop> =>
  Object.fromEntries(
    response.quays.flatMap((q) => (q?.stopPlace ? [[q.id, canonicalStop(q.stopPlace)]] : [])),
  )

/** Stop names are free text in Entur; strip the generic "kai"/"ferjekai" suffix for display. */
export function displayStopName(name: string) {
  return name.replace(/\s+(ferjekai|ferjeleie|båtkai|hurtigbåtkai|kai)$/i, '').trim() || name
}
