import { defineField, defineType } from 'sanity'
import { EarthGlobeIcon } from '@sanity/icons/EarthGlobe'
import { commonGroups, languageField, legacyFields, pathField } from '../shared/fields'

export const county = defineType({
  name: 'county',
  title: 'Fylke',
  type: 'document',
  icon: EarthGlobeIcon,
  groups: commonGroups,
  fields: [
    languageField,
    defineField({ name: 'title', title: 'Navn', type: 'string', group: 'content', validation: (rule) => rule.required() }),
    { ...pathField, group: 'content' },
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      group: 'content',
      initialValue: 'current',
      options: { layout: 'radio', list: [
        { title: 'Nåværende fylke', value: 'current' },
        { title: 'Tidligere fylke (arkiv)', value: 'historic' },
      ] },
    }),
    defineField({ name: 'lead', title: 'Ingress', type: 'simplePortableText', group: 'content' }),
    defineField({ name: 'pageBuilder', title: 'Innhold', type: 'pageBuilder', group: 'content' }),
    defineField({ name: 'seo', title: 'SEO', type: 'seo', group: 'seo' }),
    ...legacyFields,
  ],
  preview: {
    select: { title: 'title', status: 'status', language: 'language' },
    prepare: ({ title, status, language }) => ({ title, subtitle: `${language?.toUpperCase() ?? '–'} · ${status === 'historic' ? 'Tidligere fylke' : 'Fylke'}` }),
  },
})
