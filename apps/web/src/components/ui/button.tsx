import { stegaClean } from 'next-sanity'
import { cn } from '@/lib/cn'
import { SanityLink } from './sanity-link'
import type { SanityLinkValue } from '@/sanity/types'

const variants = {
  primary: 'bg-brand-700 text-white hover:bg-brand-900',
  secondary: 'border-2 border-brand-700 text-brand-700 hover:bg-brand-50',
  text: 'text-brand-700 underline underline-offset-4 hover:text-brand-900 px-0',
}

export type ButtonVariant = keyof typeof variants

export const buttonClass = (variant: ButtonVariant = 'primary', className?: string) =>
  cn(
    'inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-semibold transition-colors',
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700',
    variants[variant],
    className,
  )

type ButtonLinkProps = { link: SanityLinkValue | null | undefined; label: string | null; style?: string | null; 'data-sanity'?: string }

export function ButtonLink({ link, label, style, 'data-sanity': dataSanity }: ButtonLinkProps) {
  const variant = (stegaClean(style) as ButtonVariant | undefined) ?? 'primary'
  return (
    <SanityLink link={link} className={buttonClass(variants[variant] ? variant : 'primary')} data-sanity={dataSanity}>
      {label}
    </SanityLink>
  )
}
