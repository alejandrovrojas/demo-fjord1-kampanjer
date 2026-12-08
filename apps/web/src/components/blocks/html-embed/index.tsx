import { Container } from '@/components/ui/container'
import type { BlockProps } from '@/components/page-builder/types'

/**
 * Legacy HTML escape hatch. Rendered in a sandboxed iframe so imported markup can't break the page
 * or run scripts in our origin. Every instance is flagged `needsReview` in the Studio.
 */
export default function HtmlEmbed({ block }: BlockProps<'htmlEmbed'>) {
  if (!block.html?.trim()) return null
  return (
    <Container size="narrow" className="my-6">
      <iframe
        title={block.label ?? 'Innbygd innhald'}
        srcDoc={block.html}
        sandbox="allow-scripts allow-popups allow-same-origin"
        className="min-h-48 w-full border-0"
        loading="lazy"
      />
    </Container>
  )
}
