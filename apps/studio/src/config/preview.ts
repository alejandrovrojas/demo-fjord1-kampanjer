/**
 * Origin of the Next.js site, used by Presentation and for "open on the website" links.
 * On Vercel the Studio is served from /studio on the same domain as the site; under
 * standalone `sanity dev` (port 3333) the site runs separately on localhost:3000.
 */
const sameOrigin =
  typeof window !== 'undefined' && window.location.port !== '3333' ? window.location.origin : 'http://localhost:3000'

export const PREVIEW_ORIGIN = process.env.SANITY_STUDIO_PREVIEW_ORIGIN ?? sameOrigin
