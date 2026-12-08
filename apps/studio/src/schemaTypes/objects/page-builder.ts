import { defineArrayMember, defineType } from 'sanity'

/** Every block available in the page builder, grouped for the insert menu. */
export const PAGE_BUILDER_GROUPS = [
  { name: 'content', title: 'Innhold', of: ['richTextBlock', 'headingBlock', 'factBox', 'importantMessage', 'stepsBlock', 'keyFigures', 'tabsBlock', 'faqBlock'] },
  { name: 'layout', title: 'Layout', of: ['sectionBlock', 'cardGrid', 'bannerBlock', 'linkList', 'buttonsBlock'] },
  { name: 'media', title: 'Media', of: ['imageBlock', 'galleryBlock', 'videoBlock', 'downloadsBlock', 'htmlEmbed'] },
  { name: 'people', title: 'Personer', of: ['personList'] },
  {
    name: 'integrations',
    title: 'Integrasjoner',
    of: ['routeSearch', 'routeOverview', 'departures', 'trafficMessages', 'ticketPrices', 'servingInfo', 'mapBlock', 'vesselList', 'articleList', 'contentSearch', 'formBlock', 'jobListings'],
  },
] as const

export const PAGE_BUILDER_TYPES = PAGE_BUILDER_GROUPS.flatMap((g) => g.of)

export const pageBuilder = defineType({
  name: 'pageBuilder',
  title: 'Sidebygger',
  type: 'array',
  of: PAGE_BUILDER_TYPES.map((type) => defineArrayMember({ type })),
  options: {
    insertMenu: {
      filter: true,
      groups: PAGE_BUILDER_GROUPS.map(({ name, title, of }) => ({ name, title, of: [...of] })),
      views: [{ name: 'list' }],
    },
  },
})
