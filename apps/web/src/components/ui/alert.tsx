import { stegaClean } from 'next-sanity'
import { cn } from '@/lib/cn'

const severities = {
  info: 'border-sky-600 bg-sky-50',
  warning: 'border-amber-500 bg-amber-50',
  critical: 'border-red-600 bg-red-50',
}

export function Alert({ severity, title, children, footer }: { severity?: string | null; title?: React.ReactNode; children?: React.ReactNode; footer?: React.ReactNode }) {
  const s = (stegaClean(severity) as keyof typeof severities | undefined) ?? 'warning'
  return (
    <div role={s === 'critical' ? 'alert' : 'status'} className={cn('rounded-lg border-l-4 p-4', severities[s] ?? severities.warning)}>
      {title && <p className="font-semibold text-slate-900">{title}</p>}
      {children && <div className="mt-1 text-slate-800">{children}</div>}
      {footer && <p className="mt-2 text-sm text-slate-600">{footer}</p>}
    </div>
  )
}
