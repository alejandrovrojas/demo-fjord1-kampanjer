import { defineArrayMember, defineField, defineType } from 'sanity'
import { InfoOutlineIcon } from '@sanity/icons/InfoOutline'
import { WarningOutlineIcon } from '@sanity/icons/WarningOutline'
import { NumberIcon } from '@sanity/icons/Number'
import { OlistIcon } from '@sanity/icons/Olist'
import { HelpCircleIcon } from '@sanity/icons/HelpCircle'
import { UsersIcon } from '@sanity/icons/Users'
import { SplitVerticalIcon } from '@sanity/icons/SplitVertical'
import { blockPreview, headingField, introField, themeField } from './shared'

/** Uthevet tekst / faktaboks – also usable inline in portable text. */
export const factBox = defineType({
  name: 'factBox',
  title: 'Faktaboks',
  type: 'object',
  icon: InfoOutlineIcon,
  fields: [headingField, defineField({ name: 'content', title: 'Innhold', type: 'simplePortableText' }), themeField],
  preview: blockPreview('Faktaboks'),
})

/** Viktig melding – editor-controlled alert (fjord1-alert). */
export const importantMessage = defineType({
  name: 'importantMessage',
  title: 'Viktig melding',
  type: 'object',
  icon: WarningOutlineIcon,
  fields: [
    headingField,
    defineField({ name: 'content', title: 'Melding', type: 'simplePortableText' }),
    defineField({
      name: 'severity',
      title: 'Alvorsgrad',
      type: 'string',
      initialValue: 'warning',
      options: { layout: 'radio', direction: 'horizontal', list: [
        { title: 'Info', value: 'info' },
        { title: 'Advarsel', value: 'warning' },
        { title: 'Kritisk', value: 'critical' },
      ] },
    }),
    defineField({ name: 'link', title: 'Les mer', type: 'link' }),
  ],
  preview: blockPreview('Viktig melding'),
})

export const keyFigures = defineType({
  name: 'keyFigures',
  title: 'Nøkkeltall',
  type: 'object',
  icon: NumberIcon,
  fields: [
    headingField,
    defineField({
      name: 'figures',
      title: 'Tall',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'keyFigure',
          fields: [
            defineField({ name: 'value', title: 'Verdi', type: 'string', validation: (rule) => rule.required() }),
            defineField({ name: 'label', title: 'Forklaring', type: 'string', validation: (rule) => rule.required() }),
          ],
          preview: { select: { title: 'value', subtitle: 'label' } },
        }),
      ],
    }),
    themeField,
  ],
  preview: blockPreview('Nøkkeltall'),
})

/** «Mulighet for å beskrive steg» */
export const stepsBlock = defineType({
  name: 'stepsBlock',
  title: 'Steg',
  type: 'object',
  icon: OlistIcon,
  fields: [
    headingField,
    introField,
    defineField({
      name: 'steps',
      title: 'Steg',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'step',
          fields: [
            defineField({ name: 'title', title: 'Tittel', type: 'string', validation: (rule) => rule.required() }),
            defineField({ name: 'content', title: 'Innhold', type: 'simplePortableText' }),
            defineField({ name: 'image', title: 'Bilde', type: 'figure' }),
          ],
        }),
      ],
    }),
  ],
  preview: blockPreview('Steg'),
})

export const faqBlock = defineType({
  name: 'faqBlock',
  title: 'Ofte stilte spørsmål',
  type: 'object',
  icon: HelpCircleIcon,
  fields: [
    headingField,
    defineField({
      name: 'items',
      title: 'Spørsmål',
      type: 'array',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'faqItem' }] })],
    }),
  ],
  preview: blockPreview('Ofte stilte spørsmål'),
})

/** Presentasjon av personer – references person documents. */
export const personList = defineType({
  name: 'personList',
  title: 'Personer',
  type: 'object',
  icon: UsersIcon,
  fields: [
    headingField,
    defineField({
      name: 'people',
      title: 'Personer',
      type: 'array',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'person' }] })],
    }),
  ],
  preview: blockPreview('Personer'),
})

export const tabsBlock = defineType({
  name: 'tabsBlock',
  title: 'Faner',
  type: 'object',
  icon: SplitVerticalIcon,
  fields: [
    defineField({
      name: 'tabs',
      title: 'Faner',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'tab',
          fields: [
            defineField({ name: 'label', title: 'Fanetittel', type: 'string', validation: (rule) => rule.required() }),
            defineField({ name: 'content', title: 'Innhold', type: 'portableText' }),
          ],
          preview: { select: { title: 'label' } },
        }),
      ],
    }),
  ],
  preview: blockPreview('Faner', { title: 'tabs.0.label' }),
})
