import type { Locale } from '../lib/config.ts'
import type { CrawledPage } from '../crawl.ts'
import { newId, ref, type FigureValue, type SanityRef } from '../lib/sanity-values.ts'

export type SanityDoc = { _id: string; _type: string; [key: string]: unknown }

/** Shared entities discovered across pages (deduplicated). */
export class EntityRegistry {
  readonly docs = new Map<string, SanityDoc>()

  private upsert(key: string, create: () => SanityDoc): SanityDoc {
    let doc = this.docs.get(key)
    if (!doc) {
      doc = create()
      this.docs.set(key, doc)
    }
    return doc
  }

  faqItem(locale: Locale, question: string, answer: unknown[]): SanityRef {
    const doc = this.upsert(`faq:${locale}:${question.toLowerCase()}`, () => ({
      _id: newId(), _type: 'faqItem', language: locale, question, answer,
    }))
    return ref(doc._id, true)
  }

  person(locale: Locale, name: string, fields: { role?: string; email?: string; phone?: string; image?: FigureValue }): SanityRef {
    const doc = this.upsert(`person:${locale}:${name.toLowerCase()}`, () => ({
      _id: newId(), _type: 'person', language: locale, name, ...fields,
    }))
    return ref(doc._id, true)
  }

  /** Vessels are language-neutral: merge data found on NO and EN pages. */
  vessel(name: string, fields: { image?: FigureValue; amenities?: string[]; legacySpecs?: string[] } = {}): SanityRef {
    const doc = this.upsert(`vessel:${name.toLowerCase()}`, () => ({ _id: newId(), _type: 'vessel', name }))
    if (fields.image && !doc.image) doc.image = fields.image
    if (fields.amenities?.length) doc.amenities = fields.amenities
    if (fields.legacySpecs?.length && !doc.legacySpecs) {
      doc.legacySpecs = fields.legacySpecs
      doc.specs = parseVesselSpecs(fields.legacySpecs)
    }
    return ref(doc._id, true)
  }

  tariffZone(zone: number, prices: { category: string; amount: number }[], validFrom?: string): SanityRef {
    const doc = this.upsert(`tariff:${zone}`, () => ({ _id: newId(), _type: 'tariffZone', zone }))
    if (prices.length && !doc.prices) {
      doc.prices = prices.map((p, i) => ({ _type: 'price', _key: `p${i}`, ...p }))
      if (validFrom) doc.validFrom = validFrom
    }
    return ref(doc._id)
  }

  trafficMessage(locale: Locale, title: string, message: string, publishedAt?: string) {
    this.upsert(`traffic:${locale}:${title}:${message.slice(0, 60)}`, () => ({
      _id: newId(), _type: 'trafficMessage', language: locale, title, message, severity: 'warning',
      ...(publishedAt ? { publishedAt } : {}),
      routes: [{ _type: 'reference', _ref: `__routeByTitle:${locale}:${title}`, _key: newId().slice(0, 12) }],
    }))
  }
}

export type TransformContext = {
  page: CrawledPage
  locale: Locale
  entities: EntityRegistry
  notes: string[]
}

/** «Year built 2018», «Byggeår 2018», «PBE 120», «Passenger Capacity 296» → typed specs. */
export function parseVesselSpecs(cells: string[]) {
  const num = (re: RegExp) => {
    const cell = cells.find((c) => re.test(c))
    const n = cell?.match(/(\d[\d ]*)/)?.[1]
    return n ? Number(n.replace(/\s/g, '')) : undefined
  }
  const specs = {
    built: num(/year built|bygge[åa]r/i),
    cars: num(/\bPBE\b/i),
    passengers: num(/passenger|passasjer/i),
  }
  return Object.values(specs).filter((v) => typeof v === 'number').length ? specs : undefined
}
