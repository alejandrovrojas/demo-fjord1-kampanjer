/**
 * Crawled HTML → Sanity documents.
 * Output: data/documents.ndjson (import with `sanity dataset import`), data/transform-report.md
 */
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import * as cheerio from 'cheerio'
import type { CrawledPage } from './crawl.ts'
import { DATA_DIR, RAW_DIR, paths, type Locale } from './lib/config.ts'
import type { NgLayout } from './lib/netgen.ts'
import { PATH_REF_PREFIX, clean, internalPath, newId, newKey, toLink } from './lib/sanity-values.ts'
import { unmapped } from './transformers/blocks.ts'
import { EntityRegistry, type SanityDoc, type TransformContext } from './transformers/context.ts'
import { buildArticle, buildCounty, buildPage, buildRoute, classify, type PageKind } from './transformers/documents.ts'

const pages: CrawledPage[] = JSON.parse(await readFile(paths.pages, 'utf8'))
const layouts: Record<string, NgLayout> = JSON.parse(await readFile(paths.inventory, 'utf8'))
const newsOrder: Record<string, number> = JSON.parse(await readFile(path.join(DATA_DIR, 'news-order.json'), 'utf8'))
const byPath = new Map(pages.map((p) => [p.path, p]))

const load = async (page: CrawledPage) => readFile(path.join(RAW_DIR, `${page.id}.html`), 'utf8')

const entities = new EntityRegistry()
const docs: SanityDoc[] = []
const kinds = new Map<string, PageKind>()
const docByPath = new Map<string, SanityDoc>()
const allNotes: { path: string; note: string }[] = []

