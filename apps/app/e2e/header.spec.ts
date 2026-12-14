import { expect, test, type Page } from '@playwright/test'

import { signUpAndOnboard, storyPath } from './helpers'

/**
 * Phase 16, items B.1, B.2 and B.4 (decision 0054, R-3) — the frame a page
 * is drawn in follows who is looking. A guest gets a white top bar whose name
 * leads to Browse, which needs no account, and the two ways in. A member gets
 * the ink sidebar on every page that is not a focused task: a story's tools,
 * their profile and the public pages included, so following a link never
 * strands them without notifications or a way out (phase 14, item 4.1).
 */
const sidebar = (page: Page) => page.getByRole('navigation', { name: 'Draftboard' })

async function fitsSideways(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
}

test('a guest gets the top bar, a member the sidebar, on every page that is not a task', async ({
  page,
}) => {
  // A guest, on a public page.
  await page.goto('/rules')
  const bar = page.getByRole('banner')
  await expect(bar.getByRole('link', { name: 'Draftboard' })).toHaveAttribute('href', '/browse')
  await expect(bar.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible()
  await expect(bar.getByRole('link', { name: 'Start writing' })).toHaveAttribute('href', '/signup')
  await expect(page.getByRole('button', { name: 'Sign out' })).toHaveCount(0)
  await expect(sidebar(page)).toHaveCount(0)
  // Item 4.10 — the rules page's own way back goes where a guest may go.
  await expect(page.getByRole('link', { name: 'Back to Draftboard' })).toHaveAttribute(
    'href',
    '/browse',
  )
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' })).toBeVisible()
  // A page that is not there: its mark leads a guest to Browse as well, not
  // to `/`, which asks them to sign in (2026-12-05 audit).
  await page.goto('/no-such-page-here')
  await expect(page.getByRole('banner').getByRole('link', { name: 'Draftboard' })).toHaveAttribute(
    'href',
    '/browse',
  )

  // A member, on a story's tools, their profile and the public pages.
  const { username } = await signUpAndOnboard(page)
  await page.goto('/new')
  await page.getByLabel('Title').fill('A story with a frame')
  await page.getByRole('button', { name: 'Literary fiction', exact: true }).click()
  await page.getByRole('button', { name: /create and start writing/i }).click()
  await expect(page).toHaveURL(/\/s\//)
  const story = storyPath(page)

  for (const url of [
    `${story}/contents`,
    `${story}/contributors`,
    `${story}/versions`,
    `/@${username}`,
    '/rules',
    '/contact',
    '/browse',
    '/notifications',
    '/settings',
  ]) {
    await page.goto(url)
    const nav = sidebar(page)
    await expect(nav.getByRole('link', { name: 'Draftboard' }), url).toHaveAttribute('href', '/')
    await expect(nav.getByRole('link', { name: 'Start a story' }), url).toBeVisible()
    await expect(nav.getByRole('link', { name: 'Your suggestions' }), url).toBeVisible()
    await expect(nav.getByRole('link', { name: 'Notifications' }), url).toBeVisible()
    await expect(nav.getByRole('button', { name: 'Sign out' }), url).toBeVisible()
    // The story they write is listed by name, and leads to its tools.
    await expect(nav.getByRole('link', { name: 'A story with a frame' }), url).toHaveAttribute(
      'href',
      `${story}/contents`,
    )
  }

  // The current page is marked, for sight and for a screen reader.
  await page.goto('/notifications')
  await expect(sidebar(page).getByRole('link', { name: 'Notifications' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(sidebar(page).getByRole('link', { name: 'Home' })).not.toHaveAttribute(
    'aria-current',
    'page',
  )
  // Their name leads to their profile.
  const profile = sidebar(page).getByRole('link', { name: new RegExp(`@${username}`, 'u') })
  await expect(profile).toHaveAttribute('href', `/@${username}`)
  await expect(profile).not.toHaveAttribute('aria-current', 'page')
  // And is marked there, at the address it gives, though the server serves
  // the page from /u/{username} (suspected in the 2026-12-05 audit; it holds).
  await page.goto(`/@${username}`)
  await expect(profile).toHaveAttribute('aria-current', 'page')
  await expect(sidebar(page).getByRole('link', { name: 'Home' })).not.toHaveAttribute(
    'aria-current',
    'page',
  )

  // Starting a story is a focused task: no sidebar, and the way back to Home.
  await page.goto('/new')
  await expect(sidebar(page)).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')

  // The reader keeps its own header (item C.6): Browse in its row, and the
  // account behind the member's picture, with their profile and Sign out.
  await page.goto(story)
  const header = page.locator('header').first()
  await expect(header.getByRole('link', { name: 'Browse' })).toBeVisible()
  await expect(header.getByRole('link', { name: 'Draftboard' })).toHaveAttribute('href', '/')
  const account = header.getByRole('button', { name: 'Your account' })
  await account.click()
  await expect(account).toHaveAttribute('aria-expanded', 'true')
  await expect(header.getByRole('link', { name: `@${username}` })).toHaveAttribute(
    'href',
    `/@${username}`,
  )
  await expect(header.getByRole('button', { name: 'Sign out' })).toBeVisible()
  // Escape closes it and hands focus back.
  await page.keyboard.press('Escape')
  await expect(account).toHaveAttribute('aria-expanded', 'false')
  await expect(account).toBeFocused()
  await expect(header.getByRole('button', { name: 'Sign out' })).toBeHidden()
})

/**
 * The 2026-12-05 audit — the sidebar names its member as settings were just
 * told to. It is drawn on the server with the page's frame, and kept the old
 * name after Save, on this page and the next, until a reload.
 */
test('a new name to show is the sidebar’s at once', async ({ page }) => {
  const { username } = await signUpAndOnboard(page)
  await page.goto('/settings')
  await page.waitForLoadState('networkidle')
  const profile = page.locator('section#profile')
  await profile.getByLabel('Name to show').fill('Marguerite Okafor')
  await profile.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(profile.locator('form').getByRole('status')).toHaveText('Saved.')

  const own = sidebar(page).getByRole('link', { name: new RegExp(`@${username}`, 'u') })
  await expect(own).toContainText('Marguerite Okafor')
  // And on the next page, reached in the page rather than loaded afresh.
  await sidebar(page).getByRole('link', { name: 'Home' }).click()
  await expect(page).toHaveURL(/\/$/u)
  await expect(own).toContainText('Marguerite Okafor')
})

/**
 * Phase 14, item 4.2, kept by phase 16, item B.1 — at phone width a guest's
 * links and a member's sidebar fold behind "Menu": a disclosure that says
 * whether it is open, closes on Escape, and hands focus back to the button.
 */
test('at phone width the frame folds into a menu that opens, closes on Escape and keeps focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/rules')
  const menu = page.getByRole('banner').getByRole('button', { name: 'Menu' })
  await expect(menu).toBeVisible()
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('link', { name: 'Start writing' })).toBeHidden()

  await menu.click()
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('link', { name: 'Start writing' })).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('link', { name: 'Start writing' })).toBeHidden()
  await expect(menu).toBeFocused()
  expect(await fitsSideways(page)).toBe(true)

  // From `sm` up the button is gone and the links are a row.
  await page.setViewportSize({ width: 1024, height: 800 })
  await expect(menu).toBeHidden()
  await expect(page.getByRole('link', { name: 'Start writing' })).toBeVisible()

  // A member: the ink bar's Menu opens the sidebar's own list.
  await page.setViewportSize({ width: 390, height: 844 })
  await signUpAndOnboard(page)
  await page.goto('/settings')
  const memberMenu = page.getByRole('banner').getByRole('button', { name: 'Menu' })
  await expect(memberMenu).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('link', { name: 'Your suggestions' })).toBeHidden()
  await memberMenu.click()
  await expect(memberMenu).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('link', { name: 'Your suggestions' })).toBeVisible()
  // In the menu: settings has a Sign out of its own, which asks first (phase 16, item C.16).
  await expect(
    page.getByRole('banner').getByRole('button', { name: 'Sign out', exact: true }),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(memberMenu).toHaveAttribute('aria-expanded', 'false')
  await expect(memberMenu).toBeFocused()
  expect(await fitsSideways(page)).toBe(true)

  // Following a link inside it closes it, and goes there.
  await memberMenu.click()
  await page.getByRole('link', { name: 'Your suggestions' }).click()
  await expect(page).toHaveURL(/\/suggestions$/u)
  await expect(page.getByRole('banner').getByRole('button', { name: 'Menu' })).toHaveAttribute(
    'aria-expanded',
    'false',
  )

  // Leaving by anything else closes it as well: the bell beside it, and Back.
  // Both left it open over the next page (2026-12-05 audit).
  await memberMenu.click()
  await expect(memberMenu).toHaveAttribute('aria-expanded', 'true')
  // The bar's bell, which comes before the open menu's own Notifications.
  await page
    .getByRole('banner')
    .getByRole('link', { name: /^Notifications/u })
    .first()
    .click()
  await expect(page).toHaveURL(/\/notifications$/u)
  await expect(memberMenu).toHaveAttribute('aria-expanded', 'false')
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'Your suggestions' }),
  ).toBeHidden()
  await memberMenu.click()
  await expect(memberMenu).toHaveAttribute('aria-expanded', 'true')
  await page.goBack()
  await expect(page).toHaveURL(/\/suggestions$/u)
  await expect(memberMenu).toHaveAttribute('aria-expanded', 'false')

  // A tablet and a small laptop: the bar, then the sidebar, and nothing sideways.
  for (const width of [834, 1024, 1279]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    expect(await fitsSideways(page), `${String(width)} px scrolls sideways`).toBe(true)
  }
  await expect(sidebar(page).getByRole('link', { name: 'Home' })).toBeVisible()
  await expect(page.getByRole('banner').getByRole('button', { name: 'Menu' })).toBeHidden()

  // Sign out, from the phone's menu, signs out. The menu closed on the press
  // and took the form with it before it could send, so nothing happened at
  // all (2026-12-05 audit, the one high finding).
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await memberMenu.click()
  await page.getByRole('banner').getByRole('button', { name: 'Sign out', exact: true }).click()
  await expect(page).toHaveURL(/\/signin/u)
  await page.goto('/settings')
  await expect(page).toHaveURL(/\/signin/u)
})

/**
 * The 2026-10-26 final pass on item 4.3. An author's actions on the reader
 * are a dozen buttons and the account, and from `md` up they sat in one row
 * that never wrapped: a portrait tablet and a 1024 px laptop scrolled the
 * page sideways. Below `xl` they fold behind "More", as on a phone.
 */
test('an author’s reader fits a tablet and a small laptop, with its actions behind More', async ({
  page,
}) => {
  await signUpAndOnboard(page)
  await page.goto('/new')
  await page.getByLabel('Title').fill('A story read on a tablet')
  await page.getByRole('button', { name: 'Literary fiction', exact: true }).click()
  await page.getByRole('button', { name: /create and start writing/i }).click()
  await expect(page).toHaveURL(/\/s\//)
  const story = storyPath(page)

  for (const width of [834, 1024, 1279]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(story)
    expect(await fitsSideways(page), `${String(width)} px scrolls sideways`).toBe(true)
    const more = page.locator('header').first().getByRole('button', { name: 'More' })
    await expect(more, `${String(width)} px`).toBeVisible()
    await more.click()
    await expect(page.getByRole('link', { name: 'Versions' })).toBeVisible()
  }
})
