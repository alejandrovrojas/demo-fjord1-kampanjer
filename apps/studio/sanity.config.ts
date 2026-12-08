import { defineConfig, type Template } from 'sanity'
import { structureTool } from 'sanity/structure'
import { presentationTool } from 'sanity/presentation'
import { visionTool } from '@sanity/vision'
import { documentInternationalization } from '@sanity/document-internationalization'
import { muxInput } from 'sanity-plugin-mux-input'
import { schemaTypes, SINGLETON_TYPES } from './src/schemaTypes'
import { defaultDocumentNode, structure } from './src/structure'
import { DEFAULT_LOCALE, LOCALES, LOCALIZED_TYPES } from './src/config/locales'
import { resolve } from './src/presentation/resolve'
import { PREVIEW_ORIGIN } from './src/config/preview'

const projectId = process.env.SANITY_STUDIO_PROJECT_ID ?? 'cfeond31'
const dataset = process.env.SANITY_STUDIO_DATASET ?? 'production'

const localizedTypes: readonly string[] = LOCALIZED_TYPES

export default defineConfig({
  name: 'default',
  title: 'Fjord1',
  // No basePath here: on Vercel the build mounts the Studio under /studio via SANITY_STUDIO_BASEPATH
  // (vercel.json), and a workspace basePath would be appended to it (/studio/studio).
  projectId,
  dataset,
  plugins: [
    structureTool({ structure, defaultDocumentNode }),
    presentationTool({
      resolve,
      previewUrl: { origin: PREVIEW_ORIGIN, preview: '/', previewMode: { enable: '/api/draft-mode/enable' } },
    }),
    documentInternationalization({
      supportedLanguages: LOCALES.map(({ id, title }) => ({ id, title })),
      schemaTypes: [...LOCALIZED_TYPES],
    }),
    muxInput({ mp4_support: 'standard' }),
    visionTool({ defaultApiVersion: '2026-09-01' }),
  ],
  schema: {
    types: schemaTypes,
    templates: (prev): Template[] => [
      ...prev.filter((t) => !SINGLETON_TYPES.has(t.schemaType)),
      ...LOCALIZED_TYPES.flatMap((schemaType) =>
        LOCALES.map((locale) => ({
          id: `${schemaType}-${locale.id}`,
          title: `${schemaType} (${locale.title})`,
          schemaType,
          value: { language: locale.id },
        })),
      ),
      {
        id: 'page-child',
        title: 'Underside',
        schemaType: 'page',
        parameters: [
          { name: 'language', type: 'string' },
          { name: 'parentId', type: 'string' },
        ],
        value: ({ language, parentId }: { language: string; parentId: string }) => ({
          language,
          parent: { _type: 'reference', _ref: parentId },
        }),
      },
      {
        id: 'routeLeg-for-route',
        title: 'Strekningsside for samband',
        schemaType: 'routeLeg',
        parameters: [
          { name: 'language', type: 'string' },
          { name: 'routeId', type: 'string' },
          { name: 'fromId', type: 'string' },
          { name: 'fromName', type: 'string' },
          { name: 'toId', type: 'string' },
          { name: 'toName', type: 'string' },
        ],
        value: (p: { language: string; routeId: string; fromId: string; fromName: string; toId: string; toName: string }) => ({
          language: p.language,
          route: { _type: 'reference', _ref: p.routeId },
          leg: {
            _type: 'enturLeg',
            from: { _type: 'enturStop', id: p.fromId, name: p.fromName },
            to: { _type: 'enturStop', id: p.toId, name: p.toName },
          },
        }),
      },
    ],
  },
  document: {
    newDocumentOptions: (prev, { creationContext }) => {
      const withoutSingletons = prev.filter((item) => !SINGLETON_TYPES.has(item.templateId))
      if (creationContext.type !== 'global') return withoutSingletons
      return [
        ...withoutSingletons.filter((item) => !localizedTypes.includes(item.templateId) && !item.templateId.includes('-')),
        ...LOCALIZED_TYPES.map((type) => ({ templateId: `${type}-${DEFAULT_LOCALE}` })),
      ]
    },
    actions: (prev, { schemaType }) =>
      SINGLETON_TYPES.has(schemaType) ? prev.filter(({ action }) => action && ['publish', 'discardChanges', 'restore'].includes(action)) : prev,
  },
})
