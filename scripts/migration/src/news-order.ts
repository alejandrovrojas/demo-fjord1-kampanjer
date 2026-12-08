/**
 * Old articles have no visible publish date. Record their position in the news listings
 * (newest first) so the new site can keep the same order. Output: data/news-order.json
 */
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import * as cheerio from 'cheerio'
import { DATA_DIR, ORIGIN, USER_AGENT } from './lib/config.ts'
import { internalPath } from './lib/sanity-values.ts'

const get = async (url: string) => {
  const res = await fetch(url, { headers: { 'user-agent': USER_AGENT } })
  await new Promise((r) => setTimeout(r, 300))
  return cheerio.load(await res.text())
}

const order: Record<string, number> = {}
for (const listPath of ['/aktuelt', '/eng/news']) {
  const $ = await get(ORIGIN + listPath)
  const collection = $('.ajax-collection[data-base-url]').first()
  const baseUrl = collection.attr('data-base-url')
  const total = Number($('[data-total-pages]').first().attr('data-total-pages') ?? 1)
  let position = 0
  const collect = ($p: cheerio.CheerioAPI) =>
    $p('[class*="view-type-"] h2.title a[href], [class*="view-type-"] .title a[href]').each((_, a) => {
      const p = internalPath($p(a).attr('href') ?? '')
      if (p && !(p in order)) order[p] = position++
    })
  collect($)
  for (let page = 2; baseUrl && page <= total; page++) collect(await get(new URL(`${baseUrl}&page=${page}`, ORIGIN).href))
  console.log(`${listPath}: ${position} articles`)
}
await writeFile(path.join(DATA_DIR, 'news-order.json'), JSON.stringify(order, null, 2))
