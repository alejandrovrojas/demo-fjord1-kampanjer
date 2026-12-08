import Link from 'next/link'
import { resolveLink } from '@/lib/resolve-link'
import type { SanityLinkValue } from '@/sanity/types'

type Props = Omit<React.ComponentProps<'a'>, 'href'> & { link: SanityLinkValue | null | undefined; fallbackHref?: string }

export function SanityLink({ link, children, fallbackHref, ...rest }: Props) {
  const resolved = resolveLink(link) ?? (fallbackHref ? { href: fallbackHref, external: false, newTab: false } : null)
  if (!resolved) return <span className={rest.className} data-sanity={(rest as { 'data-sanity'?: string })['data-sanity']}>{children}</span>
  if (resolved.external || resolved.newTab) {
    return (
      <a href={resolved.href} target={resolved.newTab ? '_blank' : undefined} rel={resolved.newTab ? 'noopener noreferrer' : undefined} {...rest}>
        {children}
      </a>
    )
  }
  return (
    <Link href={resolved.href} {...rest}>
      {children}
    </Link>
  )
}
