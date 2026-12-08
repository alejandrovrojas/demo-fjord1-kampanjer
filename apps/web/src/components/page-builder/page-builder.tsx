import { Suspense } from 'react'
import { dataAttr } from './data-attribute'
import { blockRegistry } from './registry'
import type { BlockContext } from './types'

type Block = { _key: string; _type: string }

type Props = {
  blocks: Block[] | null | undefined
  context: BlockContext
  /** Sanity field path of the array (for visual editing overlays). */
  path?: string
}

export function PageBuilder({ blocks, context, path = 'pageBuilder' }: Props) {
  if (!blocks?.length) return null
  return (
    <>
      {blocks.map((block) => {
        const Component = blockRegistry[block._type as keyof typeof blockRegistry]
        if (!Component) {
          if (process.env.NODE_ENV !== 'production') console.warn(`[PageBuilder] no component for "${block._type}"`)
          return null
        }
        const blockPath = `${path}[_key=="${block._key}"]`
        return (
          <div key={block._key} data-sanity={dataAttr(context, blockPath)} data-block={block._type}>
            <Suspense fallback={<div className="min-h-24" aria-busy="true" />}>
              <Component block={block} context={{ ...context, blockPath }} />
            </Suspense>
          </div>
        )
      })}
    </>
  )
}
