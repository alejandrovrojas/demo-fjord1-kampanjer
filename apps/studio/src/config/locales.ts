export const LOCALES = [
  { id: 'nn', title: 'Nynorsk', pathPrefix: '' },
  { id: 'en', title: 'English', pathPrefix: '/eng' },
  { id: 'de', title: 'Deutsch', pathPrefix: '/de' },
] as const

export type LocaleId = (typeof LOCALES)[number]['id']

export const DEFAULT_LOCALE: LocaleId = 'nn'

/** Document types that exist once per language and are linked through translation.metadata. */
export const LOCALIZED_TYPES = ['page', 'article', 'route', 'routeLeg', 'county', 'faqItem', 'person', 'trafficMessage', 'banner', 'campaign'] as const

/** Singletons that exist once per language (fixed ids `<type>-<locale>`). */
export const LOCALIZED_SINGLETONS = ['siteSettings', 'navigation', 'footer'] as const
