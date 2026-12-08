import { displayStopName, legKey, type LineNetwork } from '@fjord1/entur'
import type { JourneyIndex } from './types'

export type JourneyRouteInput = {
  title: string
  path: string
  /** The samband's own end stops (names editors chose, e.g. "Halsa" rather than "Halsa ferjekai"). */
  ends: { id: string; name: string }[]
  network: LineNetwork | null
}

const collator = new Intl.Collator('nb')

/**
 * Builds the search index from samband and their Entur networks. A samband without an Entur network
 * still gets its two end stops (both directions), so every samband can be found.
 */
export function buildJourneyIndex(routes: JourneyRouteInput[]): JourneyIndex {
  const stops = new Map<string, { name: string; routes: string[]; editorName: boolean }>()
  const addStop = (id: string, name: string, route: string, editorName: boolean) => {
    const stop = stops.get(id)
    if (!stop) return void stops.set(id, { name, routes: [route], editorName })
    if (!stop.routes.includes(route)) stop.routes.push(route)
    if (editorName && !stop.editorName) Object.assign(stop, { name, editorName })
  }

  const index: JourneyIndex['routes'] = routes.map(({ title, path, ends, network }) => {
    const canonical = (id: string) => network?.aliases[id] ?? id
    for (const end of ends) addStop(canonical(end.id), end.name, title, true)
    if (!network) {
      const [a, b] = ends.map((e) => canonical(e.id))
      return { path, legs: a && b && a !== b ? [legKey(a, b), legKey(b, a)] : [] }
    }
    for (const stop of network.stops) addStop(stop.id, displayStopName(stop.name), title, false)
    return { path, legs: network.legs.map((l) => legKey(l.from.id, l.to.id)) }
  })

  return {
    stops: [...stops]
      .map(([id, s]) => ({
        id,
        name: s.name,
        hint:
          s.routes.length > 2
            ? `${s.routes.slice(0, 2).join(', ')} +${s.routes.length - 2}`
            : s.routes.join(', '),
      }))
      .sort((a, b) => collator.compare(a.name, b.name)),
    routes: index.filter((r) => r.legs.length),
  }
}
