'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useIsPresentationTool } from 'next-sanity/hooks'

/** Small "exit preview" pill, shown in draft mode when the site is opened directly (not inside the Studio). */
export function ExitPreview() {
  const pathname = usePathname()
  const search = useSearchParams().toString()
  // null while unknown, true inside Presentation – the Studio has its own controls there
  if (useIsPresentationTool() !== false) return null
  // A plain GET form: full navigation, so the draft-mode cookie is cleared before the page reloads
  return (
    <form action="/api/draft-mode/disable" className="fixed bottom-4 left-4 z-50">
      <input type="hidden" name="redirect" value={search ? `${pathname}?${search}` : pathname} />
      <button
        type="submit"
        className="rounded-full bg-slate-900/85 px-3 py-1.5 text-xs font-medium text-white shadow-lg backdrop-blur hover:bg-slate-900"
      >
        Avslutt førehandsvising
      </button>
    </form>
  )
}
