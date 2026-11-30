import { expect, test } from '@playwright/test'

import { signUp, uniqueUsername } from './helpers'

/**
 * A browser keeps one set of cookies per host, whatever the port. Another
 * Auth.js application on this machine writes `authjs.session-token` on
 * `localhost` as well, and on 2026-11-01 each one it wrote signed the owner
 * out of Draftboard mid-onboarding: "Sign in first." on choosing a username,
 * and again on the rules. Over http, Draftboard's cookies have names of their
 * own (`auth/config.ts`), so another application's are left alone, and its
 * own are not touched by them.
 */

// What another application's Auth.js leaves: its own session, sealed with a
// secret that is not ours, and the cookies its sign-in form keeps.
const THEIRS = 'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..another-application.not-ours.x'
const THEIR_COOKIES = ['authjs.session-token', 'authjs.csrf-token', 'authjs.callback-url']

test('another application’s cookies on this host do not sign anybody out', async ({
  page,
  context,
}) => {
  await signUp(page)
  const domain = new URL(page.url()).hostname
  await context.addCookies(
    THEIR_COOKIES.map((name) => ({
      name,
      value: THEIRS,
      domain,
      path: '/',
      httpOnly: true,
      sameSite: 'Lax' as const,
    })),
  )

  // Onboarding goes on to the end: the username, the genres, the rules.
  await page.getByLabel('Username').fill(uniqueUsername())
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: /take this name/i }).click()
  await expect(page).toHaveURL(/\/onboarding\/genres/u)
  for (const genre of ['Literary fiction', 'Fantasy', 'Horror']) {
    await page.getByRole('button', { name: genre, exact: true }).click()
  }
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('checkbox', { name: /community rules/i }).check()
  await page.getByRole('button', { name: /finish/i }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: /^good (morning|afternoon|evening)/iu }),
  ).toBeVisible()

  // And the other application's cookies are as it left them.
  const kept = await context.cookies()
  for (const name of THEIR_COOKIES) {
    expect(kept.find((cookie) => cookie.name === name)?.value).toBe(THEIRS)
  }
})
