import { defineQuery } from 'next-sanity'
import { pageBuilderFragment } from './fragments/blocks'
import { imageFragment, linkFragment, portableTextFragment, seoFragment, simpleTextFragment } from './fragments/shared'

const ROUTABLE = `["page", "article", "route", "county"]`

const vesselFragment = /* groq */ `_id, name, amenities, phone, specs, image{ ${imageFragment} }`
const tariffZoneFragment = /* groq */ `_id, zone, validFrom, prices[]{ _key, category, amount }`

/** Everything needed to render one URL. Type-specific fields via conditional projections. */
export const DOCUMENT_BY_PATH_QUERY = defineQuery(`
  *[_type in ${ROUTABLE} && slug.current == $path][0]{
    _id,
    _type,
    title,
    language,
    "path": slug.current,
    ${seoFragment},
    "translations": *[_type == "translation.metadata" && references(^._id)][0].translations[]{
      language,
      "path": value->slug.current
    },
    _type == "page" => {
      lead[]{ ${simpleTextFragment} },
      heroImage{ ${imageFragment} },
      "parent": parent->{ title, "path": slug.current },
      ${pageBuilderFragment}
    },
    _type == "article" => {
      publishedAt,
      lead[]{ ${simpleTextFragment} },
      mainImage{ ${imageFragment} },
      body[]{ ${portableTextFragment} },
      ${pageBuilderFragment}
    },
    _type == "route" => {
      routeNumber,
      operator,
      authority,
      from,
      to,
      intermediateStops[]{ _key, name, enturStopPlaceId, legacyStopId },
      "enturLineIds": enturLines[].lineId,
      generalInfo[]{ ${simpleTextFragment} },
      "county": county->{ title, "path": slug.current },
      "tariffZone": tariffZone->{ ${tariffZoneFragment} },
      "vessels": vessels[]->{ ${vesselFragment} },
      timetables[]{ _key, title, legacyUrl, "url": file.asset->url },
      ${pageBuilderFragment},
      "legPages": *[_type == "routeLeg" && route._ref == ^._id]{
        _id,
        _type,
        title,
        layout,
        bothDirections,
        leg{ from{ id, name }, to{ id, name } },
        intro[]{ ${simpleTextFragment} },
        ${pageBuilderFragment}
      }
    },
    _type == "county" => {
      status,
      lead[]{ ${simpleTextFragment} },
      ${pageBuilderFragment}
    }
  }
`)

export const DOCUMENT_SEO_QUERY = defineQuery(`
  *[_type in ${ROUTABLE} && slug.current == $path][0]{
    _type,
    title,
    language,
    "path": slug.current,
    ${seoFragment},
    "fallbackImage": coalesce(mainImage, heroImage){ ${imageFragment} },
    "translations": *[_type == "translation.metadata" && references(^._id)][0].translations[]{
      language,
      "path": value->slug.current
    }
  }
`)

/** Old URLs differ only by case (/Berekraft vs /berekraft). Only used when the exact match fails. */
export const PATH_CASE_INSENSITIVE_QUERY = defineQuery(`
  *[_type in ${ROUTABLE} && lower(slug.current) == lower($path)][0].slug.current
`)

export const STATIC_PATHS_QUERY = defineQuery(`
  *[_type in ${ROUTABLE} && defined(slug.current)].slug.current
`)

export const LAYOUT_QUERY = defineQuery(`{
  "settings": *[_id == "siteSettings-" + $locale][0]{
    siteTitle,
    "homePath": homePage->slug.current,
    globalMessage{ heading, severity, content[]{ ${simpleTextFragment} }, link{ ${linkFragment} } }
  },
  "navigation": *[_id == "navigation-" + $locale][0]{
    primary[]{ _key, label, link{ ${linkFragment} } },
    expanded[]{ _key, label, link{ ${linkFragment} }, children[]{ _key, label, link{ ${linkFragment} } } }
  },
  "footer": *[_id == "footer-" + $locale][0]{
    companyInfo[]{ ${simpleTextFragment} },
    links[]{ _key, label, link{ ${linkFragment} } },
    social[]{ _key, platform, url }
  }
}`)

export const ARTICLE_LIST_QUERY = defineQuery(`
  *[_type == "article" && language == $locale && defined(slug.current)]
    | order(publishedAt desc, legacySortOrder asc, _createdAt desc) [0...120]{
      _id,
      title,
      publishedAt,
      "path": slug.current,
      "image": mainImage{ ${imageFragment} }
    }
`)

