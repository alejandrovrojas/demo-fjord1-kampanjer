import { defineField, defineType } from 'sanity'
import { DocumentTextIcon } from '@sanity/icons/DocumentText'
import { commonGroups, languageField, legacyFields, pathField } from '../shared/fields'

export const article = defineType({
  name: 'article',
  title: 'Artikkel',
  type: 'document',
  icon: DocumentTextIcon,
  groups: commonGroups,
  orderings: [
    { title: 'Nyeste først', name: 'publishedDesc', by: [{ field: 'publishedAt', direction: 'desc' }, { field: 'legacySortOrder', direction: 'asc' }] },
  ],
  fields: [
    languageField,
    defineField({ name: 'title', title: 'Tittel', type: 'string', group: 'content', validation: (rule) => rule.required() }),
    { ...pathField, group: 'content' },
    defineField({ name: 'publishedAt', title: 'Publisert', type: 'datetime', group: 'content' }),
    defineField({
      name: 'legacySortOrder',
      title: 'Plassering i gammel nyhetsliste',
      type: 'number',
      readOnly: true,
      group: 'legacy',
      description: 'Gamle artikler manglet dato. 0 = nyeste. Brukes til sortering når publiseringsdato mangler.',
    }),
    defineField({ name: 'lead', title: 'Ingress', type: 'simplePortableText', group: 'content' }),
    defineField({ name: 'mainImage', title: 'Hovedbilde', type: 'figure', group: 'content' }),
    defineField({ name: 'body', title: 'Brødtekst', type: 'portableText', group: 'content' }),
    defineField({ name: 'pageBuilder', title: 'Ekstra innhold', type: 'pageBuilder', group: 'content' }),
    defineField({ name: 'seo', title: 'SEO', type: 'seo', group: 'seo' }),
    ...legacyFields,
  ],
  preview: {
    select: { title: 'title', date: 'publishedAt', language: 'language', media: 'mainImage' },
    prepare: ({ title, date, language, media }) => ({
      title,
      subtitle: `${language?.toUpperCase() ?? '–'} · ${date ? new Date(date).toLocaleDateString('nb-NO') : 'Uten dato'}`,
      media,
    }),
  },
})
