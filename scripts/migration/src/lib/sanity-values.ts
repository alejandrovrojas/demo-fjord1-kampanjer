/** Helpers that build Sanity-shaped values (keys, links, figures, references). */
import { customAlphabet } from 'nanoid'
import { ORIGIN } from './config.ts'

const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz'
export const newKey = customAlphabet(alphabet, 12)
/** Sanity-style generated document id (not derived from slugs or legacy ids). */
export const newId = customAlphabet(alphabet, 22)

/** Marker used for internal references until every document has an id (resolved in finalize). */
export const PATH_REF_PREFIX = '__path:'

export type SanityRef = { _type: 'reference'; _ref: string; _key?: string; _weak?: boolean }

export function pathRef(path: string, withKey = false): SanityRef {
  return { _type: 'reference', _ref: PATH_REF_PREFIX + path, ...(withKey ? { _key: newKey() } : {}) }
}

export function ref(id: string, withKey = false): SanityRef {
  return { _type: 'reference', _ref: id, ...(withKey ? { _key: newKey() } : {}) }
}

/** Returns the site-relative path for fjord1.no URLs, or null for external ones. */
export function internalPath(href: string): string | null {
  try {
    const u = new URL(href, ORIGIN)
    if (!/^(www\.)?fjord1\.no$/.test(u.hostname)) return null
    let p = decodeURI(u.pathname).replace(/\/+$/, '') || '/'
    // Route tabs are merged into the route document
    p = p.replace(/\/\(page\)\/.*$/, '')
    return p
  } catch {
    return null
  }
}

export type LinkValue = {
  _type: 'link'
  linkType: 'internal' | 'external' | 'file'
  internal?: SanityRef
  href?: string
  legacyFileUrl?: string
  openInNewTab?: boolean
}

export function toLink(href: string | undefined, target?: string): LinkValue | undefined {
  if (!href || href === '#') return undefined
  const openInNewTab = target === '_blank' || undefined
  if (/^(mailto|tel):/i.test(href)) return { _type: 'link', linkType: 'external', href }
  if (/\/content\/download\/|\.(pdf|docx?|xlsx?|pptx?|zip)(\?|$)|fl_attachment/i.test(href)) {
    return { _type: 'link', linkType: 'file', legacyFileUrl: new URL(href, ORIGIN).href, openInNewTab }
  }
  const p = internalPath(href)
  if (p) return { _type: 'link', linkType: 'internal', internal: pathRef(p), openInNewTab }
  return { _type: 'link', linkType: 'external', href: new URL(href, ORIGIN).href, openInNewTab }
}

/**
 * Cloudinary: keep the editorial crop (`c_crop,…`) but drop delivery transforms (size/quality/format),
 * so the frontend can request exactly the size it needs.
 */
export function cloudinaryOriginal(src: string): string {
  const m = src.match(/^https?:\/\/res(?:-\d)?\.cloudinary\.com\/([^/]+)\/image\/upload\/(.+)$/)
  if (!m) return src
  const [, cloud, rest] = m
  const segments = rest!.split('/')
  const isTransform = (s: string) => /^([a-z]{1,2}_[^/]+)(,[a-z]{1,2}_[^/]+)*$/.test(s) && !/^v\d+$/.test(s)
  const crop = segments.find((s) => s.startsWith('c_crop'))
  const publicPath = segments.filter((s) => !isTransform(s)).join('/')
  return `https://res.cloudinary.com/${cloud}/image/upload/${crop ? crop + '/' : ''}${publicPath}`
}

export type FigureValue = { _type: 'figure'; legacyUrl: string; alt?: string; caption?: string; _key?: string }

export function toFigure(src: string | undefined, alt?: string, withKey = false): FigureValue | undefined {
  // Theme assets (logo, icons) are part of the design system, not content
  if (!src || src.includes('/bundles/')) return undefined
  const url = new URL(src, ORIGIN).href
  return {
    _type: 'figure',
    legacyUrl: url.includes('cloudinary.com') ? cloudinaryOriginal(url) : url,
    ...(alt?.trim() ? { alt: alt.trim() } : {}),
    ...(withKey ? { _key: newKey() } : {}),
  }
}

export const clean = (s: string | undefined) => (s ?? '').replace(/\s+/g, ' ').trim()

/** Plain text → simple portable text. */
export function textToBlocks(text: string | undefined) {
  const t = clean(text)
  if (!t) return undefined
  return [{ _type: 'block', _key: newKey(), style: 'normal', markDefs: [], children: [{ _type: 'span', _key: newKey(), text: t, marks: [] }] }]
}
