import { fileURLToPath } from 'node:url'
import path from 'node:path'

export const ORIGIN = 'https://www.fjord1.no'
export const USER_AGENT = 'fjord1-migration-poc/1.0 (+content inventory for CMS migration)'

export const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
export const DATA_DIR = path.join(ROOT_DIR, 'data')
export const RAW_DIR = path.join(DATA_DIR, 'raw')

export const paths = {
  pages: path.join(DATA_DIR, 'pages.json'),
  assets: path.join(DATA_DIR, 'assets.json'),
  inventory: path.join(DATA_DIR, 'block-inventory.json'),
  inventoryReport: path.join(DATA_DIR, 'block-inventory.md'),
  documents: path.join(DATA_DIR, 'documents.ndjson'),
  missingTranslations: path.join(DATA_DIR, 'missing-translations.md'),
  transformReport: path.join(DATA_DIR, 'transform-report.md'),
}

export const sanity = {
  projectId: process.env.SANITY_PROJECT_ID ?? '0a52r4gv',
  dataset: process.env.SANITY_DATASET ?? 'production',
  apiVersion: '2026-09-01',
}

/** Locale ids used in Sanity; `nn` is served at the root, `en` under /eng. */
export type Locale = 'nn' | 'en' | 'de'

export function localeFromPath(pathname: string): Locale {
  return pathname === '/eng' || pathname.startsWith('/eng/') ? 'en' : 'nn'
}
