import { stegaClean } from 'next-sanity'
import type { SanityLinkValue } from '@/sanity/types'

export type ResolvedLink = { href: string; external: boolean; newTab: boolean }

/** Turns a Sanity `link` object into an href. Internal links use the stored full path. */
export function resolveLink(link: SanityLinkValue | null | undefined): ResolvedLink | null {
  if (!link) return null
  const type = stegaClean(link.linkType)
  const newTab = !!link.openInNewTab
  if (type === 'internal' && link.internal?.path) return { href: stegaClean(link.internal.path), external: false, newTab }
  if (type === 'file') {
    const href = link.fileUrl ?? link.legacyFileUrl
    return href ? { href, external: true, newTab: true } : null
  }
  if (link.href) {
    const href = stegaClean(link.href)
    const external = /^https?:\/\//.test(href) && !/^https?:\/\/(www\.)?fjord1\.no/.test(href)
    return { href: external ? href : href.replace(/^https?:\/\/(www\.)?fjord1\.no/, '') || '/', external, newTab: newTab || external }
  }
  return null
}
