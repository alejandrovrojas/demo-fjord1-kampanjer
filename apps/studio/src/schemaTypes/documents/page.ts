import { defineField, defineType } from 'sanity'
import { DocumentIcon } from '@sanity/icons/Document'
import { commonGroups, languageField, legacyFields, pathField } from '../shared/fields'

export const page = defineType({
  name: 'page',
  title: 'Side',
  type: 'document',
  icon: DocumentIcon,
  groups: commonGroups,
  fields: [
    languageField,
    defineField({ name: 'title', title: 'Tittel', type: 'string', group: 'content', validation: (rule) => rule.required() }),
    { ...pathField, group: 'content' },
    defineField({
      name: 'parent',
      title: 'Overordnet side',
      type: 'reference',
      to: [{ type: 'page' }],
      group: 'content',
      description: 'Brukes til brødsmuler, «tilbake»-lenke og sidetreet i Studio.',
      options: {
        filter: ({ document }) => ({
          filter: 'language == $language && _id != $id',
          params: { language: document.language, id: document._id.replace(/^drafts\./, '') },
        }),
      },
    }),
    defineField({ name: 'lead', title: 'Ingress', type: 'simplePortableText', group: 'content' }),
    defineField({ name: 'heroImage', title: 'Toppbilde', type: 'figure', group: 'content' }),
    defineField({ name: 'pageBuilder', title: 'Innhold', type: 'pageBuilder', group: 'content' }),
    defineField({ name: 'seo', title: 'SEO', type: 'seo', group: 'seo' }),
    ...legacyFields,
  ],
  preview: {
    select: { title: 'title', path: 'slug.current', language: 'language', media: 'heroImage' },
    prepare: ({ title, path, language, media }) => ({ title, subtitle: `${language?.toUpperCase() ?? '–'} · ${path ?? ''}`, media }),
  },
})
