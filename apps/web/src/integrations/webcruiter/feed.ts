import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'

export type JobPosting = { title: string; url: string; deadline?: string }

const decode = (s: string) =>
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').trim()

/** Parses the Webcruiter RSS feed. Cached for an hour. */
export async function getJobPostings(feedUrl: string, filter?: string | null): Promise<JobPosting[]> {
  'use cache'
  cacheLife('hours')
  cacheTag('webcruiter')

  const res = await fetch(feedUrl, { signal: AbortSignal.timeout(5000) })
  if (!res.ok) return []
  const xml = await res.text()
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
    const tag = (name: string) => item!.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1]
    return { title: decode(tag('title') ?? ''), url: decode(tag('link') ?? ''), deadline: tag('pubDate') ? decode(tag('pubDate')!) : undefined }
  })
  const f = filter?.toLowerCase()
  return items.filter((i) => i.title && (!f || i.title.toLowerCase().includes(f)))
}
