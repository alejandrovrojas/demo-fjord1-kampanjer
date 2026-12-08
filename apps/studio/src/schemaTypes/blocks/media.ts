import { defineField, defineType } from 'sanity'
import { PlayIcon } from '@sanity/icons/Play'
import { CodeIcon } from '@sanity/icons/Code'
import { blockPreview, headingField } from './shared'

/** Video: YouTube embeds today, Mux for self-hosted video going forward. */
export const videoBlock = defineType({
  name: 'videoBlock',
  title: 'Video',
  type: 'object',
  icon: PlayIcon,
  fields: [
    headingField,
    defineField({
      name: 'provider',
      title: 'Kilde',
      type: 'string',
      initialValue: 'youtube',
      options: { layout: 'radio', direction: 'horizontal', list: [
        { title: 'YouTube', value: 'youtube' },
        { title: 'Mux (opplastet video)', value: 'mux' },
      ] },
    }),
    defineField({
      name: 'youtubeUrl',
      title: 'YouTube-URL',
      type: 'url',
      hidden: ({ parent }) => parent?.provider !== 'youtube',
    }),
    defineField({
      name: 'muxVideo',
      title: 'Video',
      type: 'mux.video',
      hidden: ({ parent }) => parent?.provider !== 'mux',
    }),
    defineField({ name: 'caption', title: 'Tekst', type: 'string' }),
    defineField({ name: 'poster', title: 'Forhåndsbilde', type: 'figure' }),
  ],
  preview: blockPreview('Video', { title: 'heading' }),
})

/** Escape hatch for legacy HTML/embeds. Everything imported here is flagged for manual review. */
export const htmlEmbed = defineType({
  name: 'htmlEmbed',
  title: 'HTML / innbygging',
  type: 'object',
  icon: CodeIcon,
  fields: [
    defineField({ name: 'label', title: 'Intern merkelapp', type: 'string' }),
    defineField({ name: 'html', title: 'HTML', type: 'text', rows: 10 }),
    defineField({
      name: 'needsReview',
      title: 'Må gjennomgås',
      type: 'boolean',
      initialValue: false,
      description: 'Settes automatisk ved import. Erstatt med en ekte blokk og slett.',
    }),
  ],
  preview: blockPreview('HTML', { title: 'label' }),
})
