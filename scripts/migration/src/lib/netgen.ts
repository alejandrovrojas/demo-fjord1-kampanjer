import { createHash } from 'node:crypto'
import type { CheerioAPI, Cheerio } from 'cheerio'
import type { Element } from 'domhandler'

/** A Netgen Layouts block as found in the rendered HTML. */
export type NgBlock = {
  type: string
  view: string
  zone: string
  bg?: string
  /** `view-type-*` classes of items rendered inside the block (e.g. list items as banners). */
  itemViews: string[]
  /** Content-type class for full_view blocks (ng-landing-page, ng-article, …). */
  contentView?: string
  snippetKind?: 'spacer' | 'embed' | 'html'
  signature: string
  textLength: number
  children: NgBlock[]
  /** Column index inside the parent container (three_columns). */
  slot?: number
  /** Only set for leaf blocks — used by transformers. */
  html?: string
}

export type NgLayout = { layout: string; zones: Record<string, NgBlock[]> }

const IGNORED_CLASS = /^(d-|col|row$|container|clearfix|no-margin|vl\d|img-fluid|justify-|mb-|mt-|p[xytb]?-|m[xytb]?-)|\d{3,}/

function cls(el: Cheerio<Element>) {
  return (el.attr('class') ?? '').split(/\s+/).filter(Boolean)
}

/** Stable structural fingerprint: tag + meaningful classes, 4 levels deep, nested blocks collapsed. */
function signatureOf($: CheerioAPI, el: Element, depth = 0): string {
  if (depth > 4) return ''
  const $el = $(el)
  if (depth > 0 && $el.hasClass('bm-block')) return `[${cls($el).find((c) => c.startsWith('bm-') && c !== 'bm-block' && !c.startsWith('bm-vt')) ?? ''}]`
  const classes = cls($el).filter((c) => !IGNORED_CLASS.test(c)).sort().join('.')
  const kids = $el.children().toArray().map((c) => signatureOf($, c, depth + 1)).filter(Boolean)
  const uniqueKids = [...new Set(kids)]
  return `${el.tagName}${classes ? '.' + classes : ''}${uniqueKids.length ? '(' + uniqueKids.join(',') + ')' : ''}`
}

function snippetKind($el: Cheerio<Element>): NgBlock['snippetKind'] {
  if ($el.find('iframe, script, embed, object, video').length) return 'embed'
  const clone = $el.clone()
  clone.find('br').remove()
  return clone.text().trim() === '' && clone.find('img').length === 0 ? 'spacer' : 'html'
}

/** Index of the grid column (`col-md-4` etc.) a child block sits in inside a multi-column container. */
function columnSlot($: CheerioAPI, child: Element, container: Element): number {
  const col = $(child)
    .parentsUntil(container)
    .filter((_, a) => cls($(a)).some((c) => /^col-(sm|md|lg|xl)-\d+$/.test(c)))
    .last()
  return col.length ? col.parent().children().index(col) : 0
}

function parseBlock($: CheerioAPI, el: Element, zone: string): NgBlock {
  const $el = $(el)
  const classes = cls($el)
  const type = classes.find((c) => c.startsWith('bm-') && c !== 'bm-block' && !c.startsWith('bm-vt'))?.slice(3) ?? 'unknown'
  const view = classes.find((c) => c.startsWith('bm-vt-'))?.slice(6) ?? 'default'
  const bg = classes.find((c) => c.startsWith('bg-color-'))?.slice(9)

  // Direct child blocks (for containers like column / three_columns)
  const children = $el
    .find('.bm-block')
    .filter((_, c) => $(c).parents('.bm-block').first()[0] === el)
    .toArray()
    .map((c) => ({ ...parseBlock($, c, zone), slot: columnSlot($, c, el) }))

  const own = $el.clone()
  own.find('.bm-block').remove()
  const itemViews = [
    ...new Set(
      own.find('[class*="view-type-"]').toArray().flatMap((n) =>
        cls($(n)).filter((c) => c.startsWith('view-type-') && c !== 'view-type').map((c) => c.slice(10)),
      ),
    ),
  ]
    .concat(own.find('.remote-media').length ? ['remote-media'] : [])
    .sort()

  const contentView =
    type === 'full_view'
      ? own.find('.view-type-full').first().attr('class')?.split(/\s+/).find((c) => c.startsWith('ng-') || c.startsWith('fjord1-'))
      : undefined

  const block: NgBlock = {
    type,
    view,
    zone,
    bg,
    itemViews,
    contentView,
    snippetKind: type === 'html_snippet' ? snippetKind($el) : undefined,
    signature: '',
    textLength: own.text().replace(/\s+/g, ' ').trim().length,
    children,
  }
  block.signature = createHash('sha1').update(signatureOf($, el)).digest('hex').slice(0, 8)
  if (!children.length) block.html = $el.html() ?? ''
  return block
}

export function parseLayout($: CheerioAPI): NgLayout {
  const root = $('[class*="zone-layout-"]').first()
  const layout = cls(root).find((c) => c.startsWith('zone-layout-'))?.slice(12) ?? 'none'
  const zones: NgLayout['zones'] = {}
  root.find('section.zone').each((_, z) => {
    const zoneName = cls($(z)).find((c) => c.startsWith('zone-') && !c.startsWith('zone-ng_') && c !== 'zone-header-group')?.slice(5)
    if (!zoneName) return
    const topBlocks = $(z)
      .children('.bm-block')
      .toArray()
      .map((b) => parseBlock($, b, zoneName))
    if (topBlocks.length) zones[zoneName] = topBlocks
  })
  return { layout, zones }
}

export function* walk(blocks: NgBlock[], parent?: NgBlock): Generator<{ block: NgBlock; parent?: NgBlock }> {
  for (const block of blocks) {
    yield { block, parent }
    yield* walk(block.children, block)
  }
}
