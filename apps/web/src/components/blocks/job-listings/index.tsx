import { getJobPostings } from '@/integrations/webcruiter/feed'
import { Container } from '@/components/ui/container'
import { Heading } from '@/components/ui/heading'
import { getDictionary } from '@/i18n/dictionary'
import type { BlockProps } from '@/components/page-builder/types'

export default async function JobListings({ block, context }: BlockProps<'jobListings'>) {
  const t = getDictionary(context.locale)
  const jobs = block.feedUrl ? await getJobPostings(block.feedUrl, block.filter).catch(() => []) : []
  return (
    <Container size="narrow" className="my-8">
      <Heading as={context.headingLevel} className="mb-4">{block.heading ?? t.jobs}</Heading>
      {jobs.length === 0 ? (
        <p className="text-slate-600">{t.noJobs}</p>
      ) : (
        <ul className="divide-y divide-slate-200 border-y border-slate-200">
          {jobs.map((job) => (
            <li key={job.url} className="py-4">
              <a href={job.url} target="_blank" rel="noopener noreferrer" className="text-lg font-semibold text-brand-700 hover:underline">
                {job.title}
              </a>
              {job.deadline && <p className="text-sm text-slate-600">{job.deadline}</p>}
            </li>
          ))}
        </ul>
      )}
    </Container>
  )
}
