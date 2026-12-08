import { defineArrayMember, defineField, defineType } from 'sanity'
import { ImageIcon } from '@sanity/icons/Image'
import { ImagesIcon } from '@sanity/icons/Images'
import { blockPreview, headingField } from './shared'

export const imageBlock = defineType({
  name: 'imageBlock',
  title: 'Bilde',
  type: 'object',
  icon: ImageIcon,
  fields: [
    defineField({ name: 'image', title: 'Bilde', type: 'figure', validation: (rule) => rule.required() }),
    defineField({
      name: 'size',
      title: 'Størrelse',
      type: 'string',
      initialValue: 'content',
      options: { layout: 'radio', list: [
        { title: 'Innholdsbredde', value: 'content' },
        { title: 'Full bredde', value: 'full' },
        { title: 'Ikon/liten', value: 'icon' },
      ] },
    }),
  ],
  preview: blockPreview('Bilde', { title: 'image.alt', media: 'image' }),
})

export const galleryBlock = defineType({
  name: 'galleryBlock',
  title: 'Galleri',
  type: 'object',
  icon: ImagesIcon,
  fields: [
    headingField,
    defineField({
      name: 'display',
      title: 'Visning',
      type: 'string',
      initialValue: 'grid',
      options: { layout: 'radio', list: [
        { title: 'Rutenett', value: 'grid' },
        { title: 'Slider', value: 'slider' },
      ] },
    }),
    defineField({
      name: 'images',
      title: 'Bilder',
      type: 'array',
      of: [defineArrayMember({ type: 'figure' })],
      options: { layout: 'grid' },
      validation: (rule) => rule.min(1),
    }),
  ],
  preview: blockPreview('Galleri', { title: 'heading', media: 'images.0' }),
})
