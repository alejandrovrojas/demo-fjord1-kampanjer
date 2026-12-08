/**
 * Crawls fjord1.no: sitemap URLs + BFS over internal links + Netgen ajax collections (news pagination).
 * Output: data/raw/<id>.html, data/pages.json, data/assets.json
 */
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import * as cheerio from 'cheerio'
import pLimit from 'p-limit'
import { ORIGIN, RAW_DIR, USER_AGENT, localeFromPath, paths, type Locale } from './lib/config.ts'
import { loadRobots } from './lib/robots.ts'

export type CrawledPage = {
  id: string
  url: string
  path: string
  status: number
  redirectedTo?: string
  locale: Locale
  title: string
  metaDescription?: string
  ogImage?: string
  canonical?: string
  alternates: Record<string, string>
  breadcrumb: { title: string; path: string }[]
  source: 'sitemap' | 'link' | 'collection'
}

export type AssetRef = { url: string; kind: 'image' | 'file' | 'youtube'; pages: string[] }

const MAX_PAGES = 4000
const CONCURRENCY = 2
const DELAY_MS = 300

const isAllowed = await loadRobots()
const limit = pLimit(CONCURRENCY)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const pages = new Map<string, CrawledPage>()
const assets = new Map<string, AssetRef>()
const queued = new Set<string>()
const queue: { path: string; source: CrawledPage['source'] }[] = []

function normalize(href: string, base = ORIGIN): string | null {
  try {
    const u = new URL(href, base)
    if (!/^(www\.)?fjord1\.no$/.test(u.hostname)) return null
    if (!/^https?:$/.test(u.protocol)) return null
    let p = decodeURI(u.pathname).replace(/\/+$/, '') || '/'
    if (/\.(jpe?g|png|gif|svg|webp|pdf|docx?|xlsx?|pptx?|zip|mp4|css|js|ico|xml|json)$/i.test(p)) return null
    if (/(^|\/)content\/download\//.test(p) || p.startsWith('/nglayouts') || p.startsWith('/var/')) return null
    if (!isAllowed(p)) return null
    return p
  } catch {
    return null
  }
}

function enqueue(p: string | null, source: CrawledPage['source']) {
  if (!p || queued.has(p) || queued.size >= MAX_PAGES) return
  queued.add(p)
  queue.push({ path: p, source })
}

function addAsset(url: string, kind: AssetRef['kind'], page: string) {
  const entry = assets.get(url) ?? { url, kind, pages: [] }
  if (!entry.pages.includes(page)) entry.pages.push(page)
  assets.set(url, entry)
}

async function get(url: string, redirect: RequestRedirect = 'follow') {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': USER_AGENT }, redirect })
      await sleep(DELAY_MS)
      return res
    } catch (err) {
      if (attempt === 3) throw err
      await sleep(1000 * attempt)
    }
  }
  throw new Error('unreachable')
}

async function sitemapUrls(): Promise<string[]> {
  const index = await (await get(`${ORIGIN}/sitemaps/index`)).text()
  const maps = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!)
  const urls = new Set<string>()
  for (const map of maps) {
    const xml = await (await get(map)).text()
    for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) urls.add(m[1]!)
  }
  return [...urls]
}

/** Netgen Layouts ajax collections (e.g. news list with "load more"). */
async function expandCollections($: cheerio.CheerioAPI) {
  const collections = $('.ajax-collection[data-base-url]').toArray()
  for (const el of collections) {
    const baseUrl = $(el).attr('data-base-url')!
    const totalPages = Number($(el).closest('[data-total-pages]').attr('data-total-pages') ??
      $(el).find('[data-total-pages]').attr('data-total-pages') ??
      $.root().find('[data-total-pages]').first().attr('data-total-pages') ?? 1)
    for (let page = 2; page <= Math.min(totalPages, 100); page++) {
      const html = await (await get(new URL(`${baseUrl}&page=${page}`, ORIGIN).href)).text()
      const $c = cheerio.load(html)
      $c('a[href]').each((_, a) => enqueue(normalize($c(a).attr('href')!), 'collection'))
    }
  }
}

