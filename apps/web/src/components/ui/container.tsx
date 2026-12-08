import { cn } from '@/lib/cn'

type Props = { children: React.ReactNode; className?: string; size?: 'narrow' | 'default' | 'wide' }

const sizes = { narrow: 'max-w-3xl', default: 'max-w-6xl', wide: 'max-w-7xl' }

export function Container({ children, className, size = 'default' }: Props) {
  return <div className={cn('mx-auto w-full px-4 sm:px-6', sizes[size], className)}>{children}</div>
}
