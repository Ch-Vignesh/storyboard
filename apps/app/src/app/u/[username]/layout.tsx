import { cn } from '@storyboard/ui/cn'
import { Button, buttonVariants } from '@storyboard/ui/components/button'
import { Notice, noticeLinkClass } from '@storyboard/ui/components/notice'

import { BlockButton } from '@/components/block-button'
import { ContributionCalendar } from '@/components/contribution-calendar'
import { CopyLink } from '@/components/copy-link'
import Link from '@/components/link'
import { ReportButton } from '@/components/report-button'
import { UserAvatar } from '@/components/user-avatar'
import { readTimeZone } from '@/lib/dates'
import { formatInZone } from '@/lib/time-zone'

import { loadProfile } from './load-profile'
import { ProfileTabs } from './profile-tabs'

type Props = Readonly<{ children: React.ReactNode; params: Promise<{ username: string }> }>

/**
 * Screen 13 — FR-9.3, as the Profile board draws it (phase 16, item C.15): an
 * ink band with the picture, the name, when they joined, what they say about
 * themselves and the four counts; the calendar; then stories, contributions
 * and credit lines as tabs, each at its own address. Report and Block, on
 * somebody else's profile, close every tab.
 *
 * One public identity (decision 0011): the username owns these addresses and
 * never changes; the display name is what is shown.
 */
export default async function ProfileLayout({ children, params }: Props) {
  const { username } = await params
  const [data, timeZone] = await Promise.all([loadProfile(username), readTimeZone()])
  const { user, counts } = data
  const handle = user.username ?? username
  const name = user.displayName ?? user.username ?? username

  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <section data-surface="ink" className="bg-ink text-white">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-7 gap-y-5 px-4 pt-8 pb-7 sm:px-6">
          {/* Item 3.13 — the picture, or initials; the name is beside it. */}
          <UserAvatar person={user} size="xl" className="ring-6 ring-marigold/20" />
          <div className="min-w-0 flex-[1_1_360px]">
            <h1 className="font-display text-[clamp(2.25rem,5vw,2.75rem)] leading-tight font-semibold tracking-[-0.015em] break-words">
              {name}
            </h1>
            <p className="mt-1.5 text-[15px] text-frame-ink">
              @{user.username} · joined {formatInZone(user.createdAt, 'monthYear', timeZone)}
            </p>
            {user.bio ? (
              <p className="mt-3 max-w-[620px] text-[16px] leading-relaxed text-frame-soft">
                {user.bio}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Item 6.11 — the profile's address, to hand to someone. */}
            <CopyLink
              path={`/@${handle}`}
              appearance="plain"
              className={buttonVariants({ variant: 'on-ink' })}
            />
            {/* Item 6.10 — your own profile says where it is changed. */}
            {data.isSelf ? (
              <Button asChild variant="on-ink">
                <Link href="/settings">Edit your profile in Settings</Link>
              </Button>
            ) : null}
            {data.isSelf ? (
              <p className="basis-full text-[13px] text-frame-faint">
                This is your profile as others see it.
              </p>
            ) : null}
          </div>
        </div>

        {/* FR-9.3 — the four counts. */}
        <dl className="mx-auto grid max-w-[1180px] grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3 px-4 pb-8 sm:px-6">
          {[
            { label: 'stories', value: counts.authored, tone: '' },
            { label: 'contributions accepted', value: counts.prose, tone: 'text-leaf-glow' },
            { label: 'ideas that helped', value: counts.ideas, tone: 'text-marigold' },
            { label: 'spin-offs', value: counts.spinOffs, tone: '' },
          ].map((entry) => (
            <div
              key={entry.label}
              className="flex flex-col-reverse justify-end gap-1 rounded-[14px] border border-white/10 bg-white/6 px-[18px] py-4"
            >
              <dt className="text-[13px] text-frame-ink">{entry.label}</dt>
              <dd
                className={cn(
                  'font-display text-[34px] leading-none font-semibold tabular-nums',
                  entry.tone,
                )}
              >
                {entry.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mx-auto max-w-[1180px] px-4 pt-7 pb-14 sm:px-6">
        {user.suspended ? (
          <Notice tone="danger" className="mb-6">
            Your account is suspended while a report is reviewed. Only you can see this. If you
            think that&rsquo;s wrong,{' '}
            <Link href="/contact" className={noticeLinkClass}>
              write to a person
            </Link>
            .
          </Notice>
        ) : null}

        <section className="rounded-card border border-rule bg-card p-5 shadow-card sm:p-[22px]">
          <ContributionCalendar days={data.calendar} name={name} isSelf={data.isSelf} />
        </section>

        <ProfileTabs handle={handle} />
        {children}

        {/* FR-13.5 — quiet, and only on somebody else's profile. */}
        {!data.isSelf ? (
          <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-rule pt-6">
            <ReportButton targetType="USER" targetId={user.id} />
            {/* Decision 0046 (item 2.9) — and the one tool before a report. */}
            {data.canBlock ? (
              <BlockButton userId={user.id} name={name} blocked={data.blockedByMe} />
            ) : null}
          </div>
        ) : null}
      </div>
    </main>
  )
}
