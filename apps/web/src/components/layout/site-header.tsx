import Image from 'next/image'
import Link from 'next/link'
import type { LayoutData } from '@/sanity/types'
import { Container } from '@/components/ui/container'
import { SanityLink } from '@/components/ui/sanity-link'
import { getDictionary } from '@/i18n/dictionary'
import { LOCALE_PREFIX, type Locale } from '@/i18n/config'
import { MenuToggle } from './menu-toggle.client'

type Props = {
  locale: Locale
  navigation: LayoutData['navigation']
  /** Path of this page in the other language, if a translation exists. */
  alternatePath?: string | null
}

export function SiteHeader({ locale, navigation, alternatePath }: Props) {
  const t = getDictionary(locale)
  const otherLocale: Locale = locale === 'nn' ? 'en' : 'nn'
  const otherHref = alternatePath ?? (LOCALE_PREFIX[otherLocale] || '/')
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <Container size="wide" className="flex h-16 items-center gap-6">
        <Link href={LOCALE_PREFIX[locale] || '/'} className="shrink-0" aria-label={locale === 'en' ? 'Fjord1 – front page' : 'Fjord1 – til framsida'}>
          <Image src="/fjord1-logo.svg" alt="Fjord1" width={152} height={40} priority unoptimized className="h-8 w-auto sm:h-10" />
        </Link>
        <nav aria-label={t.menu} className="hidden flex-1 lg:block">
          <ul className="flex gap-6">
            {navigation?.primary?.map((item) => (
              <li key={item._key}>
                <SanityLink link={item.link} className="font-semibold text-slate-800 hover:text-brand-700">{item.label}</SanityLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-4">
          <Link href={otherHref} hrefLang={otherLocale === 'en' ? 'en-GB' : 'nn-NO'} className="text-sm font-semibold text-brand-700 hover:underline">
            {t.otherLanguage}
          </Link>
          <MenuToggle labels={{ open: t.menu, close: t.close }}>
            <Container size="wide" className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
              {navigation?.expanded?.map((group) => (
                <div key={group._key}>
                  <SanityLink link={group.link} className="text-lg font-bold text-brand-900 hover:underline">{group.label}</SanityLink>
                  <ul className="mt-3 space-y-2">
                    {group.children?.map((c) => (
                      <li key={c._key}>
                        <SanityLink link={c.link} className="text-slate-700 hover:text-brand-700 hover:underline">{c.label}</SanityLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </Container>
          </MenuToggle>
        </div>
      </Container>
    </header>
  )
}
