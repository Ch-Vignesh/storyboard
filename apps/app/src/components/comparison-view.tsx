'use client'

import type { ComparisonResult, ComparisonRow, WordMark } from '@storyboard/compare'
import { cardClass } from '@storyboard/ui/components/card'
import { segmentClass, segmentedClass } from '@storyboard/ui/components/tabs'
import { cn } from '@storyboard/ui/cn'
import { useState } from 'react'

/**
 * The comparison view (FR-7.1 to FR-7.4), drawn as the Review board (phase
 * 16, item C.9): the counts as chips, a segmented control between the two
 * ways of reading, and the text in cards.
 *
 * One component for all three cases FR-7.5 lists, because all three arrive here
 * as the same `ComparisonResult`. There are no variant code paths.
 *
 * Accessibility (NFR-4): marks never rely on colour. A deletion is a `<del>`
 * and is struck through, in vermilion; an insertion is an `<ins>` and is
 * underlined, in leaf (decision 0054). Both carry visually hidden text so a
 * screen reader hears "removed"/"added" rather than inferring it from a style.
 */

type Props = {
  result: ComparisonResult
  /** What the left column is, e.g. "The current text". */
  leftLabel: string
  /** What the right column is, e.g. "Leah's suggestion". */
  rightLabel: string
}

/** A label over a card's text. */
const columnLabel = 'text-[12px] font-bold tracking-[0.12em] uppercase'

export function ComparisonView({ result, leftLabel, rightLabel }: Props) {
  // FR-7.2.3 — a rewrite opens in read-through, because marks would be noise.
  const [readThrough, setReadThrough] = useState(result.mode === 'rewrite')

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SummaryBar stats={result.stats} />
        <div className={segmentedClass} role="group" aria-label="How to show the comparison">
          <button
            type="button"
            aria-pressed={!readThrough}
            onClick={() => setReadThrough(false)}
            className={segmentClass(!readThrough)}
          >
            Side by side
          </button>
          <button
            type="button"
            aria-pressed={readThrough}
            onClick={() => setReadThrough(true)}
            className={segmentClass(readThrough)}
          >
            Read it straight
          </button>
        </div>
      </div>

      {result.mode === 'rewrite' ? (
        <p className="mt-4 rounded-[14px] border border-marigold-edge bg-marigold-tint px-4 py-3 text-[14px] leading-relaxed text-marigold-ink">
          This is a rewrite rather than an edit — reading it straight will be easier than looking at
          marks.
        </p>
      ) : null}

      {readThrough ? (
        <ReadThrough result={result} label={rightLabel} />
      ) : (
        <SideBySide result={result} leftLabel={leftLabel} rightLabel={rightLabel} />
      )}
      <p className="mt-3 text-[13px] text-ink-faint">
        {readThrough
          ? 'Read straight, with no marks.'
          : result.mode === 'rewrite'
            ? 'Marks are off for a rewrite.'
            : 'Struck through: taken out. Underlined in green: added.'}
      </p>
    </div>
  )
}

