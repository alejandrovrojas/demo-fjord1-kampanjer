import { defineArrayMember, defineField, defineType } from 'sanity'
import { CreditCardIcon } from '@sanity/icons/CreditCard'
import { BellIcon } from '@sanity/icons/Bell'
import { TransferIcon } from '@sanity/icons/Transfer'
import { languageField } from '../shared/fields'

/** Takstsone – price table shared by all routes in the zone. */
export const tariffZone = defineType({
  name: 'tariffZone',
  title: 'Takstsone',
  type: 'document',
  icon: CreditCardIcon,
  fields: [
    defineField({ name: 'zone', title: 'Sone', type: 'number', validation: (rule) => rule.required().integer().min(0) }),
    defineField({ name: 'validFrom', title: 'Gjelder fra', type: 'date' }),
    defineField({
      name: 'prices',
      title: 'Priser',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'price',
          fields: [
            defineField({ name: 'category', title: 'Kategori', type: 'string', description: 'F.eks. «T.o.m 6,0 m» eller «MC»' }),
            defineField({ name: 'amount', title: 'Pris (kr)', type: 'number' }),
          ],
          preview: {
            select: { title: 'category', amount: 'amount' },
            prepare: ({ title, amount }) => ({ title, subtitle: amount != null ? `${amount} kr` : '' }),
          },
        }),
      ],
    }),
  ],
  preview: {
    select: { zone: 'zone', validFrom: 'validFrom' },
    prepare: ({ zone, validFrom }) => ({ title: `Takstsone ${zone}`, subtitle: validFrom ? `Gjelder fra ${validFrom}` : undefined }),
  },
})

export const trafficMessage = defineType({
  name: 'trafficMessage',
  title: 'Trafikkmelding',
  type: 'document',
  icon: BellIcon,
  orderings: [{ title: 'Nyeste først', name: 'publishedDesc', by: [{ field: 'publishedAt', direction: 'desc' }] }],
  fields: [
    languageField,
    defineField({ name: 'title', title: 'Tittel', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'routes', title: 'Samband', type: 'array', of: [defineArrayMember({ type: 'reference', to: [{ type: 'route' }] })] }),
    defineField({ name: 'message', title: 'Melding', type: 'text', rows: 4, validation: (rule) => rule.required() }),
    defineField({
      name: 'severity',
      title: 'Alvorsgrad',
      type: 'string',
      initialValue: 'warning',
      options: { layout: 'radio', direction: 'horizontal', list: [
        { title: 'Info', value: 'info' },
        { title: 'Advarsel', value: 'warning' },
        { title: 'Innstilt', value: 'critical' },
      ] },
    }),
    defineField({ name: 'publishedAt', title: 'Publisert', type: 'datetime', initialValue: () => new Date().toISOString() }),
    defineField({ name: 'validUntil', title: 'Gyldig til', type: 'datetime', description: 'Meldingen skjules automatisk etter dette.' }),
  ],
  preview: { select: { title: 'title', subtitle: 'message' } },
})

export const redirect = defineType({
  name: 'redirect',
  title: 'Omdirigering',
  type: 'document',
  icon: TransferIcon,
  fields: [
    defineField({ name: 'source', title: 'Fra sti', type: 'string', validation: (rule) => rule.required().custom((v) => (v?.startsWith('/') ? true : 'Må starte med /')) }),
    defineField({ name: 'destination', title: 'Til sti/URL', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'permanent', title: 'Permanent (301)', type: 'boolean', initialValue: true }),
    defineField({ name: 'reason', title: 'Grunn', type: 'string', readOnly: true }),
  ],
  preview: {
    select: { source: 'source', destination: 'destination', permanent: 'permanent' },
    prepare: ({ source, destination, permanent }) => ({ title: source, subtitle: `${permanent ? '301' : '302'} → ${destination}` }),
  },
})
