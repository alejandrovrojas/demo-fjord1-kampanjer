import { defineField, defineType } from 'sanity'
import { UserIcon } from '@sanity/icons/User'
import { HelpCircleIcon } from '@sanity/icons/HelpCircle'
import { languageField } from '../shared/fields'

export const person = defineType({
  name: 'person',
  title: 'Person',
  type: 'document',
  icon: UserIcon,
  fields: [
    languageField,
    defineField({ name: 'name', title: 'Navn', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'role', title: 'Stilling', type: 'string' }),
    defineField({ name: 'image', title: 'Bilde', type: 'figure' }),
    defineField({ name: 'email', title: 'E-post', type: 'string', validation: (rule) => rule.email() }),
    defineField({ name: 'phone', title: 'Telefon', type: 'string' }),
    defineField({ name: 'bio', title: 'Om', type: 'simplePortableText' }),
  ],
  preview: { select: { title: 'name', subtitle: 'role', media: 'image' } },
})

export const faqItem = defineType({
  name: 'faqItem',
  title: 'FAQ-spørsmål',
  type: 'document',
  icon: HelpCircleIcon,
  fields: [
    languageField,
    defineField({ name: 'question', title: 'Spørsmål', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'answer', title: 'Svar', type: 'portableText' }),
    defineField({ name: 'category', title: 'Kategori', type: 'string' }),
  ],
  preview: { select: { title: 'question', subtitle: 'category' } },
})
