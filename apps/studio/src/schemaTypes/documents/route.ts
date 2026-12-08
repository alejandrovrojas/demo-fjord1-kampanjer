import { defineArrayMember, defineField, defineType } from 'sanity'
import { TransferIcon } from '@sanity/icons/Transfer'
import { commonGroups, languageField, legacyFields, pathField } from '../shared/fields'
import { EnturLinesInput } from '../../components/entur-lines-input'
import { EnturStopInput } from '../../components/entur-stop-input'

const stopFields = [
  defineField({
    name: 'name',
    title: 'Navn',
    type: 'string',
    validation: (rule) => rule.required(),
  }),
  defineField({
    name: 'enturStopPlaceId',
    title: 'Entur StopPlace-ID',
    type: 'string',
    description:
      'NSR-ID, f.eks. NSR:StopPlace:58231. Fylles ut når du velger kai i søket over. Brukes til å hente avganger fra Entur.',
    validation: (rule) =>
      rule.regex(/^NSR:StopPlace:\d+$/).warning('Forventet format NSR:StopPlace:<nr>'),
  }),
  defineField({
    name: 'legacyStopId',
    title: 'Gammel stopp-ID',
    type: 'string',
    readOnly: true,
    description: 'ID brukt av den gamle Entur-proxyen (from/to i URL).',
  }),
  defineField({ name: 'location', title: 'Posisjon', type: 'geopoint' }),
]

/**
 * Stop fields get Entur search. Cast because inline object fields pick up `sanity` types from a second
 * pnpm copy (the CLI's, built for React 19.2.8) – the runtime component is the same.
 */
const stopInput = EnturStopInput as never

/** Samband / ferjestrekning. */
export const route = defineType({
  name: 'route',
  title: 'Samband',
  type: 'document',
  icon: TransferIcon,
  groups: [
    { name: 'content', title: 'Innhold', default: true },
    { name: 'data', title: 'Rutedata' },
    ...commonGroups.slice(1),
  ],
  fields: [
    languageField,
    defineField({
      name: 'title',
      title: 'Navn',
      type: 'string',
      group: 'content',
      validation: (rule) => rule.required(),
    }),
    { ...pathField, group: 'content' },
    defineField({
      name: 'county',
      title: 'Fylke',
      type: 'reference',
      to: [{ type: 'county' }],
      group: 'content',
    }),
    defineField({ name: 'routeNumber', title: 'Rutenummer', type: 'string', group: 'data' }),
    defineField({
      name: 'from',
      title: 'Fra',
      type: 'object',
      fields: stopFields,
      group: 'data',
      components: { input: stopInput },
    }),
    defineField({
      name: 'to',
      title: 'Til',
      type: 'object',
      fields: stopFields,
      group: 'data',
      components: { input: stopInput },
    }),
    defineField({
      name: 'intermediateStops',
      title: 'Mellomstopp',
      type: 'array',
      group: 'data',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'stop',
          fields: stopFields,
          components: { input: stopInput },
          preview: { select: { title: 'name', subtitle: 'enturStopPlaceId' } },
        }),
      ],
    }),
    defineField({
      name: 'enturLines',
      title: 'Entur-linjer',
      type: 'array',
      group: 'data',
      description:
        'Linjene i Entur som sambandet kjører. Gir stoppene og strekningene i fanen «Strekninger». Tomt = linjene mellom endestoppene blir funnet automatisk.',
      of: [defineArrayMember({ type: 'enturLine' })],
      // TS infers primitive-array props for `of: [enturLine]`; the field is an array of objects
      components: { input: EnturLinesInput as never },
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: 'operator',
      title: 'Operatør',
      type: 'string',
      group: 'data',
      initialValue: 'Fjord1 AS',
    }),
    defineField({
      name: 'authority',
      title: 'Oppdragsgiver',
      type: 'string',
      group: 'data',
      description: 'F.eks. Skyss, Kolumbus, Statens vegvesen',
    }),
    defineField({
      name: 'generalInfo',
      title: 'Generell informasjon',
      type: 'simplePortableText',
      group: 'content',
    }),
    defineField({
      name: 'tariffZone',
      title: 'Takstsone',
      type: 'reference',
      to: [{ type: 'tariffZone' }],
      group: 'data',
    }),
    defineField({
      name: 'vessels',
      title: 'Fartøy',
      type: 'array',
      group: 'data',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'vessel' }] })],
    }),
    defineField({
      name: 'timetables',
      title: 'Rutetider (PDF)',
      type: 'array',
      group: 'content',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'timetable',
          fields: [
            defineField({
              name: 'title',
              title: 'Tittel',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'file',
              title: 'Fil',
              type: 'file',
              options: { accept: 'application/pdf' },
            }),
            defineField({
              name: 'legacyUrl',
              title: 'Gammel fil-URL',
              type: 'url',
              readOnly: true,
            }),
          ],
          preview: { select: { title: 'title' } },
        }),
      ],
    }),
    defineField({
      name: 'pageBuilder',
      title: 'Ekstra innhold',
      type: 'pageBuilder',
      group: 'content',
    }),
    defineField({ name: 'seo', title: 'SEO', type: 'seo', group: 'seo' }),
    ...legacyFields,
  ],
  preview: {
    select: { title: 'title', county: 'county.title', language: 'language' },
    prepare: ({ title, county, language }) => ({
      title,
      subtitle: `${language?.toUpperCase() ?? '–'} · ${county ?? 'Uten fylke'}`,
    }),
  },
})
