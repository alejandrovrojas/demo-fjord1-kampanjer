export const LOCALES = ['nn', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'nn'

/** Public URL prefix per locale – matches the old eZ Platform URLs. */
export const LOCALE_PREFIX: Record<Locale, string> = { nn: '', en: '/eng' }
export const HTML_LANG: Record<Locale, string> = { nn: 'nn-NO', en: 'en-GB' }

export const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value)

/** `/eng/news/x` → { locale: 'en', path: '/eng/news/x' } */
export function localeFromPublicPath(pathname: string): Locale {
  return pathname === '/eng' || pathname.startsWith('/eng/') ? 'en' : 'nn'
}

/** Route params → the public path stored as `slug.current` in Sanity. */
export function publicPath(locale: Locale, segments: string[] = []): string {
  const rest = segments.map((s) => safeDecode(s)).join('/')
  const prefix = LOCALE_PREFIX[locale]
  if (!rest) return prefix || '/'
  return `${prefix}/${rest}`
}

/** Public path → route params for generateStaticParams. */
export function toParams(path: string): { locale: Locale; path: string[] } {
  const locale = localeFromPublicPath(path)
  const rest = path.slice(LOCALE_PREFIX[locale].length).split('/').filter(Boolean)
  return { locale, path: rest }
}

function safeDecode(s: string) {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}
