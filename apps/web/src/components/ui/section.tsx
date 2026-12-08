import { stegaClean } from 'next-sanity'
import { cn } from '@/lib/cn'

export type Theme = 'default' | 'light_blue' | 'yellow' | 'dark_blue'

const themes: Record<Theme, string> = {
  default: '',
  light_blue: 'bg-sky-50',
  yellow: 'bg-amber-100',
  dark_blue: 'bg-brand-900 text-white',
}

type Props = { children: React.ReactNode; theme?: string | null; className?: string; as?: 'section' | 'div' }

/** Vertical rhythm + optional themed background. All page-builder blocks render inside one. */
export function Section({ children, theme, className, as: Tag = 'section' }: Props) {
  const t = (stegaClean(theme) as Theme | undefined) ?? 'default'
  return <Tag className={cn(themes[t] ?? '', t !== 'default' ? 'py-12 sm:py-16' : 'py-6 sm:py-8', className)}>{children}</Tag>
}
