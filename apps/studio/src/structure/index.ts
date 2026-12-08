import type { DefaultDocumentNodeResolver, StructureBuilder, StructureResolver } from 'sanity/structure'
import type { ComponentType } from 'react'
import { CogIcon } from '@sanity/icons/Cog'
import { MenuIcon } from '@sanity/icons/Menu'
import { PanelLeftIcon } from '@sanity/icons/PanelLeft'
import { DocumentIcon } from '@sanity/icons/Document'
import { FolderIcon } from '@sanity/icons/Folder'
import { DocumentTextIcon } from '@sanity/icons/DocumentText'
import { TransferIcon } from '@sanity/icons/Transfer'
import { EarthGlobeIcon } from '@sanity/icons/EarthGlobe'
import { BellIcon } from '@sanity/icons/Bell'
import { HelpCircleIcon } from '@sanity/icons/HelpCircle'
import { UserIcon } from '@sanity/icons/User'
import { ArrowRightIcon } from '@sanity/icons/ArrowRight'
import { PresentationIcon } from '@sanity/icons/Presentation'
import { BulbOutlineIcon } from '@sanity/icons/BulbOutline'
import { RouteLegsView } from '../components/route-legs-view'
import { LOCALES, type LocaleId } from '../config/locales'

const API_VERSION = '2026-09-01'

function localizedSingleton(S: StructureBuilder, type: string, title: string, icon: ComponentType) {
  return S.listItem()
    .title(title)
    .icon(icon)
    .child(
      S.list()
        .title(title)
        .items(
          LOCALES.map((locale) =>
            S.listItem()
              .title(`${title} (${locale.title})`)
              .icon(icon)
              .child(S.document().schemaType(type).documentId(`${type}-${locale.id}`).title(`${title} (${locale.title})`)),
          ),
        ),
    )
}

/** Lists a localized type split by language. */
function byLanguage(S: StructureBuilder, type: string, title: string, icon: ComponentType) {
  return S.listItem()
    .title(title)
    .icon(icon)
    .child(
      S.list()
        .title(title)
        .items([
          ...LOCALES.map((locale) =>
            S.listItem()
              .title(locale.title)
              .icon(icon)
              .child(
                S.documentList()
                  .title(`${title} – ${locale.title}`)
                  .schemaType(type)
                  .apiVersion('2026-09-01')
                  .filter('_type == $type && language == $language')
                  .params({ type, language: locale.id })
                  .initialValueTemplates([S.initialValueTemplateItem(`${type}-${locale.id}`)]),
              ),
          ),
          S.divider(),
          S.listItem().title('Alle språk').icon(icon).child(S.documentTypeList(type).title(title)),
        ]),
    )
}

type PageNode = { _id: string; title?: string; childCount: number }

const CHILD_PAGES_QUERY = `*[_type == "page" && parent._ref == $parentId] | order(title asc){
  _id, title, "childCount": count(*[_type == "page" && parent._ref == ^._id])
}`

/** A page without subpages opens straight into the editor; one with subpages opens a folder (itself + children, recursively). */
function pageNode(S: StructureBuilder, id: string, language: LocaleId) {
  return async () => {
    const client = S.context.getClient({ apiVersion: API_VERSION })
    const children = await client.fetch<PageNode[]>(CHILD_PAGES_QUERY, { parentId: id }, { perspective: 'drafts' })
    const editor = S.document().schemaType('page').documentId(id)
    if (!children.length) return editor
    return S.list()
      .title('Undersider')
      .initialValueTemplates([S.initialValueTemplateItem('page-child', { language, parentId: id })])
      .items([
        S.listItem().id(id).title('Denne sida').icon(DocumentIcon).child(editor),
        S.divider(),
        ...children.map((child) =>
          S.listItem()
            .id(child._id)
            .title('Uten tittel')
            .icon(child.childCount ? FolderIcon : DocumentIcon)
            .child(pageNode(S, child._id, language)),
        ),
      ])
  }
}

/** Pages as a tree built from the `parent` reference, split by language. */
function pageTree(S: StructureBuilder) {
  return S.listItem()
    .title('Sider')
    .icon(DocumentIcon)
    .child(
      S.list()
        .title('Sider')
        .items([
          ...LOCALES.map((locale) =>
            S.listItem()
              .title(locale.title)
              .icon(FolderIcon)
              .child(
                S.documentList()
                  .title(`Sider – ${locale.title}`)
                  .schemaType('page')
                  .apiVersion(API_VERSION)
                  .filter('_type == "page" && language == $language && !defined(parent)')
                  .params({ language: locale.id })
                  .defaultOrdering([{ field: 'title', direction: 'asc' }])
                  .initialValueTemplates([S.initialValueTemplateItem(`page-${locale.id}`)])
                  .child((id) => pageNode(S, id, locale.id)()),
              ),
          ),
          S.divider(),
          S.listItem().title('Alle sider (flat)').icon(DocumentIcon).child(S.documentTypeList('page').title('Alle sider')),
        ]),
    )
}

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Innhold')
    .items([
      pageTree(S),
      byLanguage(S, 'article', 'Aktuelt', DocumentTextIcon),
      byLanguage(S, 'campaign', 'Kampanjer', BulbOutlineIcon),
      S.divider(),
      byLanguage(S, 'route', 'Samband', TransferIcon),
      byLanguage(S, 'routeLeg', 'Strekningssider', ArrowRightIcon),
      byLanguage(S, 'county', 'Fylke', EarthGlobeIcon),
      S.documentTypeListItem('vessel').title('Fartøy'),
      S.documentTypeListItem('tariffZone').title('Takstsoner'),
      byLanguage(S, 'trafficMessage', 'Trafikkmeldinger', BellIcon),
      S.divider(),
      byLanguage(S, 'faqItem', 'FAQ', HelpCircleIcon),
      byLanguage(S, 'person', 'Personer', UserIcon),
      byLanguage(S, 'banner', 'Bannere', PresentationIcon),
      S.divider(),
      localizedSingleton(S, 'navigation', 'Meny', MenuIcon),
      localizedSingleton(S, 'footer', 'Bunntekst', PanelLeftIcon),
      localizedSingleton(S, 'siteSettings', 'Innstillinger', CogIcon),
      S.documentTypeListItem('redirect').title('Omdirigeringer'),
    ])

/** Samband get a "Strekninger" tab next to the form: strekninger from Entur and their strekningssider. */
export const defaultDocumentNode: DefaultDocumentNodeResolver = (S, { schemaType }) =>
  schemaType === 'route'
    ? S.document().views([S.view.form().title('Innhold'), S.view.component(RouteLegsView).id('strekninger').title('Strekninger')])
    : S.document()
