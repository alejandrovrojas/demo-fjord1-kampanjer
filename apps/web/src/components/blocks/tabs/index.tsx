import { Container } from '@/components/ui/container'
import { PortableText } from '@/components/ui/portable-text'
import { Tabs } from '@/components/ui/tabs.client'
import { arrayItemAttr } from '@/components/page-builder/data-attribute'
import type { BlockProps } from '@/components/page-builder/types'

export default function TabsBlock({ block, context }: BlockProps<'tabsBlock'>) {
  const tabs = (block.tabs ?? []).map((tab) => ({ id: tab._key, label: tab.label ?? '', dataSanity: arrayItemAttr(context, 'tabs', tab._key), content: <PortableText value={tab.content} /> }))
  if (!tabs.length) return null
  return (
    <Container size="narrow" className="my-8">
      <Tabs tabs={tabs} />
    </Container>
  )
}
