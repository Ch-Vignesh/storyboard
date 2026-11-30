import Link from '@/components/link'

import { REPORT_CATEGORIES } from '@/lib/schemas/report'

/**
 * Item 2.7 (decision 0045) — shown across a hidden story to the only people
 * who can still open it: its authors and the moderators. It names the reason
 * and the way to answer; it does not argue. Drawn as the redesign's danger
 * band (phase 16, item B.3).
 */
export function HiddenStoryBanner({ reason }: { reason: string | null }) {
  const label = REPORT_CATEGORIES.find((category) => category.value === reason)?.label
  return (
    <section
      aria-label="Hidden after a report"
      className="border-b border-vermilion-edge bg-vermilion-wash print:hidden"
    >
      <div className="mx-auto max-w-[1440px] px-4 py-2.5 text-[14px] leading-relaxed text-vermilion-ink sm:px-6">
        <p>
          This story was hidden after a report{label ? ` (${label.toLowerCase()})` : ''}. Only its
          authors and the moderators can open it; to everyone else it is not here. Nothing has been
          deleted. If you think that&rsquo;s wrong,{' '}
          <Link href="/contact" className="font-semibold text-current underline">
            write to a person
          </Link>
          .
        </p>
      </div>
    </section>
  )
}
