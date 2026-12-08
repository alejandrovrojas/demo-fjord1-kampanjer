'use client'

import { useId, useMemo, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { legKey } from '@fjord1/entur'
import { MAX_DAYS_AHEAD, addDays, osloDate } from '@/lib/oslo-date'
import { cn } from '@/lib/cn'
import { StopCombobox } from './stop-combobox.client'
import type { JourneyIndex, JourneyLabels } from './types'

type Props = {
  index: JourneyIndex
  labels: JourneyLabels
  initial?: { from?: string; to?: string; date?: string }
  /** Norwegian date today. Pass it from a dynamic server component; otherwise it is set after hydration. */
  today?: string
  /**
   * On a samband page the search updates the page as soon as from, to or date changes (no button).
   * On the front page it navigates to the samband that sails the chosen strekning.
   */
  mode: 'navigate' | 'update'
}

const noSubscription = () => () => {}

const PinIcon = (
  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2}>
    <circle cx="12" cy="12" r="4" />
  </svg>
)
const FlagIcon = (
  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2}>
    <path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10Z" strokeLinejoin="round" />
    <circle cx="12" cy="11" r="2" />
  </svg>
)

/**
 * "Frå → Til + dato" search. "Til" only offers stops the boat reaches from the chosen "Frå", and opens by
 * itself once "Frå" is picked. The result is the samband page with `?from=…&to=…&date=…`.
 */
export function JourneySearch({ index, labels, initial = {}, today: serverToday, mode }: Props) {
  const id = useId()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const toInput = useRef<HTMLInputElement>(null)
  const submitButton = useRef<HTMLButtonElement>(null)

  // The server render (often a static prerender) can't know today; the browser fills it in after hydration
  const today = useSyncExternalStore(noSubscription, osloDate, () => serverToday ?? '')

  const { stopsById, destinations } = useMemo(() => {
    const destinations = new Map<string, Set<string>>()
    for (const route of index.routes) {
      for (const key of route.legs) {
        const [from, to] = key.split('>') as [string, string]
        if (!destinations.has(from)) destinations.set(from, new Set())
        destinations.get(from)!.add(to)
      }
    }
    return { stopsById: new Map(index.stops.map((s) => [s.id, s])), destinations }
  }, [index])

  const [fromId, setFromId] = useState(
    initial.from && stopsById.has(initial.from) ? initial.from : '',
  )
  const [toId, setToId] = useState(initial.to && stopsById.has(initial.to) ? initial.to : '')
  const [date, setDate] = useState(initial.date ?? '')

  const fromOptions = useMemo(
    () => index.stops.filter((s) => destinations.has(s.id)),
    [index, destinations],
  )
  const toOptions = useMemo(() => {
    const reachable = destinations.get(fromId)
    return reachable ? index.stops.filter((s) => reachable.has(s.id)) : []
  }, [index, destinations, fromId])

  const routeFor = (from: string, to: string) =>
    index.routes.find((r) => r.legs.includes(legKey(from, to)))
  const canSwap = !!fromId && !!toId && !!destinations.get(toId)?.has(fromId)
  const effectiveDate = date || today

  const go = (from: string, to: string, day: string) => {
    const route = routeFor(from, to)
    if (!route) return
    const params = new URLSearchParams({ from, to })
    if (day && day !== today) params.set('date', day)
    startTransition(() => {
      if (mode === 'update') router.replace(`${route.path}?${params}`, { scroll: false })
      else router.push(`${route.path}?${params}`)
    })
  }

  const selectFrom = (stop: { id: string }) => {
    setFromId(stop.id)
    const keepTo = !!toId && !!destinations.get(stop.id)?.has(toId)
    if (keepTo) {
      if (mode === 'update') go(stop.id, toId, effectiveDate)
      return
    }
    setToId('')
    // Let "Til" render its new options before opening it
    requestAnimationFrame(() => toInput.current?.focus())
  }

  const selectTo = (stop: { id: string }) => {
    setToId(stop.id)
    if (mode === 'update') go(fromId, stop.id, effectiveDate)
    else requestAnimationFrame(() => submitButton.current?.focus())
  }

  const swap = () => {
    if (!canSwap) return
    setFromId(toId)
    setToId(fromId)
    if (mode === 'update') go(toId, fromId, effectiveDate)
  }

  const fieldClass =
    'flex h-16 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100'

  return (
    <form
      role="search"
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault()
        if (fromId && toId) go(fromId, toId, effectiveDate)
      }}
      className={cn(
        'grid gap-2 rounded-2xl bg-white p-2 text-slate-900 shadow-xl ring-1 ring-slate-900/5',
        mode === 'navigate'
          ? 'md:grid-cols-[1fr_auto_1fr_13rem_auto]'
          : 'md:grid-cols-[1fr_auto_1fr_13rem]',
      )}
    >
      <StopCombobox
        id={`${id}-from`}
        label={labels.from}
        placeholder={labels.fromPlaceholder}
        options={fromOptions}
        value={stopsById.get(fromId) ?? null}
        onSelect={selectFrom}
        emptyText={labels.noStopMatches}
        icon={PinIcon}
      />

      <button
        type="button"
        onClick={swap}
        disabled={!canSwap}
        aria-label={labels.swapDirection}
        title={labels.swapDirection}
        className="z-10 -my-4 grid size-10 place-self-center rounded-full border border-slate-200 bg-white text-brand-700 shadow-sm transition hover:border-brand-500 hover:bg-brand-50 disabled:text-slate-300 disabled:hover:border-slate-200 disabled:hover:bg-white md:-mx-4 md:my-0"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="m-auto size-5 rotate-90 md:rotate-0"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            d="M7 7h13m0 0-4-4m4 4-4 4M17 17H4m0 0 4-4m-4 4 4 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <StopCombobox
        id={`${id}-to`}
        inputRef={toInput}
        label={labels.to}
        placeholder={fromId ? labels.toPlaceholder : labels.chooseFromFirst}
        options={toOptions}
        value={stopsById.get(toId) ?? null}
        onSelect={selectTo}
        emptyText={fromId ? labels.noStopMatches : labels.chooseFromFirst}
        icon={FlagIcon}
      />

      <div className={fieldClass}>
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="size-5 shrink-0 text-brand-700"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
        </svg>
        <div className="min-w-0 flex-1">
          <label
            htmlFor={`${id}-date`}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            {labels.date}
          </label>
          <input
            id={`${id}-date`}
            type="date"
            value={effectiveDate}
            min={today || undefined}
            max={today ? addDays(today, MAX_DAYS_AHEAD) : undefined}
            required
            onChange={(e) => {
              const day = e.target.value
              if (!day) return
              setDate(day)
              if (mode === 'update' && fromId && toId) go(fromId, toId, day)
            }}
            className="w-full bg-transparent text-lg font-semibold text-slate-900 focus:outline-none [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60"
          />
        </div>
      </div>

      {mode === 'navigate' && (
        <button
          ref={submitButton}
          type="submit"
          disabled={!fromId || !toId || pending}
          className="flex h-16 items-center justify-center gap-2 rounded-xl bg-brand-700 px-6 text-lg font-semibold text-white transition hover:bg-brand-900 focus-visible:ring-4 focus-visible:ring-amber-300 disabled:bg-brand-700/50"
        >
          {pending ? (
            <span
              className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
              aria-hidden
            />
          ) : (
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
          )}
          {labels.searchDepartures}
        </button>
      )}
    </form>
  )
}
