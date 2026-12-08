import { defineArrayMember, defineType } from 'sanity'
import { BlockContentIcon } from '@sanity/icons/BlockContent'

const annotations = [
  defineArrayMember({
    name: 'link',
    title: 'Lenke',
    type: 'link',
  }),
]

/** Rich text used in body fields and the richText block. */
export const portableText = defineType({
  name: 'portableText',
  title: 'Rik tekst',
  type: 'array',
  icon: BlockContentIcon,
  of: [
    defineArrayMember({
      type: 'block',
      styles: [
        { title: 'Normal', value: 'normal' },
        { title: 'Overskrift 2', value: 'h2' },
        { title: 'Overskrift 3', value: 'h3' },
        { title: 'Overskrift 4', value: 'h4' },
        { title: 'Ingress', value: 'lead' },
        { title: 'Sitat', value: 'blockquote' },
      ],
      lists: [
        { title: 'Punktliste', value: 'bullet' },
        { title: 'Nummerert', value: 'number' },
      ],
      marks: {
        decorators: [
          { title: 'Fet', value: 'strong' },
          { title: 'Kursiv', value: 'em' },
          { title: 'Understreket', value: 'underline' },
        ],
        annotations,
      },
    }),
    defineArrayMember({ type: 'figure' }),
    defineArrayMember({ type: 'table' }),
    defineArrayMember({ type: 'factBox' }),
  ],
  components: {
    portableText: {
      plugins: (props) => props.renderDefault({ ...props, plugins: { ...props.plugins, table: { enabled: true } } }),
    },
  },
})

/** Lightweight rich text for small fields (intros, card text, FAQ answers). */
export const simplePortableText = defineType({
  name: 'simplePortableText',
  title: 'Enkel rik tekst',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [{ title: 'Normal', value: 'normal' }],
      lists: [
        { title: 'Punktliste', value: 'bullet' },
        { title: 'Nummerert', value: 'number' },
      ],
      marks: {
        decorators: [
          { title: 'Fet', value: 'strong' },
          { title: 'Kursiv', value: 'em' },
        ],
        annotations,
      },
    }),
  ],
})