// ── 1. Documents per page ────────────────────────────────────────────────────
for (const page of pages.filter((p) => p.status === 200 && !/content\/download\//.test(p.path))) {
  const html = await load(page)
  if (!/<html/i.test(html.slice(0, 2000))) continue
  const layout = layouts[page.path]!
  const kind = classify(page, html, layout)
  kinds.set(page.path, kind)
  if (kind === 'routeTab') continue

  const $ = cheerio.load(html)
  const ctx: TransformContext = { page, locale: page.locale, entities, notes: [] }
  let doc: SanityDoc
  if (kind === 'route') {
    const tabs: Record<string, cheerio.CheerioAPI> = {}
    for (const tab of ['info', 'prices', 'pdf', 'serveringstilbod'] as const) {
      const tabPage = byPath.get(`${page.path}/(page)/${tab}`)
      if (tabPage?.status === 200) tabs[tab] = cheerio.load(await load(tabPage))
      else ctx.notes.push(`Fana «${tab}» manglar i crawl.`)
    }
    doc = buildRoute(page, $, layout, tabs, ctx, entities)
  } else if (kind === 'article') doc = buildArticle(page, $, layout, ctx, newsOrder[page.path])
  else if (kind === 'county') doc = buildCounty(page, $, layout, ctx)
  else doc = buildPage(page, $, layout, ctx)

  docs.push(doc)
  docByPath.set(page.path, doc)
  ctx.notes.forEach((note) => allNotes.push({ path: page.path, note }))
}

// ── 2. Singletons: navigation, footer, settings per locale ───────────────────
const navLink = ($: cheerio.CheerioAPI, a: cheerio.Cheerio<never>) => ({
  label: clean($(a).text()),
  link: toLink($(a).attr('href')),
})

for (const [locale, homePath] of [['nn', '/'], ['en', '/eng']] as [Locale, string][]) {
  const home = byPath.get(homePath)
  if (!home) continue
  const $ = cheerio.load(await load(home))
  const primary = $('.navigation-item > a.nav-link').toArray().map((a) => ({ _type: 'navItem', _key: newKey(), ...navLink($, $(a) as never) }))
  const expanded = $('.submenu__menu .submenu__menu__item').toArray()
    .filter((li) => $(li).find('.menu_level_1').length)
    .map((li) => ({
      _type: 'navItem',
      _key: newKey(),
      ...navLink($, $(li).children('a').first() as never),
      children: $(li).find('.menu_level_1 a').toArray().map((a) => ({ _type: 'navChild', _key: newKey(), ...navLink($, $(a) as never) })),
    }))
  docs.push({ _id: `navigation-${locale}`, _type: 'navigation', language: locale, primary, expanded })

  const footer = $('#main-footer')
  docs.push({
    _id: `footer-${locale}`,
    _type: 'footer',
    language: locale,
    companyInfo: [{
      _type: 'block', _key: newKey(), style: 'normal', markDefs: [],
      children: [{ _type: 'span', _key: newKey(), marks: [], text: clean(footer.find('.footer-info .ezxmltext-field').text()) }],
    }],
    links: footer.find('.footer-info a[href]').toArray().map((a) => ({ _type: 'linkItem', _key: newKey(), label: clean($(a).text()), link: toLink($(a).attr('href')) })),
    social: footer.find('.footer-social a').toArray().map((a) => ({ _type: 'socialLink', _key: newKey(), platform: $(a).attr('class'), url: $(a).attr('href') })),
  })
  docs.push({
    _id: `siteSettings-${locale}`,
    _type: 'siteSettings',
    language: locale,
    siteTitle: 'Fjord1',
    homePage: { _type: 'reference', _ref: `${PATH_REF_PREFIX}${homePath}` },
    defaultSeo: { _type: 'seo', title: clean($('title').text()), description: home.metaDescription },
  })
}

// ── 3. Redirects ─────────────────────────────────────────────────────────────
const redirects = new Map<string, { destination: string; reason: string }>()
for (const page of pages) {
  if (page.status >= 300 && page.status < 400 && page.redirectedTo) {
    const dead = /fartoeya-vaare\/|our-vessels\//.test(page.path) || /about-fjord1\/.+\/.+/.test(page.path)
    const destination = dead ? (page.locale === 'en' ? '/eng/about-fjord1/our-vessels' : '/om-fjord1/fartoeya-vaare') : internalPath(page.redirectedTo) ?? page.redirectedTo
    redirects.set(page.path, { destination, reason: dead ? 'Fartøyside finst ikkje lenger' : 'Omdirigering frå gammal løysing' })
  }
  if (kinds.get(page.path) === 'routeTab') {
    const [base, tab] = page.path.split('/(page)/')
    redirects.set(page.path, { destination: `${base}?fane=${tab}`, reason: 'Rutefane er slått saman med sambandssida' })
  }
}
for (const [source, { destination, reason }] of redirects) {
  if (source === destination) continue
  docs.push({ _id: newId(), _type: 'redirect', source, destination, permanent: true, reason })
}

// ── 4. Translation metadata (hreflang pairs) ─────────────────────────────────
const resolvePath = (p: string): string => {
  let current = internalPath(p) ?? p
  for (let i = 0; i < 5 && redirects.has(current) && !docByPath.has(current); i++) {
    current = (redirects.get(current)!.destination.split('?')[0])!
  }
  return current
}

const groups = new Map<string, Set<SanityDoc>>()
for (const [p, doc] of docByPath) {
  const page = byPath.get(p)!
  for (const alt of Object.values(page.alternates)) {
    const other = docByPath.get(resolvePath(alt))
    if (!other || other === doc || other._type !== doc._type || other.language === doc.language) continue
    const key = [doc._id, other._id].sort().join(':')
    groups.set(key, new Set([doc, other]))
  }
}
const inGroup = new Set<string>()
for (const members of groups.values()) {
  const list = [...members]
  if (list.some((d) => inGroup.has(d._id))) continue
  list.forEach((d) => inGroup.add(d._id))
  docs.push({
    _id: newId(),
    _type: 'translation.metadata',
    schemaTypes: [list[0]!._type],
    translations: list.map((d) => ({
      _key: newKey(),
      _type: 'internationalizedArrayReferenceValue',
      language: d.language,
      value: { _type: 'reference', _ref: d._id, _weak: true },
    })),
  })
}

// ── 5. Entur stop enrichment (from enrich-entur.ts cache) ────────────────────
const enturStops: Record<string, { id: string; lat: number; lng: number } | null> = JSON.parse(
  await readFile(path.join(DATA_DIR, 'entur-stops.json'), 'utf8').catch(() => '{}'),
)
for (const route of docs.filter((d) => d._type === 'route')) {
  const notes = route.migrationNotes as string[]
  for (const stop of [route.from, route.to, ...((route.intermediateStops as unknown[]) ?? [])] as { name?: string; [k: string]: unknown }[]) {
    const hit = stop?.name ? enturStops[stop.name] : undefined
    if (hit) {
      stop.enturStopPlaceId = hit.id
      stop.location = { _type: 'geopoint', lat: hit.lat, lng: hit.lng }
    } else if (stop?.name) notes.push(`Fann ikkje Entur-stopp for «${stop.name}» – legg inn NSR-ID manuelt.`)
  }
}

// ── 6. Entities + reference resolution ───────────────────────────────────────
docs.push(...entities.docs.values())

const norm = (s: string) => s.toLowerCase().replace(/[^a-zæøå0-9]/g, '')
const routesByTitle = new Map(docs.filter((d) => d._type === 'route').map((d) => [`${d.language}:${norm(d.title as string)}`, d._id]))
let unresolvedLinks = 0

function resolve(value: unknown, parentKey?: string): unknown {
  if (Array.isArray(value)) {
    return value
      .map((v) => resolve(v, parentKey))
      .filter((v) => v !== undefined)
      .map((v) => (v && typeof v === 'object' && !Array.isArray(v) && !('_key' in v) ? { _key: newKey(), ...v } : v))
  }
  if (!value || typeof value !== 'object') return value
  const obj = value as Record<string, unknown>

  if (obj._type === 'reference' && typeof obj._ref === 'string') {
    if (obj._ref.startsWith(PATH_REF_PREFIX)) {
      const target = docByPath.get(resolvePath(obj._ref.slice(PATH_REF_PREFIX.length)))
      return target ? { ...obj, _ref: target._id } : undefined
    }
    if (obj._ref.startsWith('__routeByTitle:')) {
      const [, locale, title] = obj._ref.split(':')
      const id = routesByTitle.get(`${locale}:${norm(title!)}`)
      return id ? { ...obj, _ref: id } : undefined
    }
  }

  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) {
    const r = resolve(v, k)
    if (r !== undefined) out[k] = r
  }
  // Internal link whose target doesn't exist in the new site → keep as absolute external link
  if (out._type === 'link' && out.linkType === 'internal' && !out.internal) {
    const original = (obj.internal as { _ref?: string } | undefined)?._ref?.slice(PATH_REF_PREFIX.length)
    unresolvedLinks++
    return { ...out, linkType: 'external', href: `https://www.fjord1.no${original ?? '/'}` }
  }
  return out
}

