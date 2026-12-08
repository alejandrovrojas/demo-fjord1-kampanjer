import { defineType } from 'sanity'
import { TextIcon } from '@sanity/icons/Text'
import { blockPreview, headingField, introField } from './shared'

/** Standalone section heading (Netgen `title` block). Semantic level is decided by the frontend. */
export const headingBlock = defineType({
  name: 'headingBlock',
  title: 'Overskrift',
  type: 'object',
  icon: TextIcon,
  fields: [{ ...headingField, validation: (rule) => rule.required() }, introField],
  preview: blockPreview('Overskrift'),
})
