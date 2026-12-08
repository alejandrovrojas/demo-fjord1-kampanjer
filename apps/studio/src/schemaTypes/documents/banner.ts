import { defineField, defineType } from 'sanity'
import { PresentationIcon } from '@sanity/icons/Presentation'
import { languageField } from '../shared/fields'

type Hidden = (ctx: { parent?: Record<string, unknown> }) => boolean

/**
 * Content and look of a banner. Shared by the reusable `banner` document and the inline `bannerBlock`,
 * so both render the same way. Field names match the original block so migrated content keeps working.
 */
export function bannerFields(hidden: Hidden = () => false) {
  const hiddenUnless = (when: Hidden): Hidden => (ctx) => hidden(ctx) || !when(ctx)
  return [
    defineField({
      name: 'tagline',
      title: 'Stikktittel',
      type: 'string',
      description: 'Kort tekst over overskriften, f.eks. «Nyhet» eller «Sommer 2027».',
      hidden,
    }),
    defineField({
      name: 'title',
      title: 'Tittel',
      type: 'string',
      hidden,
      validation: (rule) =>
        rule.custom((title, ctx) => !!title || hidden(ctx as never) || 'Påkrevd'),
    }),
    defineField({ name: 'text', title: 'Tekst', type: 'simplePortableText', hidden }),
    defineField({
      name: 'image',
      title: 'Bilde',
      type: 'figure',
      description: 'Bruk «Rediger» på bildet og flytt fokuspunktet for å styre hvilken del av bildet som alltid vises.',
      hidden,
    }),
    defineField({ name: 'link', title: 'Lenke', type: 'link', hidden }),
    defineField({
      name: 'imagePosition',
      title: 'Oppsett',
      type: 'string',
      initialValue: 'left',
      hidden,
      options: {
        layout: 'radio',
        list: [
          { title: 'Bilde til venstre', value: 'left' },
          { title: 'Bilde til høyre', value: 'right' },
          { title: 'Tekst oppå bildet', value: 'background' },
        ],
      },
    }),
    defineField({
      name: 'textAlign',
      title: 'Tekstplassering',
      type: 'string',
      initialValue: 'left',
      hidden: hiddenUnless(({ parent }) => parent?.imagePosition === 'background'),
      options: {
        layout: 'radio',
        direction: 'horizontal',
        list: [
          { title: 'Venstre', value: 'left' },
          { title: 'Midten', value: 'center' },
        ],
      },
    }),
    defineField({
      name: 'theme',
      title: 'Farge',
      type: 'string',
      initialValue: 'light_blue',
      description: 'Bakgrunn på tekstfeltet (eller tonen over bildet når teksten ligger oppå).',
      hidden,
      options: {
        layout: 'radio',
        direction: 'horizontal',
        list: [
          { title: 'Lys blå', value: 'light_blue' },
          { title: 'Gul', value: 'yellow' },
          { title: 'Mørk blå', value: 'dark_blue' },
        ],
      },
    }),
  ]
}

/** Reusable banner – made once, placed on many pages through the Banner block. */
export const banner = defineType({
  name: 'banner',
  title: 'Banner',
  type: 'document',
  icon: PresentationIcon,
  fields: [
    languageField,
    defineField({
      name: 'name',
      title: 'Navn (internt)',
      type: 'string',
      description: 'Kun for å finne banneret i Studio. Vises ikke på nettsiden.',
      validation: (rule) => rule.required(),
    }),
    ...bannerFields(),
  ],
  preview: {
    select: { name: 'name', title: 'title', tagline: 'tagline', media: 'image', language: 'language' },
    prepare: ({ name, title, tagline, media, language }) => ({
      title: name || title || 'Banner',
      subtitle: [language?.toUpperCase(), tagline, title].filter(Boolean).join(' · '),
      media,
    }),
  },
})
