import { legKey } from '@fjord1/entur'

/** A strekningsside as the Studio sees it (fields needed to match it against Entur strekningar). */
export type LegPageSummary = {
  _id: string
  title?: string | null
  layout?: string | null
  bothDirections?: boolean | null
  leg?: {
    from?: { id?: string | null; name?: string | null } | null
    to?: { id?: string | null; name?: string | null } | null
  } | null
}

export const LAYOUT_LABELS: Record<string, string> = {
  extend: 'Tillegg',
  replace: 'Erstatter ekstra innhold',
  custom: 'Eget oppsett',
}

/** Index of strekningssider by strekning key, including the reverse direction when `bothDirections` is on. */
export function indexLegPages(pages: LegPageSummary[]) {
  const index = new Map<string, LegPageSummary>()
  for (const page of pages) {
    const from = page.leg?.from?.id
    const to = page.leg?.to?.id
    if (!from || !to) continue
    index.set(legKey(from, to), page)
    if (page.bothDirections && !index.has(legKey(to, from))) index.set(legKey(to, from), page)
  }
  return index
}

export const publishedId = (id: string) =>
  id.replace(/^drafts\./, '').replace(/^versions\.[^.]+\./, '')
