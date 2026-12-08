import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { PortableText } from '@/components/ui/portable-text'
import { SanityImage } from '@/components/ui/sanity-image'
import { Section } from '@/components/ui/section'
import { arrayItemAttr } from '@/components/page-builder/data-attribute'
import type { BlockProps } from '@/components/page-builder/types'

export default function Steps({ block, context }: BlockProps<'stepsBlock'>) {
  return (
    <Section>
      <Container size="narrow">
        {block.heading && <Heading as={context.headingLevel}>{block.heading}</Heading>}
        <PortableText value={block.intro} className="mt-3" />
        <ol className="mt-8 space-y-8">
          {block.steps?.map((step, i) => (
            <li key={step._key} className="flex gap-5" data-sanity={arrayItemAttr(context, 'steps', step._key)}>
              <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-700 font-bold text-white">
                {i + 1}
              </span>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-brand-900">{step.title}</h3>
                <PortableText value={step.content} className="mt-1" />
                {step.image && <SanityImage image={step.image} className="mt-4 rounded-lg" sizes="(min-width: 768px) 640px, 100vw" />}
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  )
}
