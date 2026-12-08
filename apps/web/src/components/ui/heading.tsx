import { cn } from '@/lib/cn'

type Level = 'h1' | 'h2' | 'h3' | 'h4'

const styles: Record<Level, string> = {
  h1: 'text-3xl sm:text-5xl font-bold tracking-tight',
  h2: 'text-2xl sm:text-3xl font-bold tracking-tight',
  h3: 'text-xl font-semibold',
  h4: 'text-lg font-semibold',
}

/** Semantic level is decided by context, never stored in Sanity. */
export function Heading({ as = 'h2', className, children, id }: { as?: Level; className?: string; children: React.ReactNode; id?: string }) {
  const Tag = as
  return <Tag id={id} className={cn('text-brand-900 text-balance', styles[as], className)}>{children}</Tag>
}
