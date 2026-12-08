'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type Hit = { _id: string; _type: string; title: string | null; path: string | null; excerpt: string | null }

/** Search-as-you-type against /api/search (hybrid keyword + semantic). */
export function SearchBox({ locale, label, placeholder, faqLabel }: { locale: string; label: string; placeholder: string; faqLabel: string }) {
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<Hit[]>([])

  const active = q.trim().length >= 2
  const visibleHits = active ? hits : []

  useEffect(() => {
    if (!active) return
    const ctrl = new AbortController()
    const t = setTimeout(() => {
      fetch(`/api/search?locale=${locale}&q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then(setHits)
        .catch(() => {})
    }, 200)
    return () => { clearTimeout(t); ctrl.abort() }
  }, [q, locale, active])

  return (
    <div role="search">
      <label htmlFor="content-search" className="sr-only">{label}</label>
      <input
        id="content-search"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-full border border-slate-300 px-6 py-3 text-lg focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700"
      />
      <ul aria-live="polite" className="mt-4 divide-y divide-slate-200">
        {visibleHits.map((h) => (
          <li key={h._id} className="py-3">
            {h._type === 'faqItem' && <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{faqLabel}</p>}
            <Link href={h.path ?? '#'} className="font-semibold text-brand-700 hover:underline">{h.title}</Link>
            {h.excerpt && <p className="text-sm text-slate-600">{h.excerpt}</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}