const finalDocs = docs.map((d) => resolve(d) as SanityDoc)
await writeFile(paths.documents, finalDocs.map((d) => JSON.stringify(d)).join('\n') + '\n')

// ── 7. Report ────────────────────────────────────────────────────────────────
const count = (type: string) => finalDocs.filter((d) => d._type === type).length
const byLang = (type: string) => ['nn', 'en'].map((l) => `${l}: ${finalDocs.filter((d) => d._type === type && d.language === l).length}`).join(', ')
const missing = [...docByPath.values()].filter((d) => !inGroup.has(d._id))
const blockCounts = new Map<string, number>()
const countBlocks = (v: unknown) => {
  if (Array.isArray(v)) v.forEach(countBlocks)
  else if (v && typeof v === 'object') {
    const t = (v as { _type?: string })._type
    if (t && /Block$|^(departures|routeSearch|routeOverview|trafficMessages|ticketPrices|servingInfo|mapBlock|vesselList|articleList|contentSearch|formBlock|jobListings|cardGrid|linkList|factBox|importantMessage|keyFigures|personList|htmlEmbed|table)$/.test(t)) {
      blockCounts.set(t, (blockCounts.get(t) ?? 0) + 1)
    }
    Object.values(v).forEach(countBlocks)
  }
}
finalDocs.forEach((d) => countBlocks(d.pageBuilder))

const report = [
  '# Transform report',
  '',
  `Documents: **${finalDocs.length}**`,
  '',
  '| Type | Count | Per language |',
  '|---|---|---|',
  ...['page', 'article', 'route', 'county', 'vessel', 'tariffZone', 'faqItem', 'person', 'trafficMessage', 'redirect', 'translation.metadata', 'navigation', 'footer', 'siteSettings']
    .map((t) => `| ${t} | ${count(t)} | ${['page', 'article', 'route', 'county', 'faqItem', 'person', 'trafficMessage'].includes(t) ? byLang(t) : ''} |`),
  '',
  `Unmapped Netgen block types: **${unmapped.size}** ${[...unmapped].map(([t, n]) => `\`${t}\` (${n})`).join(', ')}`,
  `Internal links pointing to pages that no longer exist (kept as absolute URLs): **${unresolvedLinks}**`,
  `Documents without a translation: **${missing.length}** (see missing-translations.md)`,
  '',
  '## Page-builder blocks created',
  '',
  '| Block | Count |',
  '|---|---|',
  ...[...blockCounts].sort((a, b) => b[1] - a[1]).map(([t, n]) => `| ${t} | ${n} |`),
  '',
  '## Manual follow-up notes',
  '',
  ...Object.entries(allNotes.reduce<Record<string, number>>((acc, n) => ({ ...acc, [n.note]: (acc[n.note] ?? 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1]).map(([note, n]) => `- ${note} (${n})`),
].join('\n')
await writeFile(paths.transformReport, report)
await writeFile(paths.missingTranslations, ['# Documents without a translation', '', ...missing.map((d) => `- [${d.language}] \`${d._type}\` ${(d.slug as { current: string }).current}`)].join('\n'))
console.log(report.split('\n').slice(0, 24).join('\n'))
