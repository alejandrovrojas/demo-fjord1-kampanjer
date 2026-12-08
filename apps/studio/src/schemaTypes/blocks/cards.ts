import { defineArrayMember, defineField, defineType } from 'sanity'
import { ThLargeIcon } from '@sanity/icons/ThLarge'
import { PresentationIcon } from '@sanity/icons/Presentation'
import { blockPreview, headingField, introField } from './shared'
import { bannerFields } from '../documents/banner'

export const card = defineType({
  name: 'card',
  title: 'Kort',
  type: 'object',
  fields: [
    defineField({ name: 'title', title: 'Tittel', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'text', title: 'Tekst', type: 'simplePortableText' }),
    defineField({ name: 'image', title: 'Bilde', type: 'figure' }),
    defineField({ name: 'link', title: 'Lenke', type: 'link' }),
  ],
  preview: { select: { title: 'title', media: 'image' } },
})

/** Grid of teaser cards (Netgen list/grid of content items). */
export const cardGrid = defineType({
  name: 'cardGrid',
  title: 'Kortrutenett',
  type: 'object',
  icon: ThLargeIcon,
  fields: [
    headingField,
    introField,
    defineField({
      name: 'columns',
      title: 'Kolonner',
      type: 'number',
      initialValue: 3,
      options: { list: [2, 3, 4], layout: 'radio', direction: 'horizontal' },
    }),
    defineField({
      name: 'variant',
      title: 'Korttype',
      type: 'string',
      initialValue: 'standard',
      options: {
        layout: 'radio',
        list: [
          { title: 'Standard (bilde + tekst)', value: 'standard' },
          { title: 'Med ramme', value: 'bordered' },
          { title: 'Tekstlenke (uten bilde)', value: 'text' },
        ],
      },
    }),
    defineField({ name: 'cards', title: 'Kort', type: 'array', of: [defineArrayMember({ type: 'card' })] }),
  ],
  preview: blockPreview('Kortrutenett'),
})

/**
 * Large image + text banner (Netgen `ng-banner`). Either points to a saved banner (reused across pages)
 * or holds its own content.
 */
export const bannerBlock = defineType({
  name: 'bannerBlock',
  title: 'Banner',
  type: 'object',
  icon: PresentationIcon,
  fields: [
    defineField({
      name: 'banner',
      title: 'Lagret banner',
      type: 'reference',
      to: [{ type: 'banner' }],
      description: 'Velg et banner fra «Bannere» for å bruke det samme på flere sider. Tomt = fyll inn under.',
      options: {
        filter: ({ document }) => ({
          filter: 'language == $language',
          params: { language: (document as { language?: string }).language ?? 'nn' },
        }),
      },
    }),
    ...bannerFields(({ parent }) => !!parent?.banner),
  ],
  preview: {
    select: { title: 'title', media: 'image', savedName: 'banner.name', savedMedia: 'banner.image' },
    prepare: ({ title, media, savedName, savedMedia }) => ({
      title: savedName || title || 'Banner',
      subtitle: savedName ? 'Banner (lagret)' : 'Banner',
      media: savedMedia ?? media,
    }),
  },
})
