import { defineField } from 'sanity'

/** Section theme – maps to the old Netgen `bg-color-*` classes. */
export const themeField = defineField({
  name: 'theme',
  title: 'Bakgrunn',
  type: 'string',
  initialValue: 'default',
  options: {
    layout: 'radio',
    direction: 'horizontal',
    list: [
      { title: 'Ingen', value: 'default' },
      { title: 'Lys blå', value: 'light_blue' },
      { title: 'Gul', value: 'yellow' },
      { title: 'Mørk blå', value: 'dark_blue' },
    ],
  },
})

export const headingField = defineField({ name: 'heading', title: 'Overskrift', type: 'string' })
export const introField = defineField({ name: 'intro', title: 'Ingress', type: 'simplePortableText' })

/** Preview helper so every block shows «<title>» + «<block name>» consistently. */
export function blockPreview(blockTitle: string, select: Record<string, string> = { title: 'heading' }) {
  return {
    select,
    prepare: ({ title, media }: { title?: string; media?: unknown }) => ({
      title: title || blockTitle,
      subtitle: blockTitle,
      media: media as never,
    }),
  }
}
