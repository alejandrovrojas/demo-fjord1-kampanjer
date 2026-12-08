import Link from 'next/link'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { buttonClass } from '@/components/ui/button'

/** 404 – bilingual because the locale is not known to not-found boundaries. */
export default function NotFound() {
  return (
    <main id="main" className="flex flex-1 items-center py-24">
      <Container size="narrow" className="space-y-6 text-center">
        <p className="text-6xl font-black text-brand-700">404</p>
        <Heading as="h1">Fann ikkje sida · Page not found</Heading>
        <p className="text-lg text-slate-700">Sida du leitar etter finst ikkje eller er flytta. · The page you are looking for does not exist or has moved.</p>
        <div className="flex justify-center gap-3">
          <Link href="/" className={buttonClass('primary')}>Til framsida</Link>
          <Link href="/eng" className={buttonClass('secondary')}>Front page (English)</Link>
        </div>
      </Container>
    </main>
  )
}
