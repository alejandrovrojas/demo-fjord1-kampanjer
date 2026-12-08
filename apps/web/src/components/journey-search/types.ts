import type { Dictionary } from '@/i18n/dictionary'

/** A stop place visitors can search for. `hint` names the samband it is on (to tell similar names apart). */
export type JourneyStop = { id: string; name: string; hint?: string }

/** A samband page and the strekningar on it (`"<from id>><to id>"`, see `legKey`). */
export type JourneyRoute = { path: string; legs: string[] }

/** Everything the search needs: which stops exist and which samband page serves each strekning. */
export type JourneyIndex = { stops: JourneyStop[]; routes: JourneyRoute[] }

export type JourneyLabels = Pick<
  Dictionary,
  | 'from'
  | 'to'
  | 'date'
  | 'swapDirection'
  | 'searchDepartures'
  | 'fromPlaceholder'
  | 'toPlaceholder'
  | 'chooseFromFirst'
  | 'noStopMatches'
>

export const journeyLabels = (t: Dictionary): JourneyLabels => ({
  from: t.from,
  to: t.to,
  date: t.date,
  swapDirection: t.swapDirection,
  searchDepartures: t.searchDepartures,
  fromPlaceholder: t.fromPlaceholder,
  toPlaceholder: t.toPlaceholder,
  chooseFromFirst: t.chooseFromFirst,
  noStopMatches: t.noStopMatches,
})
