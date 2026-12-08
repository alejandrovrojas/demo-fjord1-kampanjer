import 'server-only'
import { stegaClean } from 'next-sanity'
import { displayStopName, isQuayId, isStopPlaceId, legKey, type EnturStop } from '@fjord1/entur'
import { getQuayStopPlaces, getRouteNetwork } from '@/integrations/entur/network'
import type { DocumentOf } from '@/sanity/types'

type RouteDoc = DocumentOf<'route'>
export type LegPage = NonNullable<RouteDoc['legPages']>[number]
export type LegStop = { name: string; enturStopPlaceId: string }

export type LegSelection = {
  from: LegStop
  to: LegStop
  /** True when the visitor chose the strekning (query params), not the samband's default direction. */
  explicit: boolean
  /** Strekningsside for the chosen strekning (either direction when it applies to both). */
  page: LegPage | null
  /** Every stop and strekning on the samband (from Entur), for the strekning picker. Null when Entur has no network. */
  picker: LegPickerData | null
}

export type LegPickerData = { stops: { id: string; name: string }[]; legs: string[] }

const clean = (value: string | null | undefined) => (value ? stegaClean(value) : undefined)

/** Picks the strekningsside for a strekning: exact direction first, then a page that applies both ways. */
export function findLegPage(
  pages: RouteDoc['legPages'],
  from: string,
  to: string,
  canonical = (id: string) => id,
): LegPage | null {
  const list = pages ?? []
  const id = (value: string | null | undefined) => (value ? canonical(clean(value)!) : undefined)
  const ids = (p: LegPage) => [id(p.leg?.from?.id), id(p.leg?.to?.id)]
  return (
    list.find((p) => ids(p)[0] === from && ids(p)[1] === to) ??
    list.find((p) => p.bothDirections && ids(p)[0] === to && ids(p)[1] === from) ??
    null
  )
}

/**
 * Resolves `?from=…&to=…` for a samband page. Accepts NSR stop place ids, NSR quay ids (Entur and stage links)
 * and the old site's stop ids. Unknown or missing values fall back to the samband's own from → to.
 */
export async function resolveLegSelection(
  doc: RouteDoc,
  query: { from?: string; to?: string },
): Promise<LegSelection | null> {
  const routeStops = [doc.from, ...(doc.intermediateStops ?? []), doc.to].filter((s) => !!s)
  const rawEnds = [clean(doc.from?.enturStopPlaceId), clean(doc.to?.enturStopPlaceId)].filter(
    (id): id is string => !!id,
  )
  const network = await getRouteNetwork(
    (doc.enturLineIds ?? []).map((id) => clean(id)!).filter(Boolean),
    rawEnds,
  ).catch(() => null)
  // Child stop places (e.g. "Brekstad ferjekai") → the top-level stop place the network uses
  const canonical = (id: string) => network?.aliases[id] ?? id
  const endIds = rawEnds.map(canonical)

  // Names: the samband's own stop names win over Entur's ("Halsa" rather than "Halsa ferjekai")
  const names = new Map<string, string>()
  for (const stop of network?.stops ?? []) names.set(stop.id, displayStopName(stop.name))
  for (const stop of routeStops)
    if (stop.enturStopPlaceId && stop.name)
      names.set(canonical(clean(stop.enturStopPlaceId)!), clean(stop.name)!)
  const legacy = new Map(
    routeStops.flatMap((s) =>
      s.legacyStopId && s.enturStopPlaceId
        ? [[clean(s.legacyStopId)!, canonical(clean(s.enturStopPlaceId)!)]]
        : [],
    ),
  )

  const quays = await getQuayStopPlaces(
    [query.from, query.to].filter((v): v is string => !!v && isQuayId(v)),
  ).catch((): Record<string, EnturStop> => ({}))
  const toStopPlace = (value?: string) => {
    if (!value) return undefined
    if (isStopPlaceId(value)) return canonical(value)
    if (isQuayId(value)) {
      const stop = quays[value]
      if (stop && !names.has(stop.id)) names.set(stop.id, displayStopName(stop.name))
      return stop?.id
    }
    return legacy.get(value)
  }

  // Only stops on this samband – a stray id must not turn the page into departures for somewhere else
  const onRoute = new Set([
    ...(network?.stops.map((s) => s.id) ?? []),
    ...routeStops.flatMap((s) =>
      s.enturStopPlaceId ? [canonical(clean(s.enturStopPlaceId)!)] : [],
    ),
  ])
  const chosenFrom = toStopPlace(query.from)
  const chosenTo = toStopPlace(query.to)
  const explicit =
    !!chosenFrom &&
    !!chosenTo &&
    chosenFrom !== chosenTo &&
    onRoute.has(chosenFrom) &&
    onRoute.has(chosenTo)
  const [fromId, toId] = explicit ? [chosenFrom, chosenTo] : [endIds[0], endIds[1]]
  if (!fromId || !toId) return null

  const stop = (id: string): LegStop => ({ enturStopPlaceId: id, name: names.get(id) ?? id })
  return {
    from: stop(fromId),
    to: stop(toId),
    explicit,
    page: findLegPage(doc.legPages, fromId, toId, canonical),
    picker: network && {
      stops: network.stops.map((s) => ({ id: s.id, name: names.get(s.id) ?? s.name })),
      legs: network.legs.map((l) => legKey(l.from.id, l.to.id)),
    },
  }
}
