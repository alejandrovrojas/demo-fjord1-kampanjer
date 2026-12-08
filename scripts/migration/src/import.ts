/**
 * Idempotent import: reuses ids of documents that already exist (matched on natural keys),
 * then hands the NDJSON to `sanity dataset import --replace`.
 */
import { spawnSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createClient } from '@sanity/client'
import { DATA_DIR, ROOT_DIR, paths, sanity } from './lib/config.ts'

type Doc = { _id: string; _type: string; [k: string]: unknown }

const docs: Doc[] = (await readFile(paths.documents, 'utf8')).trim().split('\n').map((l) => JSON.parse(l))
// Public dataset: reads need no token. Writes go through the logged-in Sanity CLI.
const client = createClient({ ...sanity, useCdn: false })

/** Natural key per type – the same key must be computable from the NDJSON and from GROQ. */
function naturalKey(d: Record<string, unknown>): string | undefined {
  switch (d._type) {
    case 'page': case 'article': case 'route': case 'county': return `${d._type}:${d.legacyUrl}`
    case 'vessel': return `vessel:${String(d.name).toLowerCase()}`
    case 'tariffZone': return `tariffZone:${d.zone}`
    case 'faqItem': return `faqItem:${d.language}:${String(d.question).toLowerCase()}`
    case 'person': return `person:${d.language}:${String(d.name).toLowerCase()}`
    case 'trafficMessage': return `trafficMessage:${d.language}:${d.title}:${String(d.message).slice(0, 60)}`
    case 'redirect': return `redirect:${d.source}`
    default: return undefined
  }
}

const existing = await client.fetch<Record<string, unknown>[]>(
  `*[_type in ["page","article","route","county","vessel","tariffZone","faqItem","person","trafficMessage","redirect"] && !(_id in path("drafts.**"))]
    {_id, _type, legacyUrl, name, zone, language, question, title, message, source}`,
)
const existingIds = new Map(existing.map((d) => [naturalKey(d), d._id as string]))

const remap = new Map<string, string>()
for (const doc of docs) {
  const id = existingIds.get(naturalKey(doc))
  if (id && id !== doc._id) remap.set(doc._id, id)
}


const rewrite = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(rewrite)
  if (v && typeof v === 'object') {
    const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, rewrite(x)]))
    if (typeof o._ref === 'string' && remap.has(o._ref)) o._ref = remap.get(o._ref)
    if (typeof o._id === 'string' && remap.has(o._id)) o._id = remap.get(o._id)
    return o
  }
  return v
}

const out = docs.map((d) => rewrite(d) as Doc)

// Migrated documents that exist in Sanity but not in this import → pruned after import
const importedIds = new Set(out.map((d) => d._id))
const stale = existing.filter((d) => !importedIds.has(d._id as string)).map((d) => d._id as string)
await writeFile(path.join(DATA_DIR, 'stale-ids.json'), JSON.stringify(stale))
const importFile = path.join(DATA_DIR, 'documents.import.ndjson')
await writeFile(importFile, out.map((d) => JSON.stringify(d)).join('\n') + '\n')
console.log(`${out.length} documents (${remap.size} matched existing, ${stale.length} stale will be pruned)`)

if (process.argv.includes('--dry-run')) process.exit(0)

const sanityCli = (...args: string[]) =>
  spawnSync('pnpm', ['--filter', 'studio', 'exec', 'sanity', ...args], { cwd: ROOT_DIR, stdio: 'inherit' })

const res = sanityCli('dataset', 'import', importFile, '--dataset', sanity.dataset, '--replace', '--allow-failing-assets')
if (res.status !== 0) process.exit(res.status ?? 1)

const cleanup = sanityCli('exec', 'scripts/post-import.ts', '--with-user-token')
process.exit(cleanup.status ?? 1)
