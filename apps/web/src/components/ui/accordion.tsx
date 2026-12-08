/** Native <details> accordion: accessible, no client JS. */
export function Accordion({ items }: { items: { id: string; title: React.ReactNode; content: React.ReactNode; dataSanity?: string }[] }) {
  return (
    <div className="divide-y divide-slate-200 border-y border-slate-200">
      {items.map((item) => (
        <details key={item.id} className="group" data-sanity={item.dataSanity}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold text-brand-900 marker:hidden">
            <span>{item.title}</span>
            <span aria-hidden className="text-2xl leading-none transition-transform group-open:rotate-45">+</span>
          </summary>
          <div className="pb-5">{item.content}</div>
        </details>
      ))}
    </div>
  )
}
