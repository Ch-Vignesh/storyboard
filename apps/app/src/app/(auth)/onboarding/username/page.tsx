import type { Metadata } from 'next'

import { safeNext } from '@/lib/safe-next'

import { OnboardingSteps, StepCard, stepTitle } from '../steps'
import { ChooseUsernameForm } from './choose-username-form'

export const metadata: Metadata = { title: 'Choose your name' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/** FR-1.3 step 3. The warning is the point of this screen, so it is not fine print. */
export default async function ChooseUsernamePage({ searchParams }: Props) {
  // Item 3.5 — where they were going, carried to the next step.
  const next = safeNext((await searchParams).next)

  return (
    <>
      <OnboardingSteps current={1} />
      <StepCard>
        <h1 className={stepTitle}>Choose your name</h1>
        <p className="mt-2.5 text-[16px] leading-relaxed text-ink-soft">
          It is how you appear to other writers, and it goes on every passage of yours that someone
          keeps.
        </p>
        <ChooseUsernameForm next={next} />
      </StepCard>
    </>
  )
}
