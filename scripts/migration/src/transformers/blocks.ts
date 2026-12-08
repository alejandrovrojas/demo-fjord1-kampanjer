/**
 * One transformer per Netgen block type → zero or more Sanity page-builder blocks.
 * Unknown types are reported (never silently dropped).
 */
import * as cheerio from 'cheerio'
import type { NgBlock } from '../lib/netgen.ts'
import { htmlToPortableText, splitEmbeds, toSimple } from '../lib/portable-text.ts'
import { clean, newKey, textToBlocks, toFigure, toLink } from '../lib/sanity-values.ts'
import type { TransformContext } from './context.ts'

export type PBBlock = { _type: string; _key: string; [key: string]: unknown }
type Transformer = (block: NgBlock, ctx: TransformContext) => PBBlock[]

const b = (type: string, fields: Record<string, unknown>): PBBlock => ({ _type: type, _key: newKey(), ...fields })
const $of = (block: NgBlock) => cheerio.load(block.html ?? '', null, false)
const theme = (block: NgBlock) => (block.bg && ['light_blue', 'yellow', 'dark_blue'].includes(block.bg) ? block.bg : 'default')

function embedBlocks(embeds: string[]): PBBlock[] {
  return embeds.map((html) => {
    const yt = html.match(/(?:youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/)([\w-]{11})/)
    return yt
      ? b('videoBlock', { provider: 'youtube', youtubeUrl: `https://www.youtube.com/watch?v=${yt[1]}` })
      : b('htmlEmbed', { html, needsReview: true, label: 'Innbygging frå gammal side' })
  })
}

/** Rich text + any iframes it contained. */
function richText(html: string | undefined): PBBlock[] {
  const { text, embeds } = splitEmbeds(htmlToPortableText(html))
  return [...(text.length ? [b('richTextBlock', { content: text })] : []), ...embedBlocks(embeds)]
}

type ListItem = { title: string; text?: unknown[]; image?: ReturnType<typeof toFigure>; link?: ReturnType<typeof toLink> }

function parseListItems($: cheerio.CheerioAPI): ListItem[] {
  return $('[class*="view-type-"]')
    .filter((_, el) => !$(el).parents('[class*="view-type-"]').length)
    .toArray()
    .map((el) => {
      const $el = $(el)
      const a = $el.find('a[href]').first()
      const img = $el.find('img').first()
      const title = clean($el.find('.title, h2, h3, h4, .person-name').first().text()) || clean(a.attr('aria-label')) || clean(img.attr('alt'))
      const textHtml = $el.find('.intro .ezxmltext-field, .short .ezxmltext-field, .intro, .short').first().html() ?? undefined
      const text = textHtml ? toSimple(htmlToPortableText(textHtml)) : undefined
      return {
        title,
        text: text?.length ? text : undefined,
        image: toFigure(img.attr('src'), img.attr('alt')),
        link: toLink(a.attr('href'), a.attr('target')),
      }
    })
    .filter((i) => i.title)
}

function listTransformer(block: NgBlock, ctx: TransformContext): PBBlock[] {
  const $ = $of(block)
  const views = block.itemViews

  if ($('.ajax-collection').length || isNewsList($)) {
    return [b('articleList', { heading: clean($('h2').filter((_, h) => !$(h).closest('[class*="view-type-"]').length).first().text()) || undefined, limit: 9, showLoadMore: !!$('.ajax-collection').length })]
  }
  if (views.includes('remote-media') && views.length === 1) {
    return $('img').toArray().map((img) => b('imageBlock', { image: toFigure($(img).attr('src'), $(img).attr('alt')), size: block.view === 'list' ? 'icon' : 'content' }))
  }
  if (views.includes('banner')) {
    return parseListItems($).map((item) => b('bannerBlock', { ...item, imagePosition: 'left' }))
  }
  if (views.includes('circle_green')) {
    const figures = $('.view-type-circle_green').toArray().map((el) => ({
      _type: 'keyFigure',
      _key: newKey(),
      value: clean($(el).find('.intro').text()),
      label: clean($(el).find('h3').text()),
    }))
    return [b('keyFigures', { figures, theme: theme(block) })]
  }
  if (views.includes('business_card')) {
    const people = $('.view-type-business_card').toArray().map((el) => {
      const $p = $(el)
      const img = $p.find('img').first()
      const email = $p.find('a[href^="mailto:"]').attr('href')?.replace(/^mailto:/, '')
      const phone = $p.find('a[href^="tel:"]').attr('href')?.replace(/^tel:/, '')
      const data = $p.find('.person-data').clone()
      data.find('.person-name, a').remove()
      return ctx.entities.person(ctx.locale, clean($p.find('.person-name').text()), {
        role: clean(data.text()) || undefined,
        email, phone,
        image: toFigure(img.attr('src'), img.attr('alt')),
      })
    })
    return [b('personList', { people })]
  }
  if (views.includes('embed')) {
    const files = $('.view-type-embed a[href]').toArray().map((a) => ({
      _type: 'downloadItem', _key: newKey(), title: clean($(a).text()), legacyUrl: toLink($(a).attr('href'))?.legacyFileUrl,
    }))
    const rest = views.filter((v) => v !== 'embed').length ? cards(block, $) : []
    return [...(files.length ? [b('downloadsBlock', { files })] : []), ...rest]
  }
  return cards(block, $)
}

