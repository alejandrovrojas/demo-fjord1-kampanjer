/** Page classification + document builders (page, article, route, county). */
import * as cheerio from 'cheerio'
import type { CrawledPage } from '../crawl.ts'
import type { NgBlock, NgLayout } from '../lib/netgen.ts'
import { htmlToPortableText, splitEmbeds, toSimple } from '../lib/portable-text.ts'
import { clean, newId, newKey, pathRef, toFigure, toLink } from '../lib/sanity-values.ts'
import { transformBlock, transformZones, type PBBlock } from './blocks.ts'
import type { EntityRegistry, SanityDoc, TransformContext } from './context.ts'

export type PageKind = 'route' | 'routeTab' | 'county' | 'article' | 'page'

const ROUTE_SECTION = /^(\/eng\/routes-and-timetables|\/ruteoversikt)\/.+/

export function classify(page: CrawledPage, html: string, layout: NgLayout): PageKind {
  if (page.path.includes('/(page)/')) return 'routeTab'
  if (html.includes('id="ferry-connection-selector"')) return 'route'
  if (ROUTE_SECTION.test(page.path)) return 'county'
  const fullView = Object.values(layout.zones).flat().find((b) => b.type === 'full_view' && b.contentView)
  if (fullView?.contentView === 'ng-article') return 'article'
  return 'page'
}

const pt = (html: string | null | undefined) => toSimple(htmlToPortableText(html ?? ''))

/** Heading text without embedded UI (e.g. the «Liste / Kart» button group inside county h1s). */
function headingText(el: cheerio.Cheerio<never>): string {
  const clone = el.clone()
  clone.find('.btn-group, .btn, button, svg, .sr-only').remove()
  return clean(clone.text())
}

/** Best title: cleaned h1, else <title> without the site suffix. */
function fallbackTitle($: cheerio.CheerioAPI, page: CrawledPage) {
  return headingText($('h1').first() as never) || clean($('title').text()).replace(/\s*[-|]\s*Fjord1$/i, '') || page.title
}

function baseFields(page: CrawledPage, notes: string[]) {
  return {
    language: page.locale,
    slug: { _type: 'slug', current: page.path },
    legacyUrl: page.url,
    seo: {
      _type: 'seo',
      ...(page.metaDescription ? { description: page.metaDescription } : {}),
      ...(page.ogImage ? { image: toFigure(page.ogImage) } : {}),
    },
    migrationNotes: notes,
  }
}

function parentRef(page: CrawledPage) {
  const segments = page.path.split('/').filter(Boolean)
  if (segments.length <= (page.locale === 'en' ? 2 : 1)) return undefined
  return pathRef('/' + segments.slice(0, -1).join('/'))
}

/** Landing-page `full_view`: title/lead become document fields; any remaining body becomes rich text. */
function landingBody(block: NgBlock): PBBlock[] {
  const $ = cheerio.load(block.html ?? '', null, false)
  const view = $('.view-type-full').first()
  view.find('.page-title, .page-lead, h1').remove()
  const body = view.find('.ezxmltext-field').toArray().map((el) => $(el).html() ?? '').join('')
  const { text, embeds } = splitEmbeds(htmlToPortableText(body))
  const blocks: PBBlock[] = text.length ? [{ _type: 'richTextBlock', _key: newKey(), content: text }] : []
  const files = view.find('a.ezbinaryfile-field, .view-type-embed a[href]').toArray().map((a) => ({
    _type: 'downloadItem', _key: newKey(), title: clean($(a).text()), legacyUrl: toLink($(a).attr('href'))?.legacyFileUrl,
  }))
  if (files.length) blocks.push({ _type: 'downloadsBlock', _key: newKey(), files })
  for (const html of embeds) blocks.push({ _type: 'htmlEmbed', _key: newKey(), html, needsReview: true, label: 'Innbygging' })
  return blocks
}

