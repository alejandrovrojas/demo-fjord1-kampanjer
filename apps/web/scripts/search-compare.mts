/**
 * Compares the old GROQ keyword search with the new hybrid (keyword + semantic) search
 * on realistic customer-service questions, phrased the way visitors type them.
 *
 *   pnpm --filter web search:compare [--verbose]
 */
import { createClient } from '@sanity/client'
import { SEARCH_QUERY } from '../src/sanity/queries'

type Hit = { title: string | null; path: string | null }
type Case = { locale: 'nn' | 'en'; q: string; expect: RegExp }

const CASES: Case[] = [
  { locale: 'nn', q: 'hund på ferja', expect: /ta med (dyr|hund)/i },
  { locale: 'nn', q: 'eg gløymde jakka på båten', expect: /mista eller gløymt/i },
  { locale: 'nn', q: 'rullestol', expect: /rullestol|funksjonsutfordringar/i },
  { locale: 'nn', q: 'pris elbil', expect: /el-bil/i },
  { locale: 'nn', q: 'fekk rekning i posten etter ferjetur', expect: /faktura på ei ferjepassering/i },
  { locale: 'nn', q: 'betale med cash i kiosken', expect: /kontantar/i },
  { locale: 'nn', q: 'er ferja forseinka i dag', expect: /i rute eller|trafikkmeldingar/i },
  { locale: 'nn', q: 'la bilen gå på tomgang', expect: /motor i gang/i },
  { locale: 'nn', q: 'kjølebil på ferja', expect: /termotransport/i },
  { locale: 'nn', q: 'ta med sykkel', expect: /sykkel/i },
  { locale: 'nn', q: 'kan eg kjøpe mat om bord', expect: /ferdamat|servering/i },
  { locale: 'nn', q: 'få pengane tilbake på verdikortet', expect: /refusjon-av-verdikort|refusjon av kringom/i },
  { locale: 'nn', q: 'leigebil og ferrypay', expect: /leiger ein bil/i },
  { locale: 'nn', q: 'blir eg filma om bord', expect: /kameraovervaking/i },
  { locale: 'nn', q: 'kva kostar det med campingvogn', expect: /bil og hengar/i },
  { locale: 'nn', q: 'eg er seint ute, kan ferja vente', expect: /ferja vente/i },
  { locale: 'en', q: 'can I bring my dog', expect: /dog|animal|pet/i },
  { locale: 'en', q: 'I left my phone on the ferry', expect: /lost|forgot|left/i },
]

// The search as it was before this change (verbatim), for a fair baseline.
const OLD_QUERY = `
  *[_type in ["page", "article", "route", "county"] && language == $locale && [title, pt::text(lead), pt::text(body)] match $term]
    | score(boost(title match $term, 3))
    | order(_score desc)[0...20]{ title, "path": slug.current }
`
const oldTerm = (q: string) => q.replace(/[*"\\]/g, ' ').split(/\s+/).filter(Boolean).map((w) => `${w}*`).join(' ')
const newTerm = (q: string) => {
  const words = q.replace(/[*"\\\-]/g, ' ').split(/\s+/).filter(Boolean)
  return words.map((w, i) => (i === words.length - 1 ? `${w}*` : w)).join(' ')
}

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? '0a52r4gv',
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET ?? 'production',
  apiVersion: '2026-09-01',
  token: process.env.SANITY_API_READ_TOKEN,
  useCdn: false,
  perspective: 'published',
})

const verbose = process.argv.includes('--verbose')
const rankOf = (hits: Hit[], expect: RegExp) => hits.findIndex((h) => expect.test(`${h.title} ${h.path}`)) + 1

type Stats = { top1: number; top3: number; mrr: number }
const stats = { old: { top1: 0, top3: 0, mrr: 0 }, new: { top1: 0, top3: 0, mrr: 0 } } satisfies Record<string, Stats>
const record = (s: Stats, rank: number) => {
  if (rank === 1) s.top1++
  if (rank >= 1 && rank <= 3) s.top3++
  if (rank >= 1) s.mrr += 1 / rank
}
const fmt = (rank: number) => (rank === 0 ? '  –' : `#${rank}`.padStart(3))

console.log(`${'Question'.padEnd(42)} old  new  new top hit`)
for (const c of CASES) {
  const [oldHits, newHits] = await Promise.all([
    client.fetch<Hit[]>(OLD_QUERY, { locale: c.locale, term: oldTerm(c.q) }),
    client.fetch<Hit[]>(SEARCH_QUERY, { locale: c.locale, q: c.q, term: newTerm(c.q) }),
  ])
  const oldRank = rankOf(oldHits, c.expect)
  const newRank = rankOf(newHits, c.expect)
  record(stats.old, oldRank)
  record(stats.new, newRank)
  console.log(`${`[${c.locale}] ${c.q}`.padEnd(42)} ${fmt(oldRank)}  ${fmt(newRank)}  ${newHits[0]?.title ?? '(none)'}`)
  if (verbose) {
    console.log('   old:', oldHits.slice(0, 3).map((h) => h.title).join(' | ') || '(no results)')
    console.log('   new:', newHits.slice(0, 3).map((h) => h.title).join(' | '))
  }
}

const n = CASES.length
const pct = (x: number) => `${Math.round((x / n) * 100)}%`.padStart(4)
console.log(`\n${''.padEnd(16)}   old    new`)
console.log(`Correct at #1    ${pct(stats.old.top1)}   ${pct(stats.new.top1)}`)
console.log(`Correct in top 3 ${pct(stats.old.top3)}   ${pct(stats.new.top3)}`)
console.log(`MRR              ${(stats.old.mrr / n).toFixed(2).padStart(4)}   ${(stats.new.mrr / n).toFixed(2).padStart(4)}`)
