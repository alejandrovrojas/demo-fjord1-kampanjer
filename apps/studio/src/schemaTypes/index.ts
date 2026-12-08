import type { SchemaTypeDefinition } from 'sanity'
// Documents
import { page } from './documents/page'
import { article } from './documents/article'
import { route } from './documents/route'
import { routeLeg, enturLeg, enturLine, enturStop } from './documents/route-leg'
import { county } from './documents/county'
import { banner } from './documents/banner'
import { campaign } from './documents/campaign'
import { vessel } from './documents/vessel'
import { person, faqItem } from './documents/people-faq'
import { tariffZone, trafficMessage, redirect } from './documents/tariff-traffic-redirect'
// Singletons
import { siteSettings, navigation, footer } from './singletons'
// Objects
import { figure } from './objects/figure'
import { link, cta } from './objects/link'
import { seo } from './objects/seo'
import { portableText, simplePortableText } from './objects/portable-text'
import { table } from './objects/table'
import { pageBuilder } from './objects/page-builder'
// Blocks
import { richTextBlock } from './blocks/rich-text'
import { headingBlock } from './blocks/heading'
import { sectionBlock, sectionColumn } from './blocks/section'
import { imageBlock, galleryBlock } from './blocks/image'
import { card, cardGrid, bannerBlock } from './blocks/cards'
import { linkItem, linkList, buttonsBlock, downloadsBlock } from './blocks/links'
import { factBox, importantMessage, keyFigures, stepsBlock, faqBlock, personList, tabsBlock } from './blocks/editorial'
import { videoBlock, htmlEmbed } from './blocks/media'
import {
  routeSearch, routeOverview, departures, trafficMessages, ticketPrices, servingInfo, mapBlock,
  vesselList, articleList, contentSearch, formBlock, jobListings,
} from './blocks/integrations'

export const schemaTypes: SchemaTypeDefinition[] = [
  page, article, route, routeLeg, county, vessel, person, faqItem, tariffZone, trafficMessage, redirect, banner, campaign,
  siteSettings, navigation, footer,
  enturLine, enturLeg, enturStop,
  figure, link, cta, seo, portableText, simplePortableText, table, pageBuilder,
  richTextBlock, headingBlock, sectionBlock, sectionColumn, imageBlock, galleryBlock, card, cardGrid, bannerBlock,
  linkItem, linkList, buttonsBlock, downloadsBlock, factBox, importantMessage, keyFigures, stepsBlock, faqBlock,
  personList, tabsBlock, videoBlock, htmlEmbed,
  routeSearch, routeOverview, departures, trafficMessages, ticketPrices, servingInfo, mapBlock, vesselList,
  articleList, contentSearch, formBlock, jobListings,
]

export const SINGLETON_TYPES = new Set(['siteSettings', 'navigation', 'footer'])
