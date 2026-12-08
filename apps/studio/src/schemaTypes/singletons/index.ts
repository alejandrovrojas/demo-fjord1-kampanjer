import { defineArrayMember, defineField, defineType } from 'sanity'
import { CogIcon } from '@sanity/icons/Cog'
import { MenuIcon } from '@sanity/icons/Menu'
import { PanelLeftIcon } from '@sanity/icons/PanelLeft'
import { languageField } from '../shared/fields'

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Innstillinger',
  type: 'document',
  icon: CogIcon,
  fields: [
    languageField,
    defineField({ name: 'siteTitle', title: 'Nettstedsnavn', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'homePage', title: 'Forside', type: 'reference', to: [{ type: 'page' }] }),
    defineField({ name: 'notFoundPage', title: '404-side', type: 'reference', to: [{ type: 'page' }] }),
    defineField({ name: 'defaultSeo', title: 'Standard SEO', type: 'seo' }),
    defineField({
      name: 'globalMessage',
      title: 'Viktig melding (hele nettstedet)',
      type: 'importantMessage',
      description: 'Vises øverst på alle sider når den er fylt ut.',
    }),
  ],
  preview: { select: { title: 'siteTitle', subtitle: 'language' } },
})

const navItem = defineArrayMember({
  type: 'object',
  name: 'navItem',
  fields: [
    defineField({ name: 'label', title: 'Tekst', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'link', title: 'Lenke', type: 'link' }),
    defineField({
      name: 'children',
      title: 'Underpunkt',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'navChild',
          fields: [
            defineField({ name: 'label', title: 'Tekst', type: 'string', validation: (rule) => rule.required() }),
            defineField({ name: 'link', title: 'Lenke', type: 'link' }),
          ],
          preview: { select: { title: 'label' } },
        }),
      ],
    }),
  ],
  preview: { select: { title: 'label', children: 'children' }, prepare: ({ title, children }) => ({ title, subtitle: children?.length ? `${children.length} underpunkt` : undefined }) },
})

export const navigation = defineType({
  name: 'navigation',
  title: 'Meny',
  type: 'document',
  icon: MenuIcon,
  fields: [
    languageField,
    defineField({ name: 'primary', title: 'Hovedmeny (topp)', type: 'array', of: [navItem] }),
    defineField({ name: 'expanded', title: 'Utvidet meny', type: 'array', of: [navItem] }),
  ],
  preview: { select: { subtitle: 'language' }, prepare: ({ subtitle }) => ({ title: 'Meny', subtitle }) },
})

export const footer = defineType({
  name: 'footer',
  title: 'Bunntekst',
  type: 'document',
  icon: PanelLeftIcon,
  fields: [
    languageField,
    defineField({ name: 'companyInfo', title: 'Firmainformasjon', type: 'simplePortableText' }),
    defineField({ name: 'links', title: 'Lenker', type: 'array', of: [defineArrayMember({ type: 'linkItem' })] }),
    defineField({
      name: 'social',
      title: 'Sosiale medier',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'socialLink',
          fields: [
            defineField({ name: 'platform', title: 'Plattform', type: 'string', options: { list: ['facebook', 'instagram', 'linkedin', 'youtube'] } }),
            defineField({ name: 'url', title: 'URL', type: 'url' }),
          ],
          preview: { select: { title: 'platform', subtitle: 'url' } },
        }),
      ],
    }),
  ],
  preview: { select: { subtitle: 'language' }, prepare: ({ subtitle }) => ({ title: 'Bunntekst', subtitle }) },
})
