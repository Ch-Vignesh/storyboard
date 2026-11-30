'use client'

import { cn } from '@storyboard/ui/cn'
import { useQuery } from '@tanstack/react-query'
import Link from '@/components/link'

import { useTRPC } from '@/trpc/client'

/**
 * FR-15.5 — the seeded-content manager, and FR-15.4's targets alongside it.
 *
 * The numbers are here because they are the launch risk FR-15.1 names: a
 * visitor who arrives to an empty site bounces permanently, and the only way to
 * know how close the seed is to enough is to be able to see it.
 */
export function SeededPanel() {
  const trpc = useTRPC()
  const { data, isPending, isError } = useQuery(trpc.admin.seeded.queryOptions())

  return (
    <section className="mt-8">
      <h2 className="text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase">
        Seeded content
      </h2>
      <p className="mt-2 max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
        Every one of these is labelled <em>example</em> in the interface and owned by a platform
        account (FR-15.3). A seeded story that looks like a real writer&rsquo;s is the one
        unrecoverable launch failure.
      </p>

      {isPending ? (
        <p className="mt-4 text-[13.5px] text-ink-faint">Counting…</p>
      ) : isError ? (
        // A failed read is not "nothing seeded" (phase 16, item D.5).
        <p role="alert" className="mt-4 text-[13.5px] text-vermilion-ink">
          The seeded stories did not arrive. Reload the page to try again.
        </p>
      ) : (
        <>
          {/* Phase 16, item C.17 — the Admin board's bars: leaf once a target
              is met, marigold until then. The words carry the numbers; the
              bar only draws them. */}
          <dl className="mt-4 grid gap-4 rounded-card border border-rule bg-card p-5 shadow-card sm:p-[22px]">
            {Object.entries(data?.progress ?? {}).map(([name, target]) => (
              // Only a term and its descriptions in each group, as a list of
              // them must hold: the bar is a description too, hidden from
              // assistive technology since the words say it.
              <div
                key={name}
                className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 text-[14px]"
              >
                <dt className="font-bold text-ink">{labelFor(name)}</dt>
                <dd className="text-ink-soft tabular-nums">
                  {target.have} of {target.want}
                </dd>
                <dd
                  aria-hidden
                  className="col-span-2 mt-2 h-2 overflow-hidden rounded-full bg-mist"
                >
                  <div
                    className={cn(
                      'h-full rounded-full',
                      target.have >= target.want ? 'bg-leaf' : 'bg-marigold',
                    )}
                    style={{
                      width: `${String(Math.min(100, Math.round((target.have / Math.max(1, target.want)) * 100)))}%`,
                    }}
                  />
                </dd>
              </div>
            ))}
          </dl>

          {(data?.storyboards.length ?? 0) === 0 ? (
            <p className="mt-5 text-[14px] text-ink-soft">
              Nothing seeded yet. FR-15.4 wants 25 stories across 6 genres before launch.
            </p>
          ) : (
            <ul className="mt-5 divide-y divide-rule-soft rounded-card border border-rule bg-card shadow-card [&>li]:px-4 sm:[&>li]:px-5">
              {data?.storyboards.map((storyboard) => (
                <li
                  key={storyboard.id}
                  className="flex items-baseline justify-between gap-4 py-2.5"
                >
                  <p className="min-w-0 truncate text-[14px]">
                    <Link href={`/s/${storyboard.slug}`} className="text-cobalt hover:underline">
                      {storyboard.title}
                    </Link>
                    <span className="text-ink-faint">
                      {' · '}
                      {storyboard.genres.map((entry) => entry.genre.name).join(', ')}
                    </span>
                  </p>
                  <span className="shrink-0 text-[12px] text-ink-faint">
                    {storyboard.visibility === 'PRIVATE' ? 'private · ' : ''}
                    {storyboard.state.toLowerCase()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}

function labelFor(name: string): string {
  switch (name) {
    case 'storyboards':
      return 'Stories'
    case 'genres':
      return 'Genres covered'
    case 'openRequests':
      return 'Open requests'
    case 'answeredRequests':
      return 'With a suggestion accepted'
    case 'openRewrites':
      return 'Rewrites open'
    default:
      return name
  }
}
