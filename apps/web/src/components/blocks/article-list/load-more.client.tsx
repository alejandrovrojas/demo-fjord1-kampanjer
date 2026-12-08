'use client'

import { Children, useState } from 'react'
import { buttonClass } from '@/components/ui/button'

/** Progressive reveal of server-rendered cards (no extra requests, works as plain HTML list). */
export function LoadMore({ children, pageSize, label }: { children: React.ReactNode; pageSize: number; label: string }) {
  const items = Children.toArray(children)
  const [count, setCount] = useState(pageSize)
  return (
    <>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.slice(0, count)}</ul>
      {count < items.length && (
        <div className="mt-8 text-center">
          <button type="button" className={buttonClass('secondary')} onClick={() => setCount((c) => c + pageSize)}>
            {label}
          </button>
        </div>
      )}
    </>
  )
}
