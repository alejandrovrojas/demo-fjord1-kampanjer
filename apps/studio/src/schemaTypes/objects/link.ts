import { defineField, defineType } from 'sanity'
import { LinkIcon } from '@sanity/icons/Link'

export const LINKABLE_TYPES = ['page', 'article', 'route', 'county', 'vessel'] as const

export const link = defineType({
  name: 'link',
  title: 'Lenke',
  type: 'object',
  icon: LinkIcon,
  fields: [
    defineField({
      name: 'linkType',
      title: 'Type',
      type: 'string',
      initialValue: 'internal',
      options: {
        layout: 'radio',
        direction: 'horizontal',
        list: [
          { title: 'Intern', value: 'internal' },
          { title: 'Ekstern', value: 'external' },
          { title: 'Fil', value: 'file' },
        ],
      },
    }),
    defineField({
      name: 'internal',
      title: 'Side',
      type: 'reference',
      to: LINKABLE_TYPES.map((type) => ({ type })),
      hidden: ({ parent }) => parent?.linkType !== 'internal',
    }),
    defineField({
      name: 'href',
      title: 'URL',
      type: 'url',
      validation: (rule) => rule.uri({ allowRelative: true, scheme: ['http', 'https', 'mailto', 'tel'] }),
      hidden: ({ parent }) => parent?.linkType !== 'external',
    }),
    defineField({
      name: 'file',
      title: 'Fil',
      type: 'file',
      hidden: ({ parent }) => parent?.linkType !== 'file',
    }),
    defineField({
      name: 'legacyFileUrl',
      title: 'Gammel fil-URL (midlertidig)',
      type: 'url',
      readOnly: true,
      hidden: ({ parent }) => parent?.linkType !== 'file' || !parent?.legacyFileUrl,
    }),
    defineField({ name: 'openInNewTab', title: 'Åpne i ny fane', type: 'boolean', initialValue: false }),
  ],
})

export const cta = defineType({
  name: 'cta',
  title: 'Knapp',
  type: 'object',
  icon: LinkIcon,
  fields: [
    defineField({ name: 'label', title: 'Tekst', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'link', title: 'Lenke', type: 'link' }),
    defineField({
      name: 'style',
      title: 'Stil',
      type: 'string',
      initialValue: 'primary',
      options: {
        layout: 'radio',
        list: [
          { title: 'Primær', value: 'primary' },
          { title: 'Sekundær', value: 'secondary' },
          { title: 'Tekstlenke', value: 'text' },
        ],
      },
    }),
  ],
  preview: { select: { title: 'label', subtitle: 'style' } },
})
