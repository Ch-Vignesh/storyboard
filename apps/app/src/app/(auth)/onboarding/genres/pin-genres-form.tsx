'use client'

import { Button } from '@storyboard/ui/components/button'
import { cn } from '@storyboard/ui/cn'
import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { PINNED_GENRES_MIN } from '@/lib/schemas/constants'
import { RULES_SUMMARY } from '@/lib/schemas/onboarding'
import { useTRPC } from '@/trpc/client'

import { OnboardingSteps, StepCard, stepTitle } from '../steps'

/**
 * FR-1.3 step 4 and FR-13.4 (item 2.3), as two steps of the Onboarding board
 * (phase 16, item C.3): the genres, ranked in the order they are picked, then
 * the six rules and the tick that says they were read. One form and one save:
 * nothing is stored until Finish, and Back keeps the genres as they were.
 * Moving between the steps puts focus on the new step's heading.
 */
export function PinGenresForm({ next = '/' }: { next?: string }) {
  const trpc = useTRPC()
  const router = useRouter()
  const { update } = useSession()
  const { data: genres } = useSuspenseQuery(trpc.user.genres.queryOptions())

  // Selection order is the ranking (FR-11.2), so this is an array, not a set.
  const [picked, setPicked] = useState<string[]>([])
  const [step, setStep] = useState<2 | 3>(2)
  // FR-13.4 (item 2.3) — the rules, read here, once.
  const [rulesRead, setRulesRead] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)

  useEffect(() => {
    // Not on arrival: only once the person has moved between the steps.
    if (moved.current) heading.current?.focus()
  }, [step])

  const pinGenres = useMutation(
    trpc.user.pinGenres.mutationOptions({
      onSuccess: async () => {
        await update({ onboarded: true })
        // FR-1.5: onboarding ends on the dashboard, never on an empty state;
        // or, for somebody who came to help (item 3.5), where they were going.
        router.replace(next)
      },
    }),
  )

  const toggle = (id: string) =>
    setPicked((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    )
  const go = (to: 2 | 3) => {
    moved.current = true
    setStep(to)
  }

  const remaining = PINNED_GENRES_MIN - picked.length
  const canFinish = remaining <= 0 && rulesRead && !pinGenres.isPending

  return (
    <>
      <OnboardingSteps current={step} />
      <StepCard>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (step === 2) {
              if (remaining <= 0) go(3)
              return
            }
            if (canFinish) pinGenres.mutate({ genreIds: picked, rulesRead })
          }}
        >
          {step === 2 ? (
            <>
              <h1 ref={heading} tabIndex={-1} className={stepTitle}>
                What do you read and write?
              </h1>
              <p className="mt-2.5 text-[16px] leading-relaxed text-ink-soft">
                Pick at least {PINNED_GENRES_MIN}, in the order you like them. Home shows stuck
                passages in these first, and you can change them whenever you like.
              </p>
              <fieldset className="mt-6">
                <legend className="sr-only">Genres</legend>
                <ul className="flex list-none flex-wrap gap-2.5 p-0">
                  {genres.map((genre) => {
                    const rank = picked.indexOf(genre.id)
                    const selected = rank !== -1
                    return (
                      <li key={genre.id}>
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggle(genre.id)}
                          className={cn(
                            'flex min-h-11 items-center gap-2 rounded-full border px-4 text-[14px] font-semibold transition-colors',
                            selected
                              ? 'border-ink bg-ink text-white'
                              : 'border-rule-strong bg-card text-ink-soft hover:border-ink-faint/50 hover:text-ink',
                          )}
                        >
                          {selected ? (
                            <span
                              aria-hidden
                              className="flex size-[22px] items-center justify-center rounded-full bg-marigold text-[12px] font-extrabold text-ink"
                            >
                              {rank + 1}
                            </span>
                          ) : null}
                          {genre.name}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </fieldset>
              <p
                role="status"
                className={cn(
                  'mt-5 text-[14px] font-semibold',
                  remaining > 0 ? 'text-marigold-ink' : 'text-leaf-ink',
                )}
              >
                {remaining > 0
                  ? `Pick ${remaining} more.`
                  : `${picked.length} picked, in the order you chose them.`}
              </p>
            </>
          ) : (
            <>
              <h1 ref={heading} tabIndex={-1} className={stepTitle}>
                How this place works
              </h1>
              <p className="mt-2.5 text-[16px] leading-relaxed text-ink-soft">
                Six things, in a minute.
              </p>
              {/* FR-13.4 (item 2.3) — the rules, once, where nobody can finish without meeting them. */}
              <ol className="mt-6 grid list-none gap-2.5 p-0">
                {RULES_SUMMARY.map((rule, index) => (
                  <li
                    key={rule}
                    className="flex items-start gap-3.5 rounded-[14px] border border-rule-soft bg-well px-4 py-3.5"
                  >
                    <span
                      aria-hidden
                      className="flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-ink font-display font-semibold text-marigold"
                    >
                      {index + 1}
                    </span>
                    <span className="pt-1 text-[15px] leading-relaxed text-ink">{rule}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-3.5 text-[14px]">
                <a
                  href="/rules"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-cobalt hover:underline"
                >
                  Read the six in full
                </a>
                <span className="text-ink-faint">, in a new tab. Two minutes.</span>
              </p>
              <label className="mt-5 flex cursor-pointer items-start gap-3 text-[15px] text-ink">
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 shrink-0 accent-cobalt"
                  checked={rulesRead}
                  onChange={(event) => setRulesRead(event.target.checked)}
                />
                I have read the community rules
              </label>
            </>
          )}

          {pinGenres.isError ? (
            <p
              role="alert"
              className="mt-5 rounded-field bg-vermilion-wash px-3.5 py-2.5 text-[14px] leading-relaxed text-vermilion-ink"
            >
              {pinGenres.error.message}
            </p>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-rule-soft pt-6">
            {step === 3 ? (
              <Button variant="ghost" size="lg" onClick={() => go(2)}>
                Back
              </Button>
            ) : (
              <span />
            )}
            {step === 2 ? (
              <Button type="submit" variant="primary" size="lg" disabled={remaining > 0}>
                Continue
              </Button>
            ) : (
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={!canFinish && !pinGenres.isPending}
                busy={pinGenres.isPending}
              >
                Finish and go to my dashboard
              </Button>
            )}
          </div>
        </form>
      </StepCard>
    </>
  )
}
