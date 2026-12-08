import { defineArrayMember, defineField, defineType } from 'sanity'
import { StackIcon } from '@sanity/icons/Stack'
import { themeField } from './shared'

/** Blocks allowed inside a section column (no nested sections). */
export const COLUMN_BLOCK_TYPES = [
  'richTextBlock', 'headingBlock', 'imageBlock', 'cardGrid', 'bannerBlock', 'linkList', 'buttonsBlock',
  'videoBlock', 'factBox', 'keyFigures', 'faqBlock', 'downloadsBlock', 'htmlEmbed', 'personList',
] as const

export const sectionColumn = defineType({
  name: 'sectionColumn',
  title: 'Kolonne',
  type: 'object',
  fields: [
    defineField({
      name: 'content',
      title: 'Innhold',
      type: 'array',
      of: COLUMN_BLOCK_TYPES.map((type) => defineArrayMember({ type })),
    }),
  ],
  preview: {
    select: { content: 'content' },
    prepare: ({ content }: { content?: { _type: string }[] }) => ({
      title: `${content?.length ?? 0} blokker`,
      subtitle: content?.map((c) => c._type).join(', '),
    }),
  },
})

/** Themed container with 1–3 columns (Netgen `column` / `three_columns`). */
export const sectionBlock = defineType({
  name: 'sectionBlock',
  title: 'Seksjon',
  type: 'object',
  icon: StackIcon,
  fields: [
    defineField({ name: 'heading', title: 'Overskrift (valfri)', type: 'string' }),
    themeField,
    defineField({
      name: 'layout',
      title: 'Kolonneoppsett',
      type: 'string',
      initialValue: 'one',
      options: {
        layout: 'radio',
        direction: 'horizontal',
        list: [
          { title: '1 kolonne', value: 'one' },
          { title: '2 kolonner', value: 'two' },
          { title: '3 kolonner', value: 'three' },
        ],
      },
    }),
    defineField({
      name: 'columns',
      title: 'Kolonner',
      type: 'array',
      of: [defineArrayMember({ type: 'sectionColumn' })],
      validation: (rule) => rule.min(1).max(3),
    }),
  ],
  preview: {
    select: { heading: 'heading', layout: 'layout', theme: 'theme', columns: 'columns' },
    prepare: ({ heading, layout, theme, columns }) => ({
      title: heading || `Seksjon (${columns?.length ?? 0} kolonner)`,
      subtitle: `Seksjon · ${layout ?? 'one'} · ${theme ?? 'default'}`,
    }),
  },
})
