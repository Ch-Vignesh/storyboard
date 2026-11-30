import { Chip } from '@storyboard/ui/components/chip'

/**
 * FR-15.3 (phase 14, item 7.7) — a seeded story never looks like a real
 * person's. One label, the same everywhere a seeded story is named: the
 * reader, browse, the dashboard, a request, a suggestion, the composer, the
 * comparison, contributors, lineage and notifications. Inkwell draws it as a
 * marigold chip (decision 0054).
 */
export function ExampleLabel({ className }: { className?: string }) {
  return (
    <Chip tone="marigold" size="sm" className={className}>
      Example
    </Chip>
  )
}
