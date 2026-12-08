/**
 * Looks up Entur NSR StopPlace ids + coordinates for every stop name used by routes.
 * Output: data/entur-stops.json (read by transform). Cached – only unknown names are fetched.
 */
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { DATA_DIR, paths } from './lib/config.ts'

export type EnturStop = { id: string; name: string; lat: number; lng: number } | null

const CACHE = path.join(DATA_DIR, 'entur-stops.json')
const HEADERS = { 'ET-Client-Name': 'fjord1-migration-poc' }

const cache: Record<string, EnturStop> = JSON.parse(await readFile(CACHE, 'utf8').catch(() => '{}'))
const docs = (await readFile(paths.documents, 'utf8')).trim().split('\n').map((l) => JSON.parse(l))

const names = new Set<string>()
for (const d of docs.filter((d) => d._type === 'route')) {
  for (const s of [d.from, d.to, ...(d.intermediateStops ?? [])]) if (s?.name) names.add(s.name)
}

const normalize = (s: string) => s.toLowerCase().replace(/\s+(ferjekai|kai|ferjeleie|ferjestø|hurtigbåtkai|bussterminal)$/, '').trim()

for (const name of names) {
  if (name in cache) continue
  const url = new URL('https://api.entur.io/geocoder/v1/autocomplete')
  url.search = new URLSearchParams({ text: name, size: '10', lang: 'no', layers: 'venue', categories: 'harbourPort,ferryStop' }).toString()
  const res = await fetch(url, { headers: HEADERS })
  const json = (await res.json()) as { features: { geometry: { coordinates: [number, number] }; properties: { id: string; name: string } }[] }
  const match =
    json.features.find((f) => f.properties.id.startsWith('NSR:StopPlace') && normalize(f.properties.name) === normalize(name)) ??
    json.features.find((f) => f.properties.id.startsWith('NSR:StopPlace') && f.properties.name.toLowerCase().startsWith(name.toLowerCase()))
  cache[name] = match
    ? { id: match.properties.id, name: match.properties.name, lng: match.geometry.coordinates[0], lat: match.geometry.coordinates[1] }
    : null
  await new Promise((r) => setTimeout(r, 150))
}

await writeFile(CACHE, JSON.stringify(cache, null, 2))
const missing = Object.entries(cache).filter(([, v]) => !v).map(([k]) => k)
console.log(`${names.size} stop names, ${names.size - missing.length} matched, ${missing.length} unmatched: ${missing.join(', ')}`)
