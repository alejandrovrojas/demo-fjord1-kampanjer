import { defineArrayMember, defineField, defineType } from 'sanity'
import { ThListIcon } from '@sanity/icons/ThList'
import { LaunchIcon } from '@sanity/icons/Launch'
import { DownloadIcon } from '@sanity/icons/Download'
import { blockPreview, headingField } from './shared'

export const linkItem = defineType({
  name: 'linkItem',
  title: 'Lenke',
  type: 'object',
  fields: [
    defineField({ name: 'label', title: 'Tekst', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'description', title: 'Beskrivelse', type: 'string' }),
    defineField({ name: 'link', title: 'Lenke', type: 'link' }),
  ],
  preview: { select: { title: 'label', subtitle: 'description' } },
})

/** «Lenke vidare til andre sider» / Les meir – a list of links. */
export const linkList = defineType({
  name: 'linkList',
  title: 'Lenkeliste',
  type: 'object',
  icon: ThListIcon,
  fields: [
    headingField,
    defineField({ name: 'links', title: 'Lenker', type: 'array', of: [defineArrayMember({ type: 'linkItem' })] }),
  ],
  preview: blockPreview('Lenkeliste'),
})

export const buttonsBlock = defineType({
  name: 'buttonsBlock',
  title: 'Knapper',
  type: 'object',
  icon: LaunchIcon,
  fields: [
    defineField({
      name: 'buttons',
      title: 'Knapper',
      type: 'array',
      of: [defineArrayMember({ type: 'cta' })],
      validation: (rule) => rule.min(1).max(4),
    }),
    defineField({
      name: 'align',
      title: 'Plassering',
      type: 'string',
      initialValue: 'left',
      options: { layout: 'radio', direction: 'horizontal', list: ['left', 'center'] },
    }),
  ],
  preview: blockPreview('Knapper', { title: 'buttons.0.label' }),
})

export const downloadsBlock = defineType({
  name: 'downloadsBlock',
  title: 'Nedlastinger',
  type: 'object',
  icon: DownloadIcon,
  fields: [
    headingField,
    defineField({
      name: 'files',
      title: 'Filer',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'downloadItem',
          fields: [
            defineField({ name: 'title', title: 'Tittel', type: 'string', validation: (rule) => rule.required() }),
            defineField({ name: 'file', title: 'Fil', type: 'file' }),
            defineField({ name: 'legacyUrl', title: 'Gammel fil-URL (midlertidig)', type: 'url', readOnly: true }),
          ],
          preview: { select: { title: 'title', subtitle: 'legacyUrl' } },
        }),
      ],
    }),
  ],
  preview: blockPreview('Nedlastinger'),
})
