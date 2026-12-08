import { NextResponse, type NextRequest } from 'next/server'

/**
 * Public URLs are kept identical to the old site: nynorsk at the root, English under /eng.
 * Internally every request is rewritten to /[locale]/… so layouts know the language.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  // Internal locale prefixes must never be public (duplicate content)
  const internal = pathname.match(/^\/(nn|en)(\/.*)?$/)
  if (internal) {
    const rest = internal[2] ?? ''
    const target = internal[1] === 'en' ? `/eng${rest}` : rest || '/'
    return NextResponse.redirect(new URL(target + search, request.url), 308)
  }

  const isEnglish = pathname === '/eng' || pathname.startsWith('/eng/')
  const rewritten = isEnglish ? `/en${pathname.slice(4)}` : `/nn${pathname === '/' ? '' : pathname}`
  return NextResponse.rewrite(new URL(rewritten + search, request.url))
}

export const config = {
  matcher: ['/((?!api|_next|studio|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|webp|avif|ico|css|js|txt|xml|woff2?)$).*)'],
}
