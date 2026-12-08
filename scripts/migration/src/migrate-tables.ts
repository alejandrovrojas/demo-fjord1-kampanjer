/**
 * One-off: converts existing `table` blocks (rows of `tableRow` with plain string cells) to the
 * `@portabletext/plugin-table` shape (rows → cells → value blocks).
 *
 * Cells are rebuilt from the crawled HTML (via `legacyUrl`) so lists, bold and links survive.
 * When the crawled table can't be matched, the old strings become one paragraph per cell.
 *
 * Dry run:  pnpm migrate-tables
 * Apply:    SANITY_WRITE_TOKEN=… pnpm migrate-tables --apply
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import * as cheerio from 'cheerio'
import { createClient } from '@sanity/client'
import type { CrawledPage } from './crawl.ts'
import { RAW_DIR, paths, sanity } from './lib/config.ts'
import { htmlToPortableText, type PortableTextBlock } from './lib/portable-text.ts'
import { PATH_REF_PREFIX, newKey } from './lib/sanity-values.ts'

type OldTable = { _key: string; _type: 'table'; hasHeaderRow?: boolean; rows?: { _type: string; cells?: string[] }[] }
type Article = { _id: string; _rev: string; legacyUrl?: string; tables: OldTable[] }
type NewTable = PortableTextBlock & { rows: { cells: unknown[] }[] }

const apply = process.argv.includes('--apply')
const token = process.env.SANITY_WRITE_TOKEN
if (apply && !token) throw new Error('--apply needs SANITY_WRITE_TOKEN')
const client = createClient({ ...sanity, useCdn: false, token, perspective: 'raw' })

const pages: CrawledPage[] = JSON.parse(await readFile(paths.pages, 'utf8'))
const pageByUrl = new Map(pages.map((p) => [p.url, p]))

const articles = await client.fetch<Article[]>(
  `*[_type == "article" && "tableRow" in body[_type == "table"].rows[]._type]{ _id, _rev, legacyUrl, "tables": body[_type == "table"] }`,
)
const idBySlug = new Map(
  (await client.fetch<{ _id: string; slug: string }[]>(`*[_type in ["page","article","route","county"] && !(_id in path("drafts.**"))]{ _id, "slug": slug.current }`))
    .map((d) => [d.slug, d._id]),
)

/** Internal links from the crawl point at legacy paths; map them to document ids (or fall back to an external link). */
function resolveLinks(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(resolveLinks)
  if (!value || typeof value !== 'object') return value
  const obj = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolveLinks(v)])) as Record<string, unknown>
  const ref = (obj.internal as { _ref?: string } | undefined)?._ref
  if (obj._type === 'link' && ref?.startsWith(PATH_REF_PREFIX)) {
    const legacyPath = ref.slice(PATH_REF_PREFIX.length)
    const id = idBySlug.get(legacyPath)
    if (id) return { ...obj, internal: { _type: 'reference', _ref: id } }
    const { internal: _internal, ...rest } = obj
    return { ...rest, linkType: 'external', href: `https://www.fjord1.no${legacyPath}` }
  }
  return obj
}

async function crawledTables(legacyUrl: string | undefined): Promise<NewTable[]> {
  const page = legacyUrl ? pageByUrl.get(legacyUrl) : undefined
  if (!page) return []
  const $ = cheerio.load(await readFile(path.join(RAW_DIR, `${page.id}.html`), 'utf8'))
  const html = $('.zone-main .view-type-full').first().find('.article-body .ezxmltext-field').first().html() ?? ''
  return htmlToPortableText(html).filter((b): b is NewTable => b._type === 'table')
}

const textCell = (text: string) => ({
  _type: 'cell',
  _key: newKey(),
  value: [{ _type: 'block', _key: newKey(), style: 'normal', markDefs: [], children: [{ _type: 'span', _key: newKey(), text, marks: [] }] }],
})

function fromStrings(old: OldTable) {
  return {
    _type: 'table',
    ...(old.hasHeaderRow ? { headerRows: 1 } : {}),
    rows: (old.rows ?? []).map((r) => ({ _type: 'row', _key: newKey(), cells: (r.cells ?? []).map(textCell) })),
  }
}

const sameShape = (old: OldTable, next: NewTable | undefined) =>
  !!next && next.rows.length === (old.rows?.length ?? 0) && next.rows.every((r, i) => r.cells.length === (old.rows?.[i]?.cells?.length ?? 0))

let rebuilt = 0
let fallback = 0
for (const article of articles) {
  const crawled = await crawledTables(article.legacyUrl)
  const patch = client.patch(article._id).ifRevisionId(article._rev)
  article.tables.forEach((old, i) => {
    if (old.rows?.[0]?._type !== 'tableRow') return
    const next = crawled[i]
    const matched = sameShape(old, next)
    matched ? rebuilt++ : fallback++
    const table = matched ? (resolveLinks(next) as NewTable) : fromStrings(old)
    patch.set({ [`body[_key=="${old._key}"]`]: { ...table, _key: old._key } })
    console.log(`${article._id} table ${old._key}: ${matched ? 'rebuilt from crawl' : 'plain text fallback'}`)
  })
  if (apply) await patch.commit({ autoGenerateArrayKeys: true })
}

console.log(`\n${articles.length} articles, ${rebuilt} tables rebuilt from crawl, ${fallback} from plain text.`)
if (!apply) console.log('Dry run – pass --apply to write.')
