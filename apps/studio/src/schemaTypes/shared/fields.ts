import { defineField } from 'sanity'

/** Hidden language field managed by @sanity/document-internationalization. */
export const languageField = defineField({
  name: 'language',
  type: 'string',
  readOnly: true,
  hidden: true,
})

/** Full URL path of the document, e.g. `/ruteoversikt/Vestland/halhjem-vaage` or `/eng/news/x`. */
export const pathField = defineField({
  name: 'slug',
  title: 'URL-sti',
  type: 'slug',
  description: 'Full sti inkludert språkprefiks (f.eks. /eng/…). Brukes direkte som URL.',
  validation: (rule) =>
    rule.required().custom((slug) => {
      if (!slug?.current) return 'Påkrevd'
      return slug.current.startsWith('/') || 'Stien må starte med /'
    }),
})

/** Where the content came from in the old eZ Platform site – used for re-runs and redirects. */
export const legacyFields = [
  defineField({
    name: 'legacyUrl',
    title: 'Gammel URL',
    type: 'url',
    readOnly: true,
    group: 'legacy',
  }),
  defineField({
    name: 'migrationNotes',
    title: 'Migreringsnotat',
    type: 'array',
    of: [{ type: 'string' }],
    readOnly: true,
    group: 'legacy',
    description: 'Automatisk genererte merknader fra importen som bør sjekkes manuelt.',
  }),
]

export const commonGroups = [
  { name: 'content', title: 'Innhold', default: true },
  { name: 'seo', title: 'SEO' },
  { name: 'legacy', title: 'Migrering' },
]
