'use client'

import { useId, useState, type KeyboardEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import { cn } from '@/lib/cn'

type Tab = { id: string; label: string; content: React.ReactNode; /** Visual editing attribute for the tab button. */ dataSanity?: string }

/** Tabs whose initial tab comes from a query param (e.g. `?fane=prices`). Render inside <Suspense>. */
export function QueryTabs({ tabs, param, aliases = {} }: { tabs: Tab[]; param: string; aliases?: Record<string, string> }) {
  const value = useSearchParams().get(param) ?? undefined
  return <Tabs tabs={tabs} initialTab={value ? (aliases[value] ?? value) : undefined} />
}

/** WAI-ARIA tabs with arrow-key navigation. */
export function Tabs({ tabs, initialTab }: { tabs: Tab[]; initialTab?: string }) {
  const baseId = useId()
  const [active, setActive] = useState(() => (tabs.some((t) => t.id === initialTab) ? initialTab! : tabs[0]?.id))

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!delta) return
    const next = tabs[(index + delta + tabs.length) % tabs.length]!
    setActive(next.id)
    document.getElementById(`${baseId}-tab-${next.id}`)?.focus()
  }

  return (
    <div>
      <div role="tablist" className="flex flex-wrap gap-2 border-b border-slate-200">
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            id={`${baseId}-tab-${tab.id}`}
            role="tab"
            data-sanity={tab.dataSanity}
            type="button"
            aria-selected={active === tab.id}
            aria-controls={`${baseId}-panel-${tab.id}`}
            tabIndex={active === tab.id ? 0 : -1}
            onClick={() => setActive(tab.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              '-mb-px border-b-2 px-4 py-3 font-semibold transition-colors',
              active === tab.id ? 'border-brand-700 text-brand-900' : 'border-transparent text-slate-600 hover:text-brand-700',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`${baseId}-panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={active !== tab.id}
          className="py-6"
        >
          {tab.content}
        </div>
      ))}
    </div>
  )
}
