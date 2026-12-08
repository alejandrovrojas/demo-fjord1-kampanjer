/**
 * Clusters every Netgen block on every crawled page into types → variants.
 * Output: data/block-inventory.json (per-page layouts) + data/block-inventory.md (human report)
 */
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import * as cheerio from 'cheerio'
import { RAW_DIR, paths } from './lib/config.ts'
import { parseLayout, walk, type NgLayout } from './lib/netgen.ts'
import type { CrawledPage } from './crawl.ts'

type Variant = { key: string; count: number; pages: Set<string>; signatures: Set<string> }
type TypeStats = { count: number; pages: Set<string>; zones: Set<string>; variants: Map<string, Variant> }

const pages: CrawledPage[] = JSON.parse(await readFile(paths.pages, 'utf8'))
const ok = pages.filter((p) => p.status === 200)

const layouts: Record<string, NgLayout> = {}
const types = new Map<string, TypeStats>()
const layoutUsage = new Map<string, number>()
const contentViews = new Map<string, string[]>()

for (const page of ok) {
  const html = await readFile(path.join(RAW_DIR, `${page.id}.html`), 'utf8')
  const layout = parseLayout(cheerio.load(html))
  layouts[page.path] = layout
  layoutUsage.set(layout.layout, (layoutUsage.get(layout.layout) ?? 0) + 1)

  for (const zone of Object.values(layout.zones)) {
    for (const { block } of walk(zone)) {
      const stats = types.get(block.type) ?? { count: 0, pages: new Set(), zones: new Set(), variants: new Map() }
      stats.count++
      stats.pages.add(page.path)
      stats.zones.add(block.zone)
      const key = [
        `view=${block.view}`,
        block.itemViews.length ? `items=${block.itemViews.join('+')}` : '',
        block.contentView ? `content=${block.contentView}` : '',
        block.snippetKind ? `kind=${block.snippetKind}` : '',
      ].filter(Boolean).join(' ')
      const variant = stats.variants.get(key) ?? { key, count: 0, pages: new Set(), signatures: new Set() }
      variant.count++
      variant.pages.add(page.path)
      variant.signatures.add(block.signature)
      stats.variants.set(key, variant)
      types.set(block.type, stats)
      if (block.contentView) contentViews.set(block.contentView, [...(contentViews.get(block.contentView) ?? []), page.path])
    }
  }
}

await writeFile(paths.inventory, JSON.stringify(layouts))

const sorted = [...types.entries()].sort((a, b) => b[1].count - a[1].count)
const lines: string[] = [
  '# Block inventory – fjord1.no',
  '',
  `Crawled pages: **${pages.length}** (${ok.length} HTTP 200, ${pages.length - ok.length} redirects/errors).`,
  `Distinct Netgen block types: **${types.size}**, variants: **${sorted.reduce((n, [, s]) => n + s.variants.size, 0)}**.`,
  '',
  '## Layouts',
  '',
  '| Layout | Pages |',
  '|---|---|',
  ...[...layoutUsage.entries()].sort((a, b) => b[1] - a[1]).map(([l, n]) => `| ${l} | ${n} |`),
  '',
  '## Content types (full_view)',
  '',
  '| Content view | Pages | Example |',
  '|---|---|---|',
  ...[...contentViews.entries()].sort((a, b) => b[1].length - a[1].length).map(([v, ps]) => `| ${v} | ${ps.length} | ${ps[0]} |`),
  '',
  '## Block types',
  '',
  '| Block | Uses | Pages | Zones | Variants |',
  '|---|---|---|---|---|',
  ...sorted.map(([t, s]) => `| \`${t}\` | ${s.count} | ${s.pages.size} | ${[...s.zones].join(', ')} | ${s.variants.size} |`),
  '',
  '## Variants per block',
  '',
]
for (const [type, stats] of sorted) {
  lines.push(`### \`${type}\``, '', '| Variant | Uses | Pages | DOM signatures | Examples |', '|---|---|---|---|---|')
  for (const v of [...stats.variants.values()].sort((a, b) => b.count - a.count)) {
    lines.push(`| ${v.key} | ${v.count} | ${v.pages.size} | ${v.signatures.size} | ${[...v.pages].slice(0, 3).join('<br>')} |`)
  }
  lines.push('')
}
await writeFile(paths.inventoryReport, lines.join('\n'))
console.log(`analyzed ${ok.length} pages → ${types.size} block types`)