function isNewsList($: cheerio.CheerioAPI) {
  const hrefs = $('[class*="view-type-"] a[href]').toArray().map((a) => $(a).attr('href') ?? '')
  return hrefs.length >= 3 && hrefs.every((h) => /\/(aktuelt|eng\/news)\//.test(h))
}

function cards(block: NgBlock, $: cheerio.CheerioAPI): PBBlock[] {
  const items = parseListItems($)
  if (!items.length) return []
  const variant = block.itemViews.some((v) => v.includes('border')) ? 'bordered' : block.itemViews.includes('icon') ? 'text' : 'standard'
  const colClass = $('[class*="col-lg-"]').first().attr('class')?.match(/col-lg-(\d+)/)?.[1]
  const columns = colClass ? Math.max(2, Math.min(4, Math.round(12 / Number(colClass)))) : 3
  return [b('cardGrid', {
    heading: clean($('h2').not('.title').filter((_, h) => !$(h).closest('[class*="view-type-"]').length).first().text()) || undefined,
    columns,
    variant,
    cards: items.map((i) => ({ _type: 'card', _key: newKey(), ...i })),
  })]
}

function faqTransformer(block: NgBlock, ctx: TransformContext): PBBlock[] {
  const $ = $of(block)
  const items = $('.faq_item, .component-accordion-item').toArray().map((el) => {
    const q = clean($(el).find('.component-accordion-item__header').text())
    const answer = htmlToPortableText($(el).find('.component-accordion-item__content').html() ?? '')
    return ctx.entities.faqItem(ctx.locale, q, answer)
  })
  return items.length ? [b('faqBlock', { heading: clean($('h2').first().text()) || undefined, items })] : []
}

function sectionTransformer(block: NgBlock, ctx: TransformContext): PBBlock[] {
  const slots = block.type === 'three_columns' ? 3 : 1
  const columns = Array.from({ length: slots }, (_, slot) => ({
    _type: 'sectionColumn',
    _key: newKey(),
    content: block.children
      .filter((c) => (slots === 1 ? true : (c.slot ?? 0) === slot))
      .flatMap((c) => transformBlock(c, ctx))
      // Sections cannot nest – flatten inner sections into the column
      .flatMap((c) => (c._type === 'sectionBlock' ? ((c.columns as { content: PBBlock[] }[]).flatMap((col) => col.content)) : [c])),
  })).filter((c) => c.content.length)
  if (!columns.length) return []
  // A plain unthemed single column adds nothing – unwrap it
  if (slots === 1 && theme(block) === 'default') return columns[0]!.content
  return [b('sectionBlock', { theme: theme(block), layout: slots === 3 ? 'three' : 'one', columns })]
}

const transformers: Record<string, Transformer> = {
  // Layout chrome handled by the Next.js layout (header/footer/back link)
  twig_block: (block) => (block.itemViews.includes('embed') ? richText(block.html) : []),
  back_button: () => [],
  full_view: () => [], // page body – handled by the document transformer

  html_snippet: (block, ctx) => {
    if (block.snippetKind === 'spacer') return []
    ctx.notes.push('HTML-snippet importert som htmlEmbed – bør erstattast med ein ekte blokk.')
    const html = $of(block)('.inner-container').html() ?? block.html ?? ''
    return embedBlocks([html.trim()]).map((e) => (e._type === 'htmlEmbed' ? { ...e, label: 'HTML-snippet' } : e))
  },
  title: (block) => {
    const $ = $of(block)
    const heading = clean($('h1, h2, h3, h4').first().text()) || clean($.root().text())
    return heading ? [b('headingBlock', { heading })] : []
  },
  rich_text: (block) => richText($of(block)('.inner-container').html() ?? block.html),
  text: (block) => {
    const html = $of(block)('.inner-container').html() ?? block.html
    return richText(html)
  },
  column: sectionTransformer,
  three_columns: sectionTransformer,
  list: listTransformer,
  faq: faqTransformer,
  gallery: (block) => {
    const $ = $of(block)
    const images = $('img').toArray().map((img) => toFigure($(img).attr('data-src') ?? $(img).attr('src'), $(img).attr('alt'), true)).filter(Boolean)
    return images.length ? [b('galleryBlock', { display: 'slider', images })] : []
  },
  external_video: (block) => {
    const html = block.html ?? ''
    const yt = html.match(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{11})/)
    const heading = clean($of(block)('h2, h3').first().text()) || undefined
    return yt ? [b('videoBlock', { heading, provider: 'youtube', youtubeUrl: `https://www.youtube.com/watch?v=${yt[1]}` })] : embedBlocks([html])
  },
  urgent_message: (block) => {
    const $ = $of(block)
    return [b('importantMessage', {
      heading: clean($('h2, h3, .fjord1-alert__header').first().text()) || undefined,
      content: textToBlocks($('.fjord1-alert__content, p').first().text()),
      severity: 'warning',
      link: toLink($('a[href]').first().attr('href')),
    })]
  },
  // Integrations
  route_search: () => [b('routeSearch', {})],
  route_overview: () => [b('routeOverview', {})],
  trafficmessages: (block, ctx) => {
    const $ = $of(block)
    $('.traffic-message').each((_, el) => {
      const title = clean($(el).find('.fjord1-alert__header').text())
      const message = clean($(el).find('.fjord1-alert__content').text())
      const stamp = clean($(el).find('.fjord1-alert__footer').text()).match(/(\d{2})\.(\d{2})\.(\d{4}), kl\. (\d{2}):(\d{2})/)
      const publishedAt = stamp ? `${stamp[3]}-${stamp[2]}-${stamp[1]}T${stamp[4]}:${stamp[5]}:00+02:00` : undefined
      if (title && message) ctx.entities.trafficMessage(ctx.locale, title, message, publishedAt)
    })
    return [b('trafficMessages', { heading: clean($('h2').first().text()) || undefined, scope: 'all' })]
  },
  ferries: (block, ctx) => {
    const $ = $of(block)
    $('.view-type-listitem.ferry').each((_, el) => {
      const cells = $(el).find('.component-list__items__data').toArray().map((c) => clean($(c).text())).filter(Boolean)
      const name = clean($(el).find('.ezstring-field').first().text())
      const imgLink = $(el).find('a[data-lightbox]').attr('href')
      if (name) ctx.entities.vessel(name, { image: toFigure(imgLink, name), legacySpecs: cells.slice(1) })
    })
    return [b('vesselList', {})]
  },
  content_search: () => [b('contentSearch', {})],
  rss_feed: (block, ctx) => {
    ctx.notes.push('Ledige stillingar: set Webcruiter RSS-URL i blokka.')
    return [b('jobListings', {
      heading: clean($of(block)('h2').first().text()) || undefined,
      feedUrl: 'https://21770000.webcruiter.no/main/recruit/public/rss',
      filter: clean(ctx.page.title.split(/[-–]/)[0]) || undefined,
    })]
  },
  freshservice_ticket_form: () => [b('formBlock', { formType: 'feedback' })],
  freshservice_passenger_group_registration_form: () => [b('formBlock', { formType: 'groupRegistration' })],
  freshservice_sponsor_application_form: () => [b('formBlock', { formType: 'sponsorApplication' })],
}

export const unmapped = new Map<string, number>()

export function transformBlock(block: NgBlock, ctx: TransformContext): PBBlock[] {
  const fn = transformers[block.type]
  if (!fn) {
    unmapped.set(block.type, (unmapped.get(block.type) ?? 0) + 1)
    ctx.notes.push(`Ukjend blokktype «${block.type}» – importert som HTML.`)
    return [b('htmlEmbed', { html: block.html ?? '', needsReview: true, label: `Netgen: ${block.type}` })]
  }
  return fn(block, ctx)
}

export function transformZones(zones: Record<string, NgBlock[]>, ctx: TransformContext): PBBlock[] {
  return ['post_header', 'main', 'pre_footer'].flatMap((zone) => (zones[zone] ?? []).flatMap((block) => transformBlock(block, ctx)))
}
