import Image from 'next/image'
import type { LayoutData } from '@/sanity/types'
import { Container } from '@/components/ui/container'
import { PortableText } from '@/components/ui/portable-text'
import { SanityLink } from '@/components/ui/sanity-link'

export function SiteFooter({ footer }: { footer: LayoutData['footer'] }) {
  return (
    <footer className="mt-16 bg-brand-900 py-12 text-white">
      <Container size="wide" className="grid gap-8 md:grid-cols-3">
        <Image src="/fjord1-logo-white.svg" alt="Fjord1" width={152} height={40} unoptimized className="h-10 w-auto" />
        <div className="space-y-3 text-sm text-sky-100">
          <PortableText value={footer?.companyInfo} prose={false} />
          <ul className="flex flex-wrap gap-4">
            {footer?.links?.map((l) => (
              <li key={l._key}><SanityLink link={l.link} className="underline hover:text-white">{l.label}</SanityLink></li>
            ))}
          </ul>
        </div>
        <ul className="flex gap-4 md:justify-end">
          {footer?.social?.map((s) => (
            <li key={s._key}>
              <a href={s.url ?? '#'} className="capitalize underline hover:text-sky-200" rel="noopener noreferrer" target="_blank">{s.platform}</a>
            </li>
          ))}
        </ul>
      </Container>
    </footer>
  )
}
