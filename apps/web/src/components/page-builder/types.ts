import type { Locale } from '@/i18n/config'
import type { FetchOptions } from '@/sanity/live'
import type { BlockOf, BlockType, ColumnBlock } from '@/sanity/types'

/** Page context every block receives – lets integration blocks know "which route am I on". */
export type BlockContext = {
  locale: Locale
  documentId: string
  documentType: string
  routeId?: string
  countyId?: string
  /** The strekning chosen on a samband page (`?from=…&to=…`) – departures blocks follow it. */
  leg?: {
    from: { name: string; enturStopPlaceId: string }
    to: { name: string; enturStopPlaceId: string }
    /** Chosen day (YYYY-MM-DD); `fromNow` when it is today. */
    date?: string
    fromNow?: boolean
  }
  fetchOptions: FetchOptions
  /** Semantic heading level for block headings (h3 inside sections). */
  headingLevel: 'h2' | 'h3'
  /** True when rendered inside a section column. */
  inColumn?: boolean
  /** Sanity form path of the current block (set by PageBuilder), e.g. `pageBuilder[_key=="abc"]`. */
  blockPath?: string
}

export type BlockProps<T extends BlockType> = { block: BlockOf<T>; context: BlockContext }
export type ColumnBlockProps<T extends ColumnBlock['_type']> = {
  block: Extract<ColumnBlock, { _type: T }>
  context: BlockContext
}