function zonesExceptFullView(layout: NgLayout, ctx: TransformContext, onFullView: (b: NgBlock) => PBBlock[]) {
  const out: PBBlock[] = []
  for (const zone of ['post_header', 'main', 'pre_footer']) {
    for (const block of layout.zones[zone] ?? []) {
      out.push(...(block.type === 'full_view' ? onFullView(block) : transformBlock(block, ctx)))
    }
  }
  return out
}

export function buildPage(page: CrawledPage, $: cheerio.CheerioAPI, layout: NgLayout, ctx: TransformContext): SanityDoc {
  const header = $('.zone-post_header .view-type-full, .zone-main .view-type-full').first()
  const heroImg = $('.zone-post_header .view-type-full img').not('[src*="/bundles/"]').first()
  return {
    _id: newId(),
    _type: 'page',
    ...baseFields(page, ctx.notes),
    title: headingText(header.find('.page-title').first() as never) || fallbackTitle($, page),
    lead: pt(header.find('.page-lead').html()),
    heroImage: toFigure(heroImg.attr('src'), heroImg.attr('alt')),
    parent: parentRef(page),
    pageBuilder: zonesExceptFullView(layout, ctx, landingBody),
  }
}

export function buildArticle(page: CrawledPage, $: cheerio.CheerioAPI, layout: NgLayout, ctx: TransformContext, sortOrder?: number): SanityDoc {
  const view = $('.zone-main .view-type-full').first()
  const img = view.find('.article-image img').first()
  const { text, embeds } = splitEmbeds(htmlToPortableText(view.find('.article-body .ezxmltext-field').first().html() ?? ''))
  const extra = zonesExceptFullView(layout, ctx, () => [])
  const embedBlocks = embeds.map((html) => {
    const yt = html.match(/(?:youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/)([\w-]{11})/)
    return yt
      ? { _type: 'videoBlock', _key: newKey(), provider: 'youtube', youtubeUrl: `https://www.youtube.com/watch?v=${yt[1]}` }
      : { _type: 'htmlEmbed', _key: newKey(), html, needsReview: true, label: 'Innbygging i artikkel' }
  })
  if (sortOrder === undefined) ctx.notes.push('Artikkelen var ikkje i nyheitslista – sjekk om han skal vere publisert.')
  ctx.notes.push('Publiseringsdato manglar i gammal løysing – set dato manuelt ved behov.')
  return {
    _id: newId(),
    _type: 'article',
    ...baseFields(page, ctx.notes),
    title: clean(view.find('.article-title').first().text()) || page.title,
    lead: pt(view.find('.article-intro').html()),
    mainImage: toFigure(img.attr('src'), img.attr('alt')),
    body: text,
    ...(sortOrder !== undefined ? { legacySortOrder: sortOrder } : {}),
    pageBuilder: [...embedBlocks, ...extra],
  }
}

export function buildCounty(page: CrawledPage, $: cheerio.CheerioAPI, layout: NgLayout, ctx: TransformContext): SanityDoc {
  const view = $('.view-type-full').first()
  const pageBuilder = zonesExceptFullView(layout, ctx, landingBody)
  // County pages list their routes via a Netgen list – replace with the dynamic route overview
  const withoutRouteCards = pageBuilder.filter((b) => b._type !== 'cardGrid')
  return {
    _id: newId(),
    _type: 'county',
    ...baseFields(page, ctx.notes),
    title: headingText(view.find('.page-title, h1').first() as never) || fallbackTitle($, page),
    status: /Gamle-fylker/.test(page.path) ? 'historic' : 'current',
    lead: pt(view.find('.page-lead').html()),
    pageBuilder: [{ _type: 'routeOverview', _key: newKey() }, ...withoutRouteCards],
  }
}

const AMENITIES: [RegExp, string][] = [
  [/sjølvbetent|self-service/i, 'selfServiceKiosk'],
  [/automat|vending/i, 'vendingMachine'],
  [/kiosk/i, 'kiosk'],
]

type RouteTabs = { info?: cheerio.CheerioAPI; prices?: cheerio.CheerioAPI; pdf?: cheerio.CheerioAPI; serveringstilbod?: cheerio.CheerioAPI }