export const ROUTE_OVERVIEW_QUERY = defineQuery(`
  *[_type == "county" && language == $locale && status != "historic" && (!defined($countyId) || _id == $countyId)]
    | order(title asc){
      _id,
      title,
      "path": slug.current,
      "routes": *[_type == "route" && references(^._id)] | order(title asc){ _id, title, "path": slug.current }
    }
`)

/** Samband with the fields the "Frå → Til" search needs to build its stop index from Entur. */
export const ROUTE_SEARCH_QUERY = defineQuery(`
  *[_type == "route" && language == $locale && defined(slug.current)] | order(title asc){
    _id,
    title,
    "path": slug.current,
    "lineIds": enturLines[].lineId,
    from{ name, enturStopPlaceId },
    to{ name, enturStopPlaceId }
  }
`)

export const ROUTE_ENTUR_QUERY = defineQuery(`
  *[_type == "route" && _id == $id][0]{
    _id,
    title,
    from{ name, enturStopPlaceId },
    to{ name, enturStopPlaceId }
  }
`)

export const ROUTE_VESSELS_QUERY = defineQuery(`
  *[_type == "route" && _id == $id][0].vessels[]->{ ${vesselFragment} }
`)

export const TARIFF_ZONE_QUERY = defineQuery(`
  *[_type == "tariffZone" && _id == $id][0]{ ${tariffZoneFragment} }
`)

export const VESSELS_QUERY = defineQuery(`
  *[_type == "vessel"] | order(name asc){ ${vesselFragment} }
`)

export const TRAFFIC_MESSAGES_QUERY = defineQuery(`
  *[_type == "trafficMessage" && language == $locale && (!defined(validUntil) || dateTime(validUntil) > dateTime(now()))
    && (!defined($routeId) || $routeId in routes[]._ref)]
    | order(publishedAt desc)[0...20]{
      _id,
      title,
      message,
      severity,
      publishedAt,
      "routes": routes[]->{ title, "path": slug.current }
    }
`)

// Pages and FAQ answers a visitor can land on. FAQ items have no URL of their own, so they link to the page that embeds them.
const searchableFilter = /* groq */ `
  language == $locale && seo.noIndex != true && (
    (_type in ${ROUTABLE} && defined(slug.current)) ||
    (_type == "faqItem" && count(*[_type in ["page", "county"] && references(^._id)]) > 0)
  )
`
const searchKeywordFields = /* groq */ `[title, question, pt::text(lead), pt::text(body), pt::text(answer), pt::text(pageBuilder[].content[])]`
const searchHitFragment = /* groq */ `
  _id,
  _type,
  _score,
  "title": coalesce(title, question),
  "path": select(
    _type == "faqItem" => *[_type in ["page", "county"] && language == $locale && references(^._id)][0].slug.current,
    slug.current
  ),
  "excerpt": array::join(string::split(coalesce(pt::text(lead), pt::text(answer), pt::text(body), pt::text(pageBuilder[].content[]), ""), "")[0...220], "")
`

/**
 * Hybrid search, semantic-first: similarity on the dataset embeddings (see apps/studio/embeddings-projection.groq),
 * a nudge towards FAQ answers, and a light keyword signal for exact names. Keyword weight is kept low because
 * common words ("ferja", "om bord") otherwise drown the semantic signal. Weights tuned with `pnpm --filter web search:compare`.
 */
export const SEARCH_QUERY = defineQuery(`
  *[${searchableFilter}]
    | score(
      text::semanticSimilarity($q),
      boost(_type == "faqItem", 0.5),
      boost([title, question, pt::text(lead), pt::text(answer)] match text::query($term), 0.1)
    )
    | order(_score desc)[0...10]{ ${searchHitFragment} }
`)

/** Keyword-only search. Fallback while dataset embeddings are unavailable, and the baseline in scripts/search/compare.ts. */
export const KEYWORD_SEARCH_QUERY = defineQuery(`
  *[${searchableFilter} && ${searchKeywordFields} match text::query($term)]
    | score(boost([title, question] match text::query($term), 2), ${searchKeywordFields} match text::query($term))
    | order(_score desc)[0...10]{ ${searchHitFragment} }
`)

export const SITEMAP_QUERY = defineQuery(`
  *[_type in ${ROUTABLE} && defined(slug.current) && seo.noIndex != true]{
    "path": slug.current,
    _updatedAt,
    "translations": *[_type == "translation.metadata" && references(^._id)][0].translations[]{ language, "path": value->slug.current }
  }
`)

export const REDIRECTS_QUERY = defineQuery(`
  *[_type == "redirect" && defined(source) && defined(destination)]{ source, destination, permanent }
`)
