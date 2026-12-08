'use client'

import { useEffect, useId, useState } from 'react'

/**
 * Mega-menu disclosure. Closes on link click, Escape and outside click.
 * Deliberately no `usePathname()`: reading URL data here would block prerendering of every page.
 */
export function MenuToggle({ children, labels }: { children: React.ReactNode; labels: { open: string; close: string } }) {
  const [open, setOpen] = useState(false)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onPointer = (e: PointerEvent) => {
      const target = e.target as HTMLElement
      if (!target.closest(`#${CSS.escape(id)}, [aria-controls="${id}"]`)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [open, id])

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="rounded-full bg-brand-700 px-4 py-2 font-semibold text-white hover:bg-brand-900"
      >
        {open ? labels.close : labels.open}
      </button>
      <div
        id={id}
        hidden={!open}
        // Navigating via a menu link closes the menu (event delegation – no router hooks needed)
        onClick={(e) => (e.target as HTMLElement).closest('a') && setOpen(false)}
        className="absolute inset-x-0 top-16 border-b border-slate-200 bg-white shadow-lg"
      >
        {children}
      </div>
    </>
  )
}
