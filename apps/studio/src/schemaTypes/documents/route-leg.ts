import { defineField, defineType, type SanityClient } from 'sanity'
import { ArrowRightIcon } from '@sanity/icons/ArrowRight'
import { languageField } from '../shared/fields'
import { LegInput } from '../../components/leg-input'
import { LAYOUT_LABELS } from '../../entur/legs'

/** A stop place from Entur (NSR:StopPlace). Name is stored so previews and the website work without Entur. */
export const enturStop = defineType({
  name: 'enturStop',
  title: 'Stopp',
  type: 'object',
  fields: [
    defineField({
      name: 'id',
      title: 'NSR StopPlace-ID',
      type: 'string',
      validation: (rule) => rule.regex(/^NSR:StopPlace:\d+$/),
    }),
    defineField({ name: 'name', title: 'Navn', type: 'string' }),
  ],
})

/** One strekning on a samband, picked from its Entur network. */
export const enturLeg = defineType({
  name: 'enturLeg',
  title: 'Strekning',
  type: 'object',
  fields: [
    defineField({ name: 'from', title: 'Fra', type: 'enturStop' }),
    defineField({ name: 'to', title: 'Til', type: 'enturStop' }),
  ],
})

/** A line in Entur (e.g. SKY:Line:890). */
export const enturLine = defineType({
  name: 'enturLine',
  title: 'Entur-linje',
  type: 'object',
  fields: [
    defineField({
      name: 'lineId',
      title: 'Linje-ID',
      type: 'string',
      validation: (rule) => rule.required().regex(/^[A-Z]{3}:Line:[\w-]+$/),
    }),
    defineField({ name: 'name', title: 'Navn', type: 'string' }),
    defineField({ name: 'publicCode', title: 'Linjenummer', type: 'string' }),
  ],
  preview: {
    select: { name: 'name', lineId: 'lineId', code: 'publicCode' },
    prepare: ({ name, lineId, code }) => ({
      title: [code, name].filter(Boolean).join(' · ') || lineId,
      subtitle: lineId,
    }),
  },
})

type LegDoc = {
  _id: string
  language?: string
  route?: { _ref?: string }
  bothDirections?: boolean
  leg?: { from?: { id?: string }; to?: { id?: string } }
}

/** Another strekningsside on the same samband that already covers this strekning (either direction when relevant). */
async function findOverlap(client: SanityClient, doc: LegDoc) {
  const from = doc.leg?.from?.id
  const to = doc.leg?.to?.id
  if (!doc.route?._ref || !from || !to) return null
  const id = doc._id.replace(/^drafts\./, '')
  return client.fetch<{ title?: string } | null>(
    `*[_type == "routeLeg" && route._ref == $route && !(_id in [$id, "drafts." + $id]) && (
      (leg.from.id == $from && leg.to.id == $to) ||
      ((bothDirections || $both) && leg.from.id == $to && leg.to.id == $from)
    )][0]{ "title": coalesce(title, leg.from.name + " – " + leg.to.name) }`,
    { route: doc.route._ref, id, from, to, both: !!doc.bothDirections },
    { perspective: 'raw' },
  )
}

/**
 * Strekningsside – own content for one strekning on a samband. Shown on the samband page when a visitor
 * picks that strekning (`?from=…&to=…`). Strekningar without a page use the samband's content.
 */
export const routeLeg = defineType({
  name: 'routeLeg',
  title: 'Strekningsside',
  type: 'document',
  icon: ArrowRightIcon,
  groups: [
    { name: 'content', title: 'Innhold', default: true },
    { name: 'leg', title: 'Strekning' },
  ],
  fields: [
    languageField,
    defineField({
      name: 'route',
      title: 'Samband',
      type: 'reference',
      to: [{ type: 'route' }],
      group: 'leg',
      options: {
        disableNew: true,
        filter: ({ document }) => ({
          filter: 'language == $language',
          params: { language: document.language ?? 'nn' },
        }),
      },
      validation: (rule) =>
        rule.required().custom(async (ref, { document, getClient }) => {
          if (!ref?._ref || !document?.language) return true
          const language = await getClient({ apiVersion: '2026-09-01' }).fetch<string | null>(
            `*[_id == $id][0].language`,
            { id: ref._ref },
          )
          return (
            !language ||
            language === document.language ||
            'Sambandet må være på samme språk som strekningssiden.'
          )
        }),
    }),
    defineField({
      name: 'leg',
      title: 'Strekning',
      type: 'enturLeg',
      group: 'leg',
      description: 'Stoppene kommer fra Entur-linjene til sambandet.',
      components: { input: LegInput },
      validation: (rule) =>
        rule.custom(
          async (
            leg: { from?: { id?: string }; to?: { id?: string } } | undefined,
            { document, getClient },
          ) => {
            if (!leg?.from?.id || !leg.to?.id) return 'Velg både «Fra» og «Til».'
            const overlap = await findOverlap(
              getClient({ apiVersion: '2026-09-01' }),
              document as LegDoc,
            )
            return overlap ? `Strekningen har allerede en side: «${overlap.title}».` : true
          },
        ),
    }),
    defineField({
      name: 'bothDirections',
      title: 'Gjelder begge retninger',
      type: 'boolean',
      group: 'leg',
      initialValue: true,
      description: 'Vis samme innhold når noen reiser motsatt vei.',
    }),
    defineField({
      name: 'layout',
      title: 'Oppsett',
      type: 'string',
      group: 'content',
      initialValue: 'extend',
      options: {
        layout: 'radio',
        list: [
          {
            value: 'extend',
            title: `${LAYOUT_LABELS.extend} – innholdet under kommer før innholdet til sambandet`,
          },
          {
            value: 'replace',
            title: `${LAYOUT_LABELS.replace} – avganger og faner fra sambandet, men kun innholdet under`,
          },
          {
            value: 'custom',
            title: `${LAYOUT_LABELS.custom} – kun avganger og innholdet under (ingen faner eller sambandsinnhold)`,
          },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'title',
      title: 'Overskrift',
      type: 'string',
      group: 'content',
      description: 'Tomt = «Fra – Til».',
    }),
    defineField({
      name: 'intro',
      title: 'Ingress',
      type: 'simplePortableText',
      group: 'content',
      description: 'Kort, viktig informasjon for strekningen. Vises over avgangene.',
    }),
    defineField({ name: 'pageBuilder', title: 'Innhold', type: 'pageBuilder', group: 'content' }),
  ],
  preview: {
    select: {
      title: 'title',
      from: 'leg.from.name',
      to: 'leg.to.name',
      both: 'bothDirections',
      route: 'route.title',
      layout: 'layout',
      language: 'language',
    },
    prepare: ({ title, from, to, both, route, layout, language }) => ({
      title: title || `${from ?? '?'} ${both ? '↔' : '→'} ${to ?? '?'}`,
      subtitle: [language?.toUpperCase(), route, layout && LAYOUT_LABELS[layout]]
        .filter(Boolean)
        .join(' · '),
    }),
  },
})
