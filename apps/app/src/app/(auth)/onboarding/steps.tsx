import { cn } from '@storyboard/ui/cn'

/**
 * Phase 16, item C.3 — where a person is in onboarding: a bar for each step,
 * filled up to the one they are on, and its name. Phase 15 adds the languages
 * between the genres and the rules.
 */
const STEPS = ['Your name', 'Genres', 'The rules'] as const

export function OnboardingSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol aria-label="Steps" className="mb-8 grid list-none grid-cols-3 gap-2 p-0">
      {STEPS.map((label, index) => {
        const step = index + 1
        return (
          <li key={label} aria-current={step === current ? 'step' : undefined}>
            <span
              aria-hidden
              className={cn(
                'block h-1.5 rounded-full',
                step <= current ? 'bg-cobalt' : 'bg-rule-strong',
              )}
            />
            <span
              className={cn(
                'mt-2.5 block text-[13px] font-semibold',
                step === current ? 'text-ink' : 'text-ink-faint',
              )}
            >
              {step}. {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** The card a step sits in. */
export function StepCard({ children }: { children: React.ReactNode }) {
  return (
    <section className="rounded-[22px] border border-rule bg-card p-6 shadow-page sm:p-11">
      {children}
    </section>
  )
}

export const stepTitle =
  'font-display text-[clamp(1.85rem,4vw,2.25rem)] leading-tight font-semibold tracking-[-0.015em] text-ink outline-none'
