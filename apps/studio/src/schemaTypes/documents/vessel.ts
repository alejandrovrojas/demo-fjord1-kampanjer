import { defineField, defineType } from 'sanity'
import { RocketIcon } from '@sanity/icons/Rocket'

export const VESSEL_AMENITIES = [
  { title: 'Automat', value: 'vendingMachine' },
  { title: 'Selvbetjent kiosk', value: 'selfServiceKiosk' },
  { title: 'Kiosk', value: 'kiosk' },
] as const

/** Fartøy – structured data shared across languages (labels are translated in the frontend). */
export const vessel = defineType({
  name: 'vessel',
  title: 'Fartøy',
  type: 'document',
  icon: RocketIcon,
  fields: [
    defineField({ name: 'name', title: 'Navn', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'image', title: 'Bilde', type: 'figure' }),
    defineField({
      name: 'amenities',
      title: 'Serveringstilbud',
      type: 'array',
      of: [{ type: 'string' }],
      options: { list: [...VESSEL_AMENITIES], layout: 'grid' },
    }),
    defineField({ name: 'phone', title: 'Telefon', type: 'string' }),
    defineField({
      name: 'specs',
      title: 'Tekniske data',
      type: 'object',
      options: { collapsible: true, collapsed: true },
      fields: [
        defineField({ name: 'built', title: 'Byggeår', type: 'number' }),
        defineField({ name: 'cars', title: 'PBE (biler)', type: 'number' }),
        defineField({ name: 'passengers', title: 'Passasjerer', type: 'number' }),
        defineField({ name: 'length', title: 'Lengde (m)', type: 'number' }),
        defineField({ name: 'propulsion', title: 'Fremdrift', type: 'string', description: 'F.eks. batteri, LNG, diesel' }),
      ],
    }),
    defineField({ name: 'legacySpecs', title: 'Data fra gammel fartøyliste', type: 'array', of: [{ type: 'string' }], readOnly: true }),
  ],
  preview: { select: { title: 'name', media: 'image' } },
})
