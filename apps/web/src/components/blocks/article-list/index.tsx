import { ARTICLE_LIST_QUERY } from '@/sanity/queries'
import { cachedSanity } from '@/sanity/live'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { SanityImage } from '@/components/ui/sanity-image'
import { getDictionary } from '@/i18n/dictionary'
import type { BlockProps } from '@/components/page-builder/types'
import { LoadMore } from './load-more.client'
import Link from 'next/link'

export default async function ArticleList({ block, context }: BlockProps<'articleList'>) {
  const { data: articles } = await cachedSanity({ query: ARTICLE_LIST_QUERY, params: { locale: context.locale }, ...context.fetchOptions })
  const t = getDictionary(context.locale)
  const pageSize = block.limit ?? 9
  const cards = articles.map((a) => (
    <li key={a._id} className="group relative overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <SanityImage image={a.image} aspectRatio={16 / 10} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="aspect-[16/10] w-full object-cover" />
      <div className="p-5">
        <h3 className="text-lg font-semibold text-brand-900">
          <Link href={a.path ?? '#'} className="after:absolute after:inset-0 group-hover:underline">{a.title}</Link>
        </h3>
        {a.publishedAt && <p className="mt-1 text-sm text-slate-600">{new Date(a.publishedAt).toLocaleDateString('nb-NO')}</p>}
      </div>
    </li>
  ))
  return (
    <Container className="my-8">
      {block.heading && <Heading as={context.headingLevel} className="mb-6">{block.heading}</Heading>}
      {block.showLoadMore ? (
        <LoadMore pageSize={pageSize} label={t.loadMore}>{cards}</LoadMore>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{cards.slice(0, pageSize)}</ul>
      )}
    </Container>
  )
}
