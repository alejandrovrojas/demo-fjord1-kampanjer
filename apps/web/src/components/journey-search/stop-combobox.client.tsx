'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react'
import { cn } from '@/lib/cn'
import type { JourneyStop } from './types'

type Props = {
  id: string
  label: string
  placeholder: string
  options: JourneyStop[]
  value: JourneyStop | null
  onSelect: (stop: JourneyStop) => void
  /** Shown in the list when nothing matches – or instead of the list when there are no options at all. */
  emptyText: string
  inputRef?: Ref<HTMLInputElement>
  icon: ReactNode
}

const normalize = (s: string) => s.toLocaleLowerCase('nb').trim()

/** Lower is better: starts with the query, a word starts with it, contains it, or the samband hint contains it. */
function rank(stop: JourneyStop, q: string) {
  const name = normalize(stop.name)
  if (name.startsWith(q)) return 0
  if (name.split(/[\s\-–/]+/).some((w) => w.startsWith(q))) return 1
  if (name.includes(q)) return 2
  if (stop.hint && normalize(stop.hint).includes(q)) return 3
  return -1
}

function Highlight({ text, query }: { text: string; query: string }) {
  const i = query ? normalize(text).indexOf(query) : -1
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-transparent font-bold text-brand-700">
        {text.slice(i, i + query.length)}
      </mark>
      {text.slice(i + query.length)}
    </>
  )
}

/**
 * Autocomplete for stops (WAI-ARIA 1.2 combobox). Opens on focus with every option; typing filters and
 * ranks. Arrow keys move, Enter/Tab picks, Escape closes and restores the chosen stop.
 */
export function StopCombobox({
  id,
  label,
  placeholder,
  options,
  value,
  onSelect,
  emptyText,
  inputRef,
  icon,
}: Props) {
  const listId = `${id}-list`
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)

  const q = normalize(query)
  const matches = useMemo(() => {
    if (!q) return options
    const ranked = options
      .map((stop) => ({ stop, score: rank(stop, q) }))
      .filter((m) => m.score >= 0)
      .sort((a, b) => a.score - b.score)
    // Matches on the samband name only help when no stop name matches ("sogn" → the stops on Sogn–Bergen)
    const byName = ranked.filter((m) => m.score < 3)
    return (byName.length ? byName : ranked).map((m) => m.stop)
  }, [options, q])

  // Keep the highlighted option in view while using the arrow keys
  useEffect(() => {
    if (open)
      listRef.current
        ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
        ?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const pick = (stop: JourneyStop | undefined) => {
    if (!stop) return
    setOpen(false)
    setQuery('')
    onSelect(stop)
  }

  const activeOption = open ? matches[active] : undefined

  return (
    <div className="relative">
      <div
        className={cn(
          'flex h-16 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 transition-shadow',
          'focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100',
        )}
      >
        <span className="shrink-0 text-brand-700" aria-hidden>
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <label
            htmlFor={id}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            {label}
          </label>
          <input
            ref={inputRef}
            id={id}
            role="combobox"
            autoComplete="off"
            spellCheck={false}
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeOption ? `${listId}-${activeOption.id}` : undefined}
            placeholder={placeholder}
            value={open ? query : (value?.name ?? '')}
            onFocus={() => {
              setQuery('')
              setActive(Math.max(0, value ? options.findIndex((o) => o.id === value.id) : 0))
              setOpen(true)
            }}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
              setOpen(true)
            }}
            onBlur={() => setOpen(false)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setOpen(true)
                setActive((a) => Math.min(a + 1, matches.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((a) => Math.max(a - 1, 0))
              } else if (e.key === 'Enter' && open) {
                e.preventDefault()
                pick(matches[active])
              } else if (e.key === 'Tab' && open && q) {
                pick(matches[active])
              } else if (e.key === 'Escape') {
                setOpen(false)
                setQuery('')
              }
            }}
            className="w-full truncate bg-transparent text-lg font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
          />
        </div>
      </div>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto overscroll-contain rounded-2xl bg-white py-2 text-slate-900 shadow-2xl ring-1 ring-slate-900/10"
        >
          {matches.length === 0 && <li className="px-4 py-3 text-slate-500">{emptyText}</li>}
          {matches.map((stop, i) => (
            <li
              key={stop.id}
              id={`${listId}-${stop.id}`}
              data-index={i}
              role="option"
              aria-selected={i === active}
              // mousedown, not click: runs before the input's blur closes the list
              onMouseDown={(e) => {
                e.preventDefault()
                pick(stop)
              }}
              onMouseMove={() => setActive(i)}
              className={cn(
                'flex cursor-pointer items-center gap-3 px-4 py-2.5',
                i === active && 'bg-brand-50',
              )}
            >
              <span
                className={cn(
                  'grid size-8 shrink-0 place-items-center rounded-full',
                  stop.id === value?.id ? 'bg-brand-700 text-white' : 'bg-brand-50 text-brand-700',
                )}
                aria-hidden
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10Z"
                    strokeLinejoin="round"
                  />
                  <circle cx="12" cy="11" r="2" />
                </svg>
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">
                  <Highlight text={stop.name} query={q} />
                </span>
                {stop.hint && (
                  <span className="block truncate text-sm text-slate-500">{stop.hint}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
