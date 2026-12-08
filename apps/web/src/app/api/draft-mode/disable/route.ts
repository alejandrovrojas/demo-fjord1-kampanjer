import { draftMode } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  ;(await draftMode()).disable()
  // Back to the page the visitor was on – only same-site paths, never `//other-host`
  const redirect = request.nextUrl.searchParams.get('redirect')
  const target = redirect?.startsWith('/') && !redirect.startsWith('//') ? redirect : '/'
  return NextResponse.redirect(new URL(target, request.url))
}
