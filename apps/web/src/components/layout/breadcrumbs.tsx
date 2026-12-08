import Link from 'next/link'

type Crumb = { title: string | null; path: string | null }

export function Breadcrumbs({ items, label = 'Brødsmular' }: { items: Crumb[]; label?: string }) {
  const crumbs = items.filter((c): c is { title: string; path: string } => !!c.title && !!c.path)
  if (!crumbs.length) return null
  return (
    <nav aria-label={label} className="text-sm">
      <ol className="flex flex-wrap items-center gap-2 text-slate-600">
        {crumbs.map((c, i) => (
          <li key={c.path} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            <Link href={c.path} className="hover:text-brand-700 hover:underline">{c.title}</Link>
          </li>
        ))}
      </ol>
    </nav>
  )
}
