import { defineField, defineType } from 'sanity'
import { BlockContentIcon } from '@sanity/icons/BlockContent'
import { blockPreview } from './shared'

export const richTextBlock = defineType({
  name: 'richTextBlock',
  title: 'Rik tekst',
  type: 'object',
  icon: BlockContentIcon,
  fields: [defineField({ name: 'content', title: 'Innhold', type: 'portableText' })],
  preview: {
    select: { blocks: 'content' },
    prepare: ({ blocks }: { blocks?: { children?: { text?: string }[] }[] }) => ({
      title: blocks?.[0]?.children?.map((c) => c.text).join('') || 'Rik tekst',
      subtitle: 'Rik tekst',
    }),
  },
})
