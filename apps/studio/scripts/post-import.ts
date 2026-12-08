/**
 * Post-import cleanup (runs with the logged-in CLI user):
 *  1. deletes migrated documents that no longer exist in the source (ids in data/stale-ids.json)
 *  2. keeps only the newest translation.metadata per referenced document
 * Run: pnpm --filter studio exec sanity exec scripts/post-import.ts --with-user-token
 */
import { readFile } from 'node:fs/promises'
import { getCliClient } from 'sanity/cli'

const client = getCliClient({ apiVersion: '2026-09-01' })

async function deleteAll(ids: string[]) {
  for (let i = 0; i < ids.length; i += 200) {
    await ids.slice(i, i + 200).reduce((tx, id) => tx.delete(id).delete(`drafts.${id}`), client.transaction()).commit()
  }
}

const stale: string[] = JSON.parse(await readFile('../../data/stale-ids.json', 'utf8').catch(() => '[]'))
await deleteAll(stale)

const metas = await client.fetch<{ _id: string; refs: string[] }[]>(
  `*[_type == "translation.metadata"] | order(_createdAt desc) { _id, "refs": translations[].value._ref }`,
)
const existingIds = new Set(await client.fetch<string[]>(`*[_id in $ids]._id`, { ids: metas.flatMap((m) => m.refs) }))
const claimed = new Set<string>()
const staleMeta: string[] = []
for (const meta of metas) {
  const live = meta.refs.filter((r) => existingIds.has(r))
  if (live.length < 2 || live.some((r) => claimed.has(r))) staleMeta.push(meta._id)
  else live.forEach((r) => claimed.add(r))
}
await deleteAll(staleMeta)
console.log(`pruned ${stale.length} stale documents; translation.metadata kept ${metas.length - staleMeta.length}, deleted ${staleMeta.length}`)
