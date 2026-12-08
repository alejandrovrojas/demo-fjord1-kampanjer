import { createDataAttribute } from 'next-sanity'
import { studioUrl } from '@/sanity/env'
import type { BlockContext } from './types'

/** `data-sanity` value for a field path in the current document (click-to-edit in Presentation). */
export function dataAttr(context: Pick<BlockContext, 'documentId' | 'documentType'>, path: string) {
  return createDataAttribute({ id: context.documentId, type: context.documentType, path, baseUrl: studioUrl }).toString()
}

/**
 * `data-sanity` value for an item in one of the current block's arrays. Tagging every item of a
 * list makes it reorderable with drag and drop in Presentation, like the page builder itself.
 */
export function arrayItemAttr(context: BlockContext, field: string, key: string) {
  if (!context.blockPath) return undefined
  return dataAttr(context, `${context.blockPath}.${field}[_key=="${key}"]`)
}
