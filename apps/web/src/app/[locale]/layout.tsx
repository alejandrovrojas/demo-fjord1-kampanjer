import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import { locale as rootLocale } from 'next/root-params'
import { Suspense } from 'react'
import { VisualEditing } from 'next-sanity/visual-editing'
import { SanityLive } from '@/sanity/live'
import { ExitPreview } from '@/components/layout/exit-preview.client'
import { HTML_LANG, LOCALES, isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionary'
import '../globals.css'

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-sans' })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.fjord1.no'),
  title: { default: 'Fjord1', template: '%s | Fjord1' },
}

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

/** Draft-mode dependent parts live in their own Suspense boundary so the shell stays static. */
async function LivePreview() {
  const { isEnabled } = await draftMode()
  return (
    <>
      <SanityLive includeDrafts={isEnabled} />
      {isEnabled && <VisualEditing />}
      {isEnabled && <ExitPreview />}
    </>
  )
}

export default async function RootLayout({ children }: LayoutProps<'/[locale]'>) {
  // Root params are known at build time (generateStaticParams) – no runtime data, no blocking.
  const locale = await rootLocale()
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  return (
    <html lang={HTML_LANG[locale]} className={inter.variable}>
      <body className="flex min-h-dvh flex-col bg-white font-sans text-slate-900 antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">
          {t.skipToContent}
        </a>
        {children}
        <Suspense fallback={null}>
          <LivePreview />
        </Suspense>
      </body>
    </html>
  )
}
