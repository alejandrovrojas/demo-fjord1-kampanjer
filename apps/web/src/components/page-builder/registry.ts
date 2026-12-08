import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'
import type { BlockType } from '@/sanity/types'
import type { BlockContext } from './types'

/**
 * Block registry. Each block is its own chunk (`next/dynamic`), so a page only loads
 * the code for the blocks it actually uses. Add a block: schema → fragment → component → one line here.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyBlock = ComponentType<{ block: any; context: BlockContext }>

export const blockRegistry: Record<BlockType, AnyBlock> = {
  // Content
  richTextBlock: dynamic(() => import('../blocks/rich-text')),
  headingBlock: dynamic(() => import('../blocks/heading')),
  factBox: dynamic(() => import('../blocks/fact-box')),
  importantMessage: dynamic(() => import('../blocks/important-message')),
  stepsBlock: dynamic(() => import('../blocks/steps')),
  keyFigures: dynamic(() => import('../blocks/key-figures')),
  tabsBlock: dynamic(() => import('../blocks/tabs')),
  faqBlock: dynamic(() => import('../blocks/faq')),
  // Layout
  sectionBlock: dynamic(() => import('../blocks/section')),
  cardGrid: dynamic(() => import('../blocks/card-grid')),
  bannerBlock: dynamic(() => import('../blocks/banner')),
  linkList: dynamic(() => import('../blocks/link-list')),
  buttonsBlock: dynamic(() => import('../blocks/buttons')),
  // Media
  imageBlock: dynamic(() => import('../blocks/image')),
  galleryBlock: dynamic(() => import('../blocks/gallery')),
  videoBlock: dynamic(() => import('../blocks/video')),
  downloadsBlock: dynamic(() => import('../blocks/downloads')),
  htmlEmbed: dynamic(() => import('../blocks/html-embed')),
  personList: dynamic(() => import('../blocks/person-list')),
  // Integrations
  routeSearch: dynamic(() => import('../blocks/route-search')),
  routeOverview: dynamic(() => import('../blocks/route-overview')),
  departures: dynamic(() => import('../blocks/departures')),
  trafficMessages: dynamic(() => import('../blocks/traffic-messages')),
  ticketPrices: dynamic(() => import('../blocks/ticket-prices')),
  servingInfo: dynamic(() => import('../blocks/serving-info')),
  mapBlock: dynamic(() => import('../blocks/map')),
  vesselList: dynamic(() => import('../blocks/vessel-list')),
  articleList: dynamic(() => import('../blocks/article-list')),
  contentSearch: dynamic(() => import('../blocks/content-search')),
  formBlock: dynamic(() => import('../blocks/form')),
  jobListings: dynamic(() => import('../blocks/job-listings')),
}
