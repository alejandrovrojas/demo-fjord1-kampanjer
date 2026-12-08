import Link from 'next/link'
import { stegaClean } from 'next-sanity'
import { TRAFFIC_MESSAGES_QUERY } from '@/sanity/queries'
import { cachedSanity } from '@/sanity/live'
import { Alert } from '@/components/ui/alert'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { getDictionary } from '@/i18n/dictionary'
import type { BlockProps } from '@/components/page-builder/types'

const stamp = (iso?: string | null) =>
  iso ? new Intl.DateTimeFormat('nb-NO', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Oslo' }).format(new Date(iso)) : null

export default async function TrafficMessages({ block, context }: BlockProps<'trafficMessages'>) {
  const routeId = stegaClean(block.scope) === 'route' ? (context.routeId ?? null) : null
  const { data: messages } = await cachedSanity({ query: TRAFFIC_MESSAGES_QUERY, params: { locale: context.locale, routeId }, ...context.fetchOptions })
  const t = getDictionary(context.locale)
  return (
    <Container className="my-8">
      <Heading as={context.headingLevel} className="mb-4">{block.heading ?? t.trafficMessages}</Heading>
      {messages.length === 0 ? (
        <p className="text-slate-600">{t.noTrafficMessages}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2" aria-live="polite">
          {messages.map((m) => (
            <li key={m._id}>
              <Alert
                severity={m.severity}
                title={m.routes?.[0]?.path ? <Link href={m.routes[0].path} className="hover:underline">{m.title}</Link> : m.title}
                footer={stamp(m.publishedAt)}
              >
                {m.message}
              </Alert>
            </li>
          ))}
        </ul>
      )}
    </Container>
  )
}
