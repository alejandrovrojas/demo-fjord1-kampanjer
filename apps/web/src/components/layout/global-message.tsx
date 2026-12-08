import type { LayoutData } from '@/sanity/types'
import { Alert } from '@/components/ui/alert'
import { Container } from '@/components/ui/container'
import { PortableText } from '@/components/ui/portable-text'
import { SanityLink } from '@/components/ui/sanity-link'

type Message = NonNullable<NonNullable<LayoutData['settings']>['globalMessage']>

/** Site-wide «Viktig melding» from siteSettings. */
export function GlobalMessage({ message }: { message: Message | null | undefined }) {
  if (!message?.heading && !message?.content?.length) return null
  return (
    <Container size="wide" className="py-3">
      <Alert severity={message.severity} title={message.heading}>
        <PortableText value={message.content} prose={false} />
        {message.link && <SanityLink link={message.link} className="font-semibold underline">→</SanityLink>}
      </Alert>
    </Container>
  )
}
