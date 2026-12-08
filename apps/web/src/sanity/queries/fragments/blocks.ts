/**
 * One projection per page-builder block. Adding a block = add its fragment here,
 * its schema in the Studio and its component in the registry.
 */
import { imageFragment, linkFragment, portableTextFragment, simpleTextFragment } from './shared'

export const richTextBlockFragment = /* groq */ `content[]{ ${portableTextFragment} }`
export const headingBlockFragment = /* groq */ `heading, intro[]{ ${simpleTextFragment} }`
export const imageBlockFragment = /* groq */ `size, image{ ${imageFragment} }`
export const galleryBlockFragment = /* groq */ `heading, display, images[]{ _key, ${imageFragment} }`
export const cardGridFragment = /* groq */ `
  heading, intro[]{ ${simpleTextFragment} }, columns, variant,
  cards[]{ _key, title, text[]{ ${simpleTextFragment} }, image{ ${imageFragment} }, link{ ${linkFragment} } }
`
/** Banner content – the same on inline banners and saved `banner` documents. */
const bannerContentFragment = /* groq */ `
  tagline, title, text[]{ ${simpleTextFragment} }, imagePosition, textAlign, theme,
  image{ ${imageFragment} }, link{ ${linkFragment} }
`
export const bannerBlockFragment = /* groq */ `
  ${bannerContentFragment},
  "saved": banner->{ _id, ${bannerContentFragment} }
`
export const linkListFragment = /* groq */ `heading, links[]{ _key, label, description, link{ ${linkFragment} } }`
export const buttonsBlockFragment = /* groq */ `align, buttons[]{ _key, label, style, link{ ${linkFragment} } }`
export const downloadsBlockFragment = /* groq */ `
  heading, files[]{ _key, title, legacyUrl, "url": file.asset->url, "size": file.asset->size, "extension": file.asset->extension }
`
export const factBoxFragment = /* groq */ `heading, theme, content[]{ ${simpleTextFragment} }`
export const importantMessageFragment = /* groq */ `heading, severity, content[]{ ${simpleTextFragment} }, link{ ${linkFragment} }`
export const keyFiguresFragment = /* groq */ `heading, theme, figures[]{ _key, value, label }`
export const stepsBlockFragment = /* groq */ `
  heading, intro[]{ ${simpleTextFragment} }, steps[]{ _key, title, content[]{ ${simpleTextFragment} }, image{ ${imageFragment} } }
`
export const faqBlockFragment = /* groq */ `heading, items[]{ _key, ...@->{ _id, question, answer[]{ ${portableTextFragment} } } }`
export const personListFragment = /* groq */ `heading, people[]{ _key, ...@->{ _id, name, role, email, phone, image{ ${imageFragment} } } }`
export const tabsBlockFragment = /* groq */ `tabs[]{ _key, label, content[]{ ${portableTextFragment} } }`
export const videoBlockFragment = /* groq */ `
  heading, provider, youtubeUrl, caption, poster{ ${imageFragment} },
  "mux": muxVideo.asset->{ playbackId, "aspectRatio": data.aspect_ratio }
`
export const htmlEmbedFragment = /* groq */ `label, html`

// Integration blocks – their live data is fetched by the block component itself
export const routeSearchFragment = /* groq */ `heading, placeholder`
export const routeOverviewFragment = /* groq */ `heading, "countyId": county._ref`
export const departuresFragment = /* groq */ `heading, limit, "routeId": route._ref`
export const trafficMessagesFragment = /* groq */ `heading, scope`
export const ticketPricesFragment = /* groq */ `heading, "tariffZoneId": tariffZone._ref`
export const servingInfoFragment = /* groq */ `heading, "routeId": route._ref`
export const mapBlockFragment = /* groq */ `heading, mode, location`
export const vesselListFragment = /* groq */ `heading`
export const articleListFragment = /* groq */ `heading, limit, showLoadMore`
export const contentSearchFragment = /* groq */ `heading`
export const formBlockFragment = /* groq */ `heading, formType, intro[]{ ${simpleTextFragment} }, successMessage[]{ ${simpleTextFragment} }`
export const jobListingsFragment = /* groq */ `heading, feedUrl, filter`

/** Blocks allowed inside section columns. */
const columnBlocks = /* groq */ `
  _type == "richTextBlock" => { ${richTextBlockFragment} },
  _type == "headingBlock" => { ${headingBlockFragment} },
  _type == "imageBlock" => { ${imageBlockFragment} },
  _type == "cardGrid" => { ${cardGridFragment} },
  _type == "bannerBlock" => { ${bannerBlockFragment} },
  _type == "linkList" => { ${linkListFragment} },
  _type == "buttonsBlock" => { ${buttonsBlockFragment} },
  _type == "videoBlock" => { ${videoBlockFragment} },
  _type == "factBox" => { ${factBoxFragment} },
  _type == "keyFigures" => { ${keyFiguresFragment} },
  _type == "faqBlock" => { ${faqBlockFragment} },
  _type == "downloadsBlock" => { ${downloadsBlockFragment} },
  _type == "htmlEmbed" => { ${htmlEmbedFragment} },
  _type == "personList" => { ${personListFragment} }
`

export const pageBuilderFragment = /* groq */ `
  pageBuilder[]{
    _key,
    _type,
    ${columnBlocks},
    _type == "sectionBlock" => { heading, theme, layout, columns[]{ _key, content[]{ _key, _type, ${columnBlocks} } } },
    _type == "galleryBlock" => { ${galleryBlockFragment} },
    _type == "importantMessage" => { ${importantMessageFragment} },
    _type == "stepsBlock" => { ${stepsBlockFragment} },
    _type == "tabsBlock" => { ${tabsBlockFragment} },
    _type == "routeSearch" => { ${routeSearchFragment} },
    _type == "routeOverview" => { ${routeOverviewFragment} },
    _type == "departures" => { ${departuresFragment} },
    _type == "trafficMessages" => { ${trafficMessagesFragment} },
    _type == "ticketPrices" => { ${ticketPricesFragment} },
    _type == "servingInfo" => { ${servingInfoFragment} },
    _type == "mapBlock" => { ${mapBlockFragment} },
    _type == "vesselList" => { ${vesselListFragment} },
    _type == "articleList" => { ${articleListFragment} },
    _type == "contentSearch" => { ${contentSearchFragment} },
    _type == "formBlock" => { ${formBlockFragment} },
    _type == "jobListings" => { ${jobListingsFragment} }
  }
`