function extract($: cheerio.CheerioAPI, p: string) {
  const alternates: Record<string, string> = {}
  $('link[rel="alternate"][hreflang]').each((_, el) => {
    const href = $(el).attr('href')
    const lang = $(el).attr('hreflang')
    const n = href ? normalize(href) : null
    if (lang && n) alternates[lang] = n
  })
  // Fallback: the header language switcher points at the counterpart page
  const switcher = $('.language-selector a[href]').first().attr('href')
  const switched = switcher ? normalize(switcher) : null
  if (switched && switched !== p && Object.keys(alternates).length === 0) {
    alternates[localeFromPath(switched) === 'en' ? 'en-gb' : 'no-no'] = switched
  }

  const breadcrumb: CrawledPage['breadcrumb'] = []
  $('.breadcrumb a, nav[aria-label*="read" i] a, .breadcrumbs a').each((_, a) => {
    const bp = normalize($(a).attr('href') ?? '')
    if (bp) breadcrumb.push({ title: $(a).text().trim(), path: bp })
  })

  return {
    title: ($('h1').first().text().trim() || $('title').text().trim()).replace(/\s+/g, ' '),
    metaDescription: $('meta[name="description"]').attr('content')?.trim() || undefined,
    ogImage: $('meta[property="og:image"]').attr('content') || undefined,
    canonical: $('link[rel="canonical"]').attr('href') || undefined,
    alternates,
    breadcrumb,
  }
}

async function crawlOne(p: string, source: CrawledPage['source']) {
  const url = ORIGIN + (p === '/' ? '/' : encodeURI(p))
  const head = await get(url, 'manual')
  const id = createHash('sha1').update(p).digest('hex').slice(0, 12)

  if (head.status >= 300 && head.status < 400) {
    const location = head.headers.get('location') ?? ''
    const target = normalize(location, url)
    pages.set(p, {
      id, url, path: p, status: head.status, redirectedTo: target ?? location,
      locale: localeFromPath(p), title: '', alternates: {}, breadcrumb: [], source,
    })
    enqueue(target, 'link')
    return
  }

  if (!(head.headers.get('content-type') ?? '').includes('text/html')) {
    addAsset(url, 'file', p)
    return
  }
  const html = await head.text()
  await writeFile(path.join(RAW_DIR, `${id}.html`), html)
  const $ = cheerio.load(html)

  pages.set(p, { id, url, path: p, status: head.status, locale: localeFromPath(p), source, ...extract($, p) })
  if (head.status !== 200) return

  $('a[href]').each((_, a) => {
    const href = $(a).attr('href')!
    if (/\/content\/download\/|\.(pdf|docx?|xlsx?|pptx?)(\?|$)/i.test(href)) {
      addAsset(new URL(href, url).href, 'file', p)
    }
    enqueue(normalize(href, url), 'link')
  })
  $('img[src], source[srcset], [data-src], [style*="cloudinary"]').each((_, el) => {
    const $el = $(el)
    const candidates = [$el.attr('src'), $el.attr('data-src'), $el.attr('srcset'), $el.attr('style')]
    for (const c of candidates) {
      for (const m of (c ?? '').matchAll(/https?:\/\/res-\d\.cloudinary\.com\/[^\s"')]+/g)) addAsset(m[0], 'image', p)
    }
  })
  for (const m of html.matchAll(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{11})/g)) {
    addAsset(`https://www.youtube.com/watch?v=${m[1]}`, 'youtube', p)
  }
  await expandCollections($)
}

async function main() {
  await mkdir(RAW_DIR, { recursive: true })
  const seeds = await sitemapUrls()
  console.log(`sitemap: ${seeds.length} urls`)
  seeds.forEach((u) => enqueue(normalize(u), 'sitemap'))
  enqueue('/', 'link')

  let done = 0
  while (queue.length) {
    const batch = queue.splice(0, queue.length)
    await Promise.all(
      batch.map((item) =>
        limit(async () => {
          try {
            await crawlOne(item.path, item.source)
          } catch (err) {
            console.error(`✗ ${item.path}: ${(err as Error).message}`)
          }
          if (++done % 25 === 0) console.log(`… ${done} crawled, ${queue.length} queued`)
        }),
      ),
    )
  }

  const list = [...pages.values()].sort((a, b) => a.path.localeCompare(b.path))
  await writeFile(paths.pages, JSON.stringify(list, null, 2))
  await writeFile(paths.assets, JSON.stringify([...assets.values()], null, 2))
  const ok = list.filter((p) => p.status === 200)
  console.log(`done: ${list.length} urls (${ok.length} ok, ${list.length - ok.length} redirect/error), ${assets.size} assets`)
}

await main()
