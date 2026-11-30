import { expect, test } from '@playwright/test'

/**
 * FR-11.3 (phase 14, item 9.1) — browse pages through everything: the count
 * is of everything the filters match, "Show more" adds the next page below
 * the cards already read, and each card says when its request was opened.
 * Read-only, so it runs against a deployment too.
 *
 * The seeded library alone holds more open requests than one page, so the
 * first page here is never the whole of it.
 */
/**
 * Phase 16, item D.5 — "How long"'s boxes. Enter did nothing in them, and
 * "Clear filters" left the old number in the box, where leaving the box
 * applied the cleared filter again.
 */
test('a word bound applies on Enter, and clearing the filters empties its box', async ({
  page,
}) => {
  await page.goto('/browse')
  const from = page.getByLabel('From', { exact: true })
  await from.fill('200')
  await from.press('Enter')
  await expect(page).toHaveURL(/[?&]min=200/u)
  await expect(from).toHaveValue('200')

  await page.getByRole('button', { name: /^Clear 1 filter$/u }).click()
  await expect(page).toHaveURL(/\/browse$/u)
  await expect(from).toHaveValue('')

  // Into the emptied box and out again: nothing is asked for.
  const applied = page
    .waitForRequest((request) => /[?&]min=/u.test(request.url()), { timeout: 1500 })
    .then(
      () => true,
      () => false,
    )
  await from.focus()
  await page.getByLabel('To', { exact: true }).focus()
  expect(await applied).toBe(false)
  await expect(page).toHaveURL(/\/browse$/u)
})

test('browse shows how many there are, and shows more of them @deployed', async ({ page }) => {
  await page.goto('/browse')
  const requests = page.getByRole('list', { name: 'Passages open for help' }).locator(':scope > li')
  const status = page.getByRole('status').first()

  await expect(status).toHaveText(/^Showing \d+ of \d+$/u)
  const [, shown, total] =
    /^Showing (\d+) of (\d+)$/u.exec((await status.textContent()) ?? '') ?? []
  expect(Number(total)).toBeGreaterThan(Number(shown))
  await expect(requests).toHaveCount(Number(shown))
  // Item 9.1 — when each was opened. An example stays open, so it gives no
  // day it closes on (item 0.1 of the languages and redesign plan); a real
  // request's day is read in request-edit.spec.ts.
  const example = requests.filter({ has: page.getByText('Example', { exact: true }) }).first()
  await expect(example).toContainText(/Opened \d{1,2} \w+/u)
  await expect(example).not.toContainText('Closes on')

  await page.getByRole('button', { name: /^Show \d+ more passages?$/u }).click()
  await expect(requests).not.toHaveCount(Number(shown))
  const after = await requests.count()
  expect(after).toBeGreaterThan(Number(shown))
  // Still counting the same whole, from further down it.
  await expect(status).toHaveText(
    after < Number(total)
      ? `Showing ${String(after)} of ${total ?? ''}`
      : `${total ?? ''} passages`,
  )
})
