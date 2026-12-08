/**
 * App-facing Sanity types. Derived from TypeGen results wrapped in `StegaBranded`, because page data
 * is fetched with `stega: boolean` (visual editing in draft mode). Clean strings with `stegaClean`
 * before comparing them to literals.
 */
import type { StegaBranded } from '@sanity/client/stega'
import type {
  DOCUMENT_BY_PATH_QUERY_RESULT,
  LAYOUT_QUERY_RESULT,
  ROUTE_VESSELS_QUERY_RESULT,
  TARIFF_ZONE_QUERY_RESULT,
} from '@fjord1/sanity-types'

export type RoutableDocument = NonNullable<StegaBranded<DOCUMENT_BY_PATH_QUERY_RESULT>>
export type DocumentOf<T extends RoutableDocument['_type']> = Extract<RoutableDocument, { _type: T }>

export type PageBuilderBlock = NonNullable<DocumentOf<'page'>['pageBuilder']>[number]
export type BlockType = PageBuilderBlock['_type']
export type BlockOf<T extends BlockType> = Extract<PageBuilderBlock, { _type: T }>

type SectionColumns = NonNullable<BlockOf<'sectionBlock'>['columns']>
export type ColumnBlock = NonNullable<SectionColumns[number]['content']>[number]

export type SanityFigure = NonNullable<BlockOf<'imageBlock'>['image']>
export type SanityLinkValue = NonNullable<BlockOf<'bannerBlock'>['link']>

export type LayoutData = StegaBranded<LAYOUT_QUERY_RESULT>
export type TariffZone = StegaBranded<TARIFF_ZONE_QUERY_RESULT>
export type RouteVessels = StegaBranded<ROUTE_VESSELS_QUERY_RESULT>
