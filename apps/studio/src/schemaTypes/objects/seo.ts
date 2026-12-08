import { defineField, defineType } from 'sanity'
import { SearchIcon } from '@sanity/icons/Search'

export const seo = defineType({
  name: 'seo',
  title: 'SEO',
  type: 'object',
  icon: SearchIcon,
  options: { collapsible: true, collapsed: false },
  fields: [
    defineField({
      name: 'title',
      title: 'Metatittel',
      type: 'string',
      description: 'Faller tilbake på sidetittelen hvis tom.',
      validation: (rule) => rule.max(70).warning('Hold tittelen under 70 tegn'),
    }),
    defineField({
      name: 'description',
      title: 'Metabeskrivelse',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.max(170).warning('Hold beskrivelsen under 170 tegn'),
    }),
    defineField({ name: 'image', title: 'Delingsbilde (OG)', type: 'figure' }),
    defineField({ name: 'noIndex', title: 'Skjul fra søkemotorer', type: 'boolean', initialValue: false }),
  ],
})
