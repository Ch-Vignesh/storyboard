import { cn } from '../lib/cn'

/**
 * The two ways Inkwell (decision 0054) switches between views. Both are links
 * in this product (each view keeps its own address), so these are the styles
 * and the application supplies its own link component.
 *
 * - A tab bar: a row of words over a hairline, the current one underlined in
 *   cobalt. For the sections of one thing: a story's tools, a profile.
 * - A segmented control: a sunk track with the current segment raised on it.
 *   For two or three ways of looking at the same thing: sign in or create an
 *   account; side by side or read it straight.
 */
export const tabBarClass = 'flex flex-wrap gap-0.5 border-b border-rule'

export function tabClass(current: boolean): string {
  return cn(
    '-mb-px inline-flex min-h-[46px] items-center border-b-2 px-3.5 text-[14px] font-semibold transition-colors',
    current
      ? 'border-cobalt text-ink hover:text-ink'
      : 'border-transparent text-ink-faint hover:text-ink',
  )
}

export const segmentedClass = 'inline-flex flex-wrap gap-1 rounded-[13px] bg-mist p-1'

export function segmentClass(current: boolean): string {
  return cn(
    'inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-[10px] px-4 text-[14px] font-semibold whitespace-nowrap transition-colors',
    current
      ? 'bg-card text-ink shadow-[0_1px_3px_rgb(22_26_51/0.15)] hover:text-ink'
      : 'text-ink-soft hover:text-ink',
  )
}