export function buildRoute(
  page: CrawledPage,
  $: cheerio.CheerioAPI,
  layout: NgLayout,
  tabs: RouteTabs,
  ctx: TransformContext,
  entities: EntityRegistry,
): SanityDoc {
  const title = headingText($('.zone-main h1.page-title').first() as never) || fallbackTitle($, page)
  const stopNames = title.split(/\s+[-–]\s+|\s*-\s*/).map(clean).filter(Boolean)
  const tabHref = $('.component-tab-panel__tab').first().attr('href') ?? ''
  const query = new URL(tabHref || 'https://x', 'https://www.fjord1.no').searchParams
  const stop = (name: string | undefined, legacyStopId?: string | null) =>
    name ? { name, ...(legacyStopId ? { legacyStopId } : {}) } : undefined

  // Generell informasjon
  const info = tabs.info
  const operator = clean(info?.('.attr-operator').first().text()) || undefined
  const generalInfo = pt(info?.('.attr-general_info .eztext-field, .attr-general_info').first().html())

  // Billettprisar → shared tariff zone document
  const p = tabs.prices ?? $
  const zoneTag = p('.component-tag').toArray().map((t) => clean(p(t).text()))
  const zone = Number(zoneTag.find((t) => /takstsone|tariff zone|zone/i.test(t))?.match(/\d+/)?.[0] ?? NaN)
  const prices = p('.component-list__items__rate-item').toArray().flatMap((row) => {
    const m = clean(p(row).text()).match(/^(.*?)\s+(\d[\d ]*)\s*kr$/i)
    return m ? [{ category: m[1]!, amount: Number(m[2]!.replace(/\s/g, '')) }] : []
  })
  const tariffZone = Number.isFinite(zone) ? entities.tariffZone(zone, prices) : undefined
  if (!tariffZone && prices.length) ctx.notes.push('Prisar funne men inga takstsone – sjekk manuelt.')

  // Rutetider i PDF
  const timetables = (tabs.pdf?.('.routes-pdf-download').toArray() ?? []).map((a) => ({
    _type: 'timetable', _key: newKey(), title: clean(tabs.pdf!(a).text()), legacyUrl: toLink(tabs.pdf!(a).attr('href'))?.legacyFileUrl,
  }))

  // Serveringstilbod → vessels with amenities
  const s = tabs.serveringstilbod
  const vessels = (s?.('.view-type-listitem.ferry').toArray() ?? []).map((el) => {
    const row = s!(el).closest('.list-item')
    const name = clean(s!(el).attr('data-title') ?? s!(el).find('a[data-lightbox]').attr('data-title') ?? row.find('.ezstring-field').first().text()) ||
      clean(row.text()).split(' ')[0]!
    const amenities = row.find('span[title]').toArray()
      .filter((sp) => s!(sp).text().includes('✓'))
      .map((sp) => clean(s!(sp).prev('h4').text()) || clean(s!(sp).attr('title')))
      .map((label) => AMENITIES.find(([re]) => re.test(label))?.[1])
      .filter((a): a is string => !!a)
    const imgHref = s!(el).find('a[data-lightbox]').attr('href')
    return entities.vessel(name, { image: toFigure(imgHref, name), amenities: [...new Set(amenities)] })
  })

  const extra = zonesExceptFullView(layout, ctx, () => [])
  return {
    _id: newId(),
    _type: 'route',
    ...baseFields(page, ctx.notes),
    title,
    county: pathRef(page.path.split('/').slice(0, -1).join('/')),
    from: stop(stopNames[0], query.get('from')),
    to: stop(stopNames.at(-1), query.get('to')),
    intermediateStops: stopNames.slice(1, -1).map((name) => ({ _type: 'stop', _key: newKey(), name })),
    operator,
    generalInfo,
    tariffZone,
    vessels,
    timetables,
    // Departures, prices, info, PDF and serving are rendered by the route template from the fields above.
    pageBuilder: extra,
  }
}
