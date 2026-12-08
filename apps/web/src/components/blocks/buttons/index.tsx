import { stegaClean } from 'next-sanity'
import { cn } from '@/lib/cn'
import { ButtonLink } from '@/components/ui/button'
import { Container } from '@/components/ui/container'
import { arrayItemAttr } from '@/components/page-builder/data-attribute'
import type { BlockProps } from '@/components/page-builder/types'

export default function Buttons({ block, context }: BlockProps<'buttonsBlock'>) {
  const row = (
    <div className={cn('flex flex-wrap gap-3', stegaClean(block.align) === 'center' && 'justify-center')}>
      {block.buttons?.map((b) => (
        <ButtonLink key={b._key} link={b.link} label={b.label} style={b.style} data-sanity={arrayItemAttr(context, 'buttons', b._key)} />
      ))}
    </div>
  )
  return context.inColumn ? row : <Container size="narrow" className="my-6">{row}</Container>
}
