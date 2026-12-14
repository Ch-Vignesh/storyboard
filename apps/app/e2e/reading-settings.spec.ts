import { expect, test } from '@playwright/test'

import { signUpAndOnboard } from './helpers'

/**
 * Phase 14, item 7.5 (NFR-5) — reading settings apply at once, for everyone,
 * everywhere: a guest has the controls, the next page arrives already set
 * from the server rather than jumping after load, and every page that sets a
 * manuscript follows, not only the reader.
 */
test('a guest sets the type size once, and every page arrives set', async ({ page }) => {
  const story = '/s/pride-and-prejudice-seedpride01'
  await page.goto(story)
  const manuscript = page.locator('.manuscript').first()
  await expect(manuscript).toBeVisible()
  const before = parseFloat(await manuscript.evaluate((node) => getComputedStyle(node).fontSize))

  await page.getByRole('button', { name: 'Reading' }).click()
  await expect(page.getByText('Kept on this device.')).toBeVisible()
  const size = page.getByLabel('Type size')
  await size.focus()
  // Four steps of five: 100% to 120%.
  for (let step = 0; step < 4; step += 1) await page.keyboard.press('ArrowRight')
  await expect(page.getByText('120%')).toBeVisible()
  await expect
    .poll(async () =>
      parseFloat(await manuscript.evaluate((node) => getComputedStyle(node).fontSize)),
    )
    .toBeCloseTo(before * 1.2, 1)

  // The next page is drawn at the setting by the server, before any script.
  const html = await (await page.request.get(story)).text()
  expect(html).toMatch(/--reading-type-scale:\s*1\.2\b/u)

  // A request's page sets its ask as a manuscript, and follows too.
  const request = page.locator('a[href*="/help/"]:not([href$="/help/new"])').first()
  const requestPath = (await request.count()) ? await request.getAttribute('href') : null
  if (requestPath) {
    await page.goto(requestPath)
    await expect
      .poll(async () =>
        parseFloat(
          await page
            .locator('.manuscript')
            .first()
            .evaluate((node) => getComputedStyle(node).fontSize),
        ),
      )
      .toBeCloseTo(before * 1.2, 1)
  }
})

/**
 * Phase 16, item C.6 (R-2, decision 0054) — the page itself: paper, sepia or
 * night, chosen in the same panel, drawn by the server from the next request
 * on, and only the reader's page: the desk around it stays as it is.
 */
test('a guest turns the page to night, and the next page arrives on it', async ({ page }) => {
  const story = '/s/pride-and-prejudice-seedpride01'
  await page.goto(story)
  const sheet = page.locator('.reading-page')
  const ground = () => sheet.evaluate((node) => getComputedStyle(node).backgroundColor)
  const paper = await ground()

  await page.getByRole('button', { name: 'Reading' }).click()
  const night = page.getByRole('button', { name: 'Night', exact: true })
  await expect(night).toHaveAttribute('aria-pressed', 'false')
  await night.click()
  await expect(night).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('html')).toHaveAttribute('data-reading-theme', 'night')
  // The night page is the frame's ink; the desk around it does not change.
  await expect.poll(ground).toBe('rgb(22, 26, 51)')
  expect(
    await page.locator('body').evaluate((node) => getComputedStyle(node).backgroundColor),
  ).toBe('rgb(243, 244, 248)')

  // The server draws the next page on it, before any script.
  const html = await (await page.request.get(story)).text()
  expect(html).toMatch(/data-reading-theme="night"/u)

  // Sepia, then back to paper.
  await page.getByRole('button', { name: 'Sepia', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-reading-theme', 'sepia')
  await page.getByRole('button', { name: 'Paper', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-reading-theme', 'paper')
  await expect.poll(ground).toBe(paper)
})

/**
 * The 2026-12-05 audit — a member's choice holds when they turn the chapter.
 * The next chapter's controls read the account's copy as it was when the
 * story opened, put the old page back over the new one, and wrote that into
 * the cookie, so the choice was lost on every page after.
 */
test('a member turns the page to night, and the next chapter stays on it', async ({ page }) => {
  await signUpAndOnboard(page)
  // A seeded story of more than one chapter.
  const story = '/s/the-yellow-wallpaper-seedyellow1'
  await page.goto(`${story}/c/1`)
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-reading-theme', 'paper')

  await page.getByRole('button', { name: 'Reading' }).click()
  // Saved to the account before turning the page, as a reader would wait.
  const saved = page.waitForResponse(
    (response) => response.url().includes('user.setReadingPreferences') && response.ok(),
  )
  await page.getByRole('button', { name: 'Night', exact: true }).click()
  await expect(html).toHaveAttribute('data-reading-theme', 'night')
  await saved
  await page.keyboard.press('Escape')

  // Turned in the page, not loaded afresh: the reader's own Contents.
  await page
    .getByRole('navigation', { name: 'Contents' })
    .getByRole('link', { name: /^2\./u })
    .click()
  await expect(page).toHaveURL(new RegExp(`${story}/c/2$`, 'u'))
  await expect(page.locator('.manuscript').first()).toBeVisible()
  // Long enough for the account's copy to have been read and applied.
  await page.waitForTimeout(1_500)
  await expect(html).toHaveAttribute('data-reading-theme', 'night')

  // And the page after that arrives on it, from the server.
  await page.reload()
  await expect(html).toHaveAttribute('data-reading-theme', 'night')
})
