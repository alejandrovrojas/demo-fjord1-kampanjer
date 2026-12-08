import { defineField, defineType } from 'sanity'
import { SearchIcon } from '@sanity/icons/Search'
import { ClockIcon } from '@sanity/icons/Clock'
import { BellIcon } from '@sanity/icons/Bell'
import { CreditCardIcon } from '@sanity/icons/CreditCard'
import { IceCreamIcon } from '@sanity/icons/IceCream'
import { PinIcon } from '@sanity/icons/Pin'
import { RocketIcon } from '@sanity/icons/Rocket'
import { EarthGlobeIcon } from '@sanity/icons/EarthGlobe'
import { DocumentsIcon } from '@sanity/icons/Documents'
import { EnvelopeIcon } from '@sanity/icons/Envelope'
import { CaseIcon } from '@sanity/icons/Case'
import { blockPreview, headingField } from './shared'

/** Rutesøk – route search widget (Entur-backed). */
export const routeSearch = defineType({
  name: 'routeSearch',
  title: 'Rutesøk',
  type: 'object',
  icon: SearchIcon,
  fields: [
    headingField,
    defineField({ name: 'placeholder', title: 'Plassholdertekst', type: 'string' }),
  ],
  preview: blockPreview('Rutesøk'),
})

/** Ruteoversikt – list of routes, optionally filtered by county. */
export const routeOverview = defineType({
  name: 'routeOverview',
  title: 'Ruteoversikt',
  type: 'object',
  icon: EarthGlobeIcon,
  fields: [
    headingField,
    defineField({
      name: 'county',
      title: 'Fylke',
      type: 'reference',
      to: [{ type: 'county' }],
      description: 'Tomt = alle samband gruppert per fylke.',
    }),
  ],
  preview: blockPreview('Ruteoversikt'),
})

/** Live departures for the current route (or a chosen one) from Entur. */
export const departures = defineType({
  name: 'departures',
  title: 'Avganger',
  type: 'object',
  icon: ClockIcon,
  fields: [
    headingField,
    defineField({
      name: 'route',
      title: 'Samband',
      type: 'reference',
      to: [{ type: 'route' }],
      description: 'Tomt = sambandet siden hører til.',
    }),
    defineField({ name: 'limit', title: 'Antall avganger', type: 'number', initialValue: 10 }),
  ],
  preview: blockPreview('Avganger'),
})

export const trafficMessages = defineType({
  name: 'trafficMessages',
  title: 'Trafikkmeldinger',
  type: 'object',
  icon: BellIcon,
  fields: [
    headingField,
    defineField({
      name: 'scope',
      title: 'Utvalg',
      type: 'string',
      initialValue: 'all',
      options: { layout: 'radio', list: [
        { title: 'Alle samband', value: 'all' },
        { title: 'Kun dette sambandet', value: 'route' },
      ] },
    }),
  ],
  preview: blockPreview('Trafikkmeldinger'),
})

export const ticketPrices = defineType({
  name: 'ticketPrices',
  title: 'Billettpriser',
  type: 'object',
  icon: CreditCardIcon,
  fields: [
    headingField,
    defineField({
      name: 'tariffZone',
      title: 'Takstsone',
      type: 'reference',
      to: [{ type: 'tariffZone' }],
      description: 'Tomt = takstsonen til sambandet.',
    }),
  ],
  preview: blockPreview('Billettpriser'),
})

/** Serveringstilbud – amenity matrix for the vessels on the route. */
export const servingInfo = defineType({
  name: 'servingInfo',
  title: 'Serveringstilbud',
  type: 'object',
  icon: IceCreamIcon,
  fields: [
    headingField,
    defineField({
      name: 'route',
      title: 'Samband',
      type: 'reference',
      to: [{ type: 'route' }],
      description: 'Tomt = sambandet siden hører til.',
    }),
  ],
  preview: blockPreview('Serveringstilbud'),
})

export const mapBlock = defineType({
  name: 'mapBlock',
  title: 'Kart',
  type: 'object',
  icon: PinIcon,
  fields: [
    headingField,
    defineField({
      name: 'mode',
      title: 'Visning',
      type: 'string',
      initialValue: 'allRoutes',
      options: { layout: 'radio', list: [
        { title: 'Alle samband', value: 'allRoutes' },
        { title: 'Dette sambandet', value: 'route' },
        { title: 'Egen posisjon', value: 'custom' },
      ] },
    }),
    defineField({ name: 'location', title: 'Posisjon', type: 'geopoint', hidden: ({ parent }) => parent?.mode !== 'custom' }),
  ],
  preview: blockPreview('Kart'),
})

export const vesselList = defineType({
  name: 'vesselList',
  title: 'Fartøyliste',
  type: 'object',
  icon: RocketIcon,
  fields: [headingField],
  preview: blockPreview('Fartøyliste'),
})

/** Artikkelliste – latest news (replaces the Netgen ajax news collection). */
export const articleList = defineType({
  name: 'articleList',
  title: 'Artikkelliste',
  type: 'object',
  icon: DocumentsIcon,
  fields: [
    headingField,
    defineField({ name: 'limit', title: 'Antall artikler', type: 'number', initialValue: 9 }),
    defineField({ name: 'showLoadMore', title: 'Vis «last flere»', type: 'boolean', initialValue: true }),
  ],
  preview: blockPreview('Artikkelliste'),
})

export const contentSearch = defineType({
  name: 'contentSearch',
  title: 'Søk',
  type: 'object',
  icon: SearchIcon,
  fields: [headingField],
  preview: blockPreview('Søk'),
})

/** Skjema – forms submitted as tickets to Freshservice via a Next.js server action. */
export const formBlock = defineType({
  name: 'formBlock',
  title: 'Skjema',
  type: 'object',
  icon: EnvelopeIcon,
  fields: [
    headingField,
    defineField({
      name: 'formType',
      title: 'Skjematype',
      type: 'string',
      options: { list: [
        { title: 'Tilbakemelding / kundeklage', value: 'feedback' },
        { title: 'Grupperegistrering', value: 'groupRegistration' },
        { title: 'Søknad om sponsormidler', value: 'sponsorApplication' },
      ] },
      validation: (rule) => rule.required(),
    }),
    defineField({ name: 'intro', title: 'Ingress', type: 'simplePortableText' }),
    defineField({ name: 'successMessage', title: 'Kvittering', type: 'simplePortableText' }),
  ],
  preview: blockPreview('Skjema', { title: 'formType' }),
})

/** Ledige stillinger – RSS feed from Webcruiter. */
export const jobListings = defineType({
  name: 'jobListings',
  title: 'Ledige stillinger',
  type: 'object',
  icon: CaseIcon,
  fields: [
    headingField,
    defineField({ name: 'feedUrl', title: 'Webcruiter RSS-URL', type: 'url', validation: (rule) => rule.required() }),
    defineField({ name: 'filter', title: 'Filter (søkeord)', type: 'string', description: 'F.eks. «Matros» for å vise kun relevante stillinger.' }),
  ],
  preview: blockPreview('Ledige stillinger'),
})
