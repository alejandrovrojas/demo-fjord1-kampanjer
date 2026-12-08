import { defineField, defineType } from 'sanity'
import { ImageIcon } from '@sanity/icons/Image'

/**
 * Image with editorial metadata.
 * `legacyUrl` holds the original Cloudinary URL until assets are moved to the Sanity Media Library
 * (see docs/media-migration.md). The frontend falls back to it when no asset is set.
 */
export const figure = defineType({
  name: 'figure',
  title: 'Bilde',
  type: 'image',
  icon: ImageIcon,
  options: { hotspot: true },
  fields: [
    defineField({
      name: 'alt',
      title: 'Alternativ tekst',
      type: 'string',
      validation: (rule) => rule.warning().custom((alt, ctx) => {
        const parent = ctx.parent as { asset?: unknown; legacyUrl?: string } | undefined
        return alt || !(parent?.asset || parent?.legacyUrl) ? true : 'Alt-tekst er viktig for universell utforming'
      }),
    }),
    defineField({ name: 'caption', title: 'Bildetekst', type: 'string' }),
    defineField({ name: 'credit', title: 'Fotograf/kilde', type: 'string' }),
    defineField({
      name: 'legacyUrl',
      title: 'Cloudinary-URL (midlertidig)',
      type: 'url',
      readOnly: true,
      hidden: ({ parent }) => !parent?.legacyUrl,
      description: 'Originalbildet fra Cloudinary. Blir erstattet av en Media Library-ressurs ved migrering.',
    }),
  ],
  preview: {
    select: { media: 'asset', title: 'alt', legacyUrl: 'legacyUrl' },
    prepare: ({ media, title, legacyUrl }) => ({
      title: title || 'Bilde uten alt-tekst',
      subtitle: media ? undefined : legacyUrl ? 'Cloudinary (ikke migrert)' : 'Tomt',
      media: media ?? ImageIcon,
    }),
  },
})
