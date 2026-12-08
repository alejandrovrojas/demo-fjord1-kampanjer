import { htmlToBlocks } from '@portabletext/block-tools'
import { Schema } from '@sanity/schema'
import { JSDOM } from 'jsdom'
import { newKey, toFigure, toLink } from './sanity-values.ts'

/** Mirrors the Studio `portableText` type closely enough for deserialization. */
const schema = Schema.compile({
  name: 'migration',
  types: [
    { name: 'link', type: 'object', fields: [{ name: 'href', type: 'string' }] },
    { name: 'figure', type: 'object', fields: [{ name: 'legacyUrl', type: 'string' }, { name: 'alt', type: 'string' }] },
    { name: 'table', type: 'object', fields: [{ name: 'headerRows', type: 'number' }] },
    {
      name: 'holder',
      type: 'object',
      fields: [
        {
          name: 'body',
          type: 'array',
          of: [
            {
              type: 'block',
              styles: ['normal', 'h2', 'h3', 'h4', 'lead', 'blockquote'].map((value) => ({ title: value, value })),
              lists: [{ title: 'Bullet', value: 'bullet' }, { title: 'Number', value: 'number' }],
              marks: {
                decorators: ['strong', 'em', 'underline'].map((value) => ({ title: value, value })),
                annotations: [{ type: 'link' }],
              },
            },
            { type: 'figure' },
            { type: 'table' },
          ],
        },
      ],
    },
  ],
})

type Field = { name: string; type: unknown }
const blockContentType = (schema.get('holder') as { fields: Field[] }).fields.find((f) => f.name === 'body')!.type

function preprocess(html: string): string {
  return html
    .replace(/<a\s+id="eztoc[^"]*"\s*><\/a>/g, '')
    .replace(/<(\/?)h1(\s|>)/g, '<$1h2$2')
    .replace(/<(\/?)h[56](\s|>)/g, '<$1h4$2')
    .replace(/&nbsp;/g, ' ')
}

export type PortableTextBlock = { _type: string; _key: string; [key: string]: unknown }

export function htmlToPortableText(html: string | undefined): PortableTextBlock[] {
  if (!html?.trim()) return []
  const blocks = htmlToBlocks(preprocess(html), blockContentType as never, {
    parseHtml: (h) => new JSDOM(h).window.document,
    keyGenerator: newKey,
    rules: [
      {
        deserialize(el, next, block) {
          const node = el as HTMLElement
          const tag = node.tagName?.toLowerCase()
          if (tag === 'a') {
            const href = node.getAttribute('href')
            const link = href ? toLink(href, node.getAttribute('target') ?? undefined) : undefined
            if (!link) return undefined
            return { _type: '__annotation', markDef: { _key: newKey(), ...link }, children: next(node.childNodes) }
          }
          if (tag === 'img') {
            const figure = toFigure(node.getAttribute('src') ?? undefined, node.getAttribute('alt') ?? undefined)
            return figure ? block({ ...figure, _key: newKey() }) : undefined
          }
          if (tag === 'table') return block(toTable(node))
          if (tag === 'iframe' || tag === 'script') return block({ _type: '__embed', _key: newKey(), html: node.outerHTML })
          return undefined
        },
      },
    ],
  }) as PortableTextBlock[]

  // Drop empty paragraphs (legacy <br> spacing)
  return blocks.filter((b) => {
    if (b._type !== 'block') return true
    const children = (b.children as { text?: string }[] | undefined) ?? []
    return children.some((c) => c.text?.trim())
  })
}

/** Empty cells still need one text block so the editor can place a caret in them. */
const emptyBlock = (): PortableTextBlock => ({
  _type: 'block',
  _key: newKey(),
  style: 'normal',
  markDefs: [],
  children: [{ _type: 'span', _key: newKey(), text: '', marks: [] }],
})

/**
 * `<table>` → the `@portabletext/plugin-table` shape: table.rows → row.cells → cell.value (blocks).
 * Cells only allow normal paragraphs, lists, decorators and links; headings are demoted.
 * Leading rows made only of `<th>` (or inside `<thead>`) become `headerRows`.
 */
function toTable(node: HTMLElement): PortableTextBlock {
  const trs = [...node.querySelectorAll('tr')].filter((tr) => tr.closest('table') === node)
  const cellsOf = (tr: Element) => [...tr.children].filter((c) => /^t[hd]$/i.test(c.tagName))
  const rows = trs.map((tr) => ({
    _type: 'row',
    _key: newKey(),
    cells: cellsOf(tr).map((cell) => {
      const value = htmlToPortableText(cell.innerHTML)
        .filter((b) => b._type === 'block')
        .map((b) => ({ ...b, style: 'normal' }))
      return { _type: 'cell', _key: newKey(), value: value.length ? value : [emptyBlock()] }
    }),
  }))
  const isHeader = (tr: Element) => tr.parentElement?.tagName.toLowerCase() === 'thead' || cellsOf(tr).every((c) => c.tagName.toLowerCase() === 'th')
  const firstBodyRow = trs.findIndex((tr) => !isHeader(tr))
  const headerRows = firstBodyRow === -1 ? 0 : firstBodyRow
  return { _type: 'table', _key: newKey(), ...(headerRows ? { headerRows } : {}), rows }
}

/** Splits portable text into rich text + extracted embeds (iframes must become htmlEmbed/video blocks). */
export function splitEmbeds(blocks: PortableTextBlock[]) {
  return {
    text: blocks.filter((b) => b._type !== '__embed'),
    embeds: blocks.filter((b) => b._type === '__embed').map((b) => b.html as string),
  }
}

/** For `simplePortableText` fields: only paragraphs/lists, headings demoted to normal text. */
export function toSimple(blocks: PortableTextBlock[]): PortableTextBlock[] {
  return blocks.filter((b) => b._type === 'block').map((b) => ({ ...b, style: 'normal' }))
}
