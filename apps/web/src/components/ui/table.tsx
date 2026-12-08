import { PortableText as PT, type PortableTextComponents } from '@portabletext/react'
import type { PortableTextBlock } from '@portabletext/types'
import { SanityLink } from './sanity-link'
import type { SanityLinkValue } from '@/sanity/types'

type Cell = { _key: string; value?: unknown[] | null }
type Row = { _key: string; cells?: Cell[] | null }
export type TableValue = { headerRows?: number | null; rows?: Row[] | null }

/** Cells hold simple rich text: paragraphs, lists, decorators and links. */
const cellComponents: PortableTextComponents = {
  block: { normal: ({ children }) => <p>{children}</p> },
  list: {
    bullet: ({ children }) => <ul className="list-disc pl-5">{children}</ul>,
    number: ({ children }) => <ol className="list-decimal pl-5">{children}</ol>,
  },
  marks: {
    link: ({ value, children }) => (
      <SanityLink link={value as SanityLinkValue} className="text-brand-700 underline underline-offset-2 hover:text-brand-900">
        {children}
      </SanityLink>
    ),
  },
}

function CellContent({ cell }: { cell: Cell }) {
  if (!cell.value?.length) return null
  return (
    <div className="space-y-2">
      <PT value={cell.value as PortableTextBlock[]} components={cellComponents} />
    </div>
  )
}

export function DataTable({ headerRows, rows }: TableValue) {
  if (!rows?.length) return null
  const headCount = Math.min(headerRows ?? 0, rows.length)
  const head = rows.slice(0, headCount)
  const body = rows.slice(headCount)
  return (
    <div className="not-prose my-6 overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        {head.length > 0 && (
          <thead>
            {head.map((row) => (
              <tr key={row._key} className="border-b-2 border-brand-700">
                {row.cells?.map((cell) => (
                  <th key={cell._key} scope="col" className="px-3 py-2 align-top font-semibold">
                    <CellContent cell={cell} />
                  </th>
                ))}
              </tr>
            ))}
          </thead>
        )}
        <tbody>
          {body.map((row) => (
            <tr key={row._key} className="border-b border-slate-200">
              {row.cells?.map((cell) => (
                <td key={cell._key} className="px-3 py-2 align-top">
                  <CellContent cell={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
