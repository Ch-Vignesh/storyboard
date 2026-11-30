import { expect, test, type Locator, type Page } from '@playwright/test'

import { openRequest, passage, signUpAndOnboard } from './helpers'

/**
 * Phase 16, item D.2 (NFR-4) — the help loop by keyboard alone. A helper
 * reaches "Write a suggestion" on the request, writes, sends through the
 * question the composer asks, and comes back by "Sent"; the author reaches
 * "Read and decide" and accepts. Every control in the loop is reached with
 * Tab and pressed with Enter, never clicked; the set-up around it (accounts,
 * the story and its request) uses the flows' helpers.
 */

/**
 * Tab until `target` has the focus, as a person would, and fail if it never
 * does: a control Tab cannot reach, or one the focus cannot leave, ends here.
 */
async function tabTo(page: Page, target: Locator, most = 80): Promise<void> {
  for (let presses = 0; presses < most; presses += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  throw new Error(`Tab did not reach ${target.toString()} in ${String(most)} presses`)
}

test('the help loop, by keyboard alone', async ({ page, browser }) => {
  test.slow()
  const authorContext = await browser.newContext()
  const authorPage = await authorContext.newPage()
  await signUpAndOnboard(authorPage)
  const { requestPath } = await openRequest(authorPage, 'A loop by keyboard')
  const onTheRequest = new RegExp(`${requestPath.replaceAll('/', '\\/')}$`, 'u')

  // The helper: to the composer.
  await signUpAndOnboard(page)
  await page.goto(requestPath)
  await tabTo(
    page,
    page
      .getByRole('complementary', { name: 'Helping with this' })
      .getByRole('button', { name: 'Write a suggestion' }),
  )
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/write$/u)

  // The words, typed where Tab leads; then out of the editor by Tab again.
  await tabTo(page, page.getByRole('textbox', { name: /your suggestion/i }))
  await page.keyboard.press('Control+a')
  await page.keyboard.press('Delete')
  for (const [index, paragraph] of passage(
    'She did not write the ship down that morning.',
  ).entries()) {
    if (index > 0) await page.keyboard.press('Enter')
    await page.keyboard.type(paragraph)
  }
  await tabTo(page, page.getByRole('button', { name: /send this to the author/i }))
  await page.keyboard.press('Enter')

  // The question, and "Sent": both dialogs, both by keyboard.
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await tabTo(page, dialog.getByRole('button', { name: 'Send it', exact: true }))
  await page.keyboard.press('Enter')
  await tabTo(page, page.getByRole('dialog').getByRole('link', { name: 'Back to the request' }))
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(onTheRequest)
  await expect(page.getByText(/waiting on the author/i)).toBeVisible()

  // The author: to the decision, and accept.
  await authorPage.goto(requestPath)
  await tabTo(authorPage, authorPage.getByRole('link', { name: /read and decide/i }).first())
  await authorPage.keyboard.press('Enter')
  await expect(authorPage).toHaveURL(/\/help\/[^/]+\/s\/[^/]+$/u)
  await tabTo(authorPage, authorPage.getByRole('button', { name: /accept into the main draft/i }))
  await authorPage.keyboard.press('Enter')
  await expect(authorPage).toHaveURL(onTheRequest)
  await expect(authorPage.getByText('accepted', { exact: false }).first()).toBeVisible()

  await authorContext.close()
})