/** FR-7.4 — four counts, as chips. No percentages, no scores. */
function SummaryBar({ stats }: { stats: ComparisonResult['stats'] }) {
  const entries = [
    { label: 'kept', value: stats.kept, tone: 'bg-mist text-ink-soft' },
    { label: 'changed', value: stats.changed, tone: 'bg-cobalt-wash text-cobalt-ink' },
    { label: 'added', value: stats.added, tone: 'bg-leaf-wash text-leaf-ink' },
    { label: 'removed', value: stats.removed, tone: 'bg-vermilion-wash text-vermilion-ink' },
  ]
  return (
    // The group is named, and the list stays a list: a `role` on the `<dl>`
    // itself took away what made its terms a list (axe, 2026-10-31).
    <div role="group" aria-label="What changed, counted in paragraphs">
      <dl className="flex flex-wrap gap-2.5">
        {entries.map((entry) => (
          <div
            key={entry.label}
            className={cn(
              'flex items-baseline gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold',
              entry.tone,
            )}
          >
            <dt>{entry.label}</dt>
            <dd className="tabular-nums">{entry.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/**
 * Side by side, original left, proposed right. The two columns are one grid, so
 * each pair of paragraphs sits on the same row and the sides stay aligned as
 * the page scrolls — the scroll-locking FR-7.1 asks for, achieved by layout
 * rather than by synchronising two scroll positions in JavaScript.
 */
function SideBySide({ result, leftLabel, rightLabel }: Props) {
  return (
    <div className={cn(cardClass, 'mt-4 px-5 py-5 sm:px-[26px]')}>
      {/* Item 4.4 — two columns from `md` up; below that one column, and the
          column heads move into each row, where the eye is. */}
      <div className="hidden grid-cols-2 gap-x-8 border-b border-rule-soft pb-3 md:grid">
        <h3 className={cn(columnLabel, 'text-ink-faint')}>{leftLabel}</h3>
        <h3 className={cn(columnLabel, 'text-leaf-ink')}>{rightLabel}</h3>
      </div>

      <div className="manuscript grid max-w-none gap-x-8 md:grid-cols-2">
        {result.rows.map((row, index) => (
          <Row key={index} row={row} leftLabel={leftLabel} rightLabel={rightLabel} />
        ))}
      </div>
    </div>
  )
}

/** Below `md`, each cell says whose text it is; from `md` up the column head does. */
function CellLabel({ children }: { children: string }) {
  return (
    <span className="mb-1 block text-[11px] font-bold tracking-[0.1em] text-ink-faint uppercase not-italic md:hidden">
      {children}
    </span>
  )
}

function Row({
  row,
  leftLabel,
  rightLabel,
}: {
  row: ComparisonRow
  leftLabel: string
  rightLabel: string
}) {
  const tone =
    row.kind === 'added'
      ? 'bg-leaf-tint'
      : row.kind === 'removed'
        ? 'bg-vermilion-wash/40'
        : undefined

  // FR-7.1, NFR-4 (phase 14, item 1.19) — a wholly added or removed paragraph
  // is said in a word at its start, beside the tint. The placeholder opposite
  // it is hidden from screen readers, so until now the tint alone carried it.
  const label =
    row.kind === 'added' ? (
      <span className="mr-2 rounded-full bg-leaf-wash px-2 py-0.5 align-middle font-ui text-[11px] font-bold tracking-wide text-leaf-ink uppercase not-italic">
        Added
      </span>
    ) : row.kind === 'removed' ? (
      <span className="mr-2 rounded-full bg-vermilion-wash px-2 py-0.5 align-middle font-ui text-[11px] font-bold tracking-wide text-vermilion-ink uppercase not-italic">
        Removed
      </span>
    ) : null

  return (
    <>
      <div className={cn('border-t border-rule-soft py-3 pr-2 first:border-t-0', tone)}>
        <CellLabel>{leftLabel}</CellLabel>
        {row.left ? (
          <p>
            {row.kind === 'removed' ? label : null}
            {row.left.marks ? <Marked marks={row.left.marks} side="left" /> : row.left.text}
          </p>
        ) : (
          <p aria-hidden className="text-[13px] text-ink-faint italic">
            —
          </p>
        )}
      </div>
      <div
        className={cn('border-t border-rule-soft py-3 pl-2 md:[&:nth-child(2)]:border-t-0', tone)}
      >
        <CellLabel>{rightLabel}</CellLabel>
        {row.right ? (
          <p>
            {row.kind === 'added' ? label : null}
            {row.right.marks ? <Marked marks={row.right.marks} side="right" /> : row.right.text}
          </p>
        ) : (
          <p aria-hidden className="text-[13px] text-ink-faint italic">
            —
          </p>
        )}
      </div>
    </>
  )
}

/**
 * Word marks. `<del>` and `<ins>` are the semantic elements for this, so screen
 * readers announce them without help; the visually hidden labels are belt and
 * braces for readers whose software does not.
 */
function Marked({ marks, side }: { marks: readonly WordMark[]; side: 'left' | 'right' }) {
  return (
    <>
      {marks.map((mark, index) => {
        if (mark.kind === 'removed' && side === 'left') {
          return (
            <del
              key={index}
              className="rounded-[3px] bg-vermilion-wash text-vermilion-ink decoration-vermilion-ink/70"
            >
              <span className="sr-only">removed: </span>
              {mark.text}
            </del>
          )
        }
        if (mark.kind === 'added' && side === 'right') {
          return (
            <ins
              key={index}
              className="rounded-[3px] bg-leaf-wash text-leaf-ink decoration-leaf-ink/70"
            >
              <span className="sr-only">added: </span>
              {mark.text}
            </ins>
          )
        }
        return <span key={index}>{mark.text}</span>
      })}
    </>
  )
}

/** FR-7.1 — the proposed text alone, with no marks at all. */
function ReadThrough({ result, label }: { result: ComparisonResult; label: string }) {
  const paragraphs = result.rows
    .map((row) => row.right?.text)
    .filter((text): text is string => text !== undefined)

  return (
    <div className={cn(cardClass, 'mt-4 px-5 py-6 sm:px-8')}>
      <h3 className={cn(columnLabel, 'text-leaf-ink')}>{label}</h3>
      <div className="manuscript mt-3">
        {paragraphs.length === 0 ? (
          <p className="text-[13.5px] text-ink-faint italic">Nothing proposed.</p>
        ) : (
          paragraphs.map((text, index) => <p key={index}>{text}</p>)
        )}
      </div>
    </div>
  )
}
