import { defineField, defineType } from 'sanity'
import { BulbOutlineIcon } from '@sanity/icons/BulbOutline'
import { commonGroups, languageField, pathField } from '../shared/fields'

export const campaign = defineType({
  name: 'campaign',
  title: 'Kampanje',
  type: 'document',
  icon: BulbOutlineIcon,
  groups: commonGroups.filter((group) => group.name !== 'legacy'),
  orderings: [
    { title: 'Nyeste først', name: 'startDesc', by: [{ field: 'startsAt', direction: 'desc' }] },
  ],
  fields: [
    languageField,
    defineField({ name: 'title', title: 'Tittel', type: 'string', group: 'content', validation: (rule) => rule.required() }),
    { ...pathField, group: 'content' },
    defineField({ name: 'startsAt', title: 'Starter', type: 'datetime', group: 'content' }),
    defineField({
      name: 'endsAt',
      title: 'Slutter',
      type: 'datetime',
      group: 'content',
      description: 'Tomt = kampanjen har ingen sluttdato.',
      validation: (rule) =>
        rule.custom((endsAt, ctx) => {
          const startsAt = (ctx.document as { startsAt?: string } | undefined)?.startsAt
          return !endsAt || !startsAt || new Date(endsAt) >= new Date(startsAt) || 'Sluttdato må være etter startdato'
        }),
    }),
    defineField({ name: 'lead', title: 'Ingress', type: 'simplePortableText', group: 'content' }),
    defineField({ name: 'heroImage', title: 'Toppbilde', type: 'figure', group: 'content' }),
    defineField({
      name: 'routes',
      title: 'Samband',
      type: 'array',
      group: 'content',
      description: 'Samband kampanjen gjelder for. Tomt = alle samband.',
      of: [{ type: 'reference', to: [{ type: 'route' }] }],
    }),
    defineField({ name: 'pageBuilder', title: 'Innhold', type: 'pageBuilder', group: 'content' }),
    defineField({ name: 'seo', title: 'SEO', type: 'seo', group: 'seo' }),
  ],
  preview: {
    select: { title: 'title', startsAt: 'startsAt', endsAt: 'endsAt', language: 'language', media: 'heroImage' },
    prepare: ({ title, startsAt, endsAt, language, media }) => {
      const fmt = (date?: string) => (date ? new Date(date).toLocaleDateString('nb-NO') : undefined)
      const period = startsAt || endsAt ? `${fmt(startsAt) ?? '…'} – ${fmt(endsAt) ?? '…'}` : 'Uten periode'
      return { title, subtitle: `${language?.toUpperCase() ?? '–'} · ${period}`, media }
    },
  },
})
