import { NextResponse, type NextRequest } from 'next/server'
import { KEYWORD_SEARCH_QUERY, SEARCH_QUERY } from '@/sanity/queries'
import { cachedSanity } from '@/sanity/live'
import { isLocale } from '@/i18n/config'

/** Hybrid (keyword + semantic) search, falling back to keyword-only if embeddings are unavailable. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim().slice(0, 200) ?? ''
  const locale = request.nextUrl.searchParams.get('locale') ?? 'nn'
  if (q.length < 2 || !isLocale(locale)) return NextResponse.json([])
  const params = { locale, q, term: toKeywordTerm(q) }
  try {
    const { data } = await cachedSanity({ query: SEARCH_QUERY, params, perspective: 'published', stega: false })
    return NextResponse.json(data)
  } catch (error) {
    console.error('Semantic search failed, falling back to keyword search', error)
    const { data } = await cachedSanity({ query: KEYWORD_SEARCH_QUERY, params, perspective: 'published', stega: false })
    return NextResponse.json(data)
  }
}

/** Strip text::query syntax from user input and prefix-match the last word, so results update while typing. */
function toKeywordTerm(q: string) {
  const words = q.replace(/[*"\\\-]/g, ' ').split(/\s+/).filter(Boolean)
  return words.map((w, i) => (i === words.length - 1 ? `${w}*` : w)).join(' ')
}
