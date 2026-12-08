import { defineArrayMember, defineField, defineType } from 'sanity'
import { DocumentSheetIcon } from '@sanity/icons/DocumentSheet'

/**
 * Table edited inline in the Portable Text Editor (`@portabletext/plugin-table`, built into Studio).
 * The type and field names (`table.rows` → `row.cells` → `cell.value`, plus `headerRows`) are the
 * plugin's canonical shape – renaming them requires passing custom containers to the plugin.
 */
export const table = defineType({
  name: 'table',
  title: 'Tabell',
  type: 'object',
  icon: DocumentSheetIcon,
  fields: [
    defineField({ name: 'headerRows', title: 'Overskriftsrader', type: 'number' }),
    defineField({
      name: 'rows',
      title: 'Rader',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'row',
          title: 'Rad',
          type: 'object',
          fields: [
            defineField({
              name: 'cells',
              title: 'Celler',
              type: 'array',
              of: [
                defineArrayMember({
                  name: 'cell',
                  title: 'Celle',
                  type: 'object',
                  fields: [
                    defineField({
                      name: 'value',
                      title: 'Innhold',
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
                              { title: 'Understreket', value: 'underline' },
                            ],
                            annotations: [defineArrayMember({ name: 'link', title: 'Lenke', type: 'link' })],
                          },
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ],
})
