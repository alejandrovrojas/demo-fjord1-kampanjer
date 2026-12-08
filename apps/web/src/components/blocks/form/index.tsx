import { stegaClean } from 'next-sanity'
import { FORMS, FORM_TYPES, type FormType } from '@/integrations/freshservice/schema'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { PortableText } from '@/components/ui/portable-text'
import { getDictionary } from '@/i18n/dictionary'
import type { BlockProps } from '@/components/page-builder/types'
import { FormClient } from './form.client'

export default function FormBlock({ block, context }: BlockProps<'formBlock'>) {
  const formType = stegaClean(block.formType) as FormType
  if (!FORM_TYPES.includes(formType)) return null
  const t = getDictionary(context.locale)
  const fields = FORMS[formType].fields.map((f) => ({
    name: f.name,
    type: f.type,
    required: !!f.required,
    label: f.label[context.locale],
    options: f.options?.map((o) => ({ value: o.value, label: o.label[context.locale] })),
  }))
  return (
    <Container size="narrow" className="my-8">
      {block.heading && <Heading as={context.headingLevel} className="mb-2">{block.heading}</Heading>}
      <PortableText value={block.intro} className="mb-6" />
      <FormClient
        formType={formType}
        locale={context.locale}
        fields={fields}
        labels={{ send: t.send, sending: t.sending, required: t.required }}
        success={<PortableText value={block.successMessage} />}
      />
    </Container>
  )
}
