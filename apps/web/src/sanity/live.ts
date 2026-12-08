import 'server-only'
import { cookies, draftMode } from 'next/headers'
import {
  defineLive,
  resolvePerspectiveFromCookies,
  resolveVariantFromCookies,
  type LivePerspective,
  type StrictDefinedFetchType,
} from 'next-sanity/live'
import { client } from './client'

const token = process.env.SANITY_API_READ_TOKEN

export const { sanityFetch, SanityLive } = defineLive({
  client,
  serverToken: token,
  browserToken: token,
  strict: true,
})

/** The app's single `'use cache'` boundary for Sanity data. */
export const cachedSanity: StrictDefinedFetchType = async (options) => {
  'use cache'
  return sanityFetch(options)
}

export interface FetchOptions {
  perspective: LivePerspective
  variant?: string
  stega: boolean
}

export const PUBLISHED: FetchOptions = { perspective: 'published', stega: false }

/** Resolve draft-mode dependent options outside `'use cache'` boundaries. */
export async function getFetchOptions(): Promise<FetchOptions> {
  const { isEnabled } = await draftMode()
  if (!isEnabled) return PUBLISHED
  const jar = await cookies()
  const perspective = await resolvePerspectiveFromCookies({ cookies: jar })
  const variant = await resolveVariantFromCookies({ cookies: jar })
  return { perspective: perspective ?? 'drafts', variant, stega: true }
}
