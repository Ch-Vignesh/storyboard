import { grantAdmin, prisma } from '@storyboard/db'
import { expect, test, type Locator, type Page } from '@playwright/test'

import { openRequest, passage, sendFromComposer, signUpAndOnboard, writeInEditor } from './helpers'

/**
 * Phase 16, item D.1 — every screen on a desktop and on a phone, kept as the
 * baseline the next change is compared against.
 *
 * Not part of a run unless asked for (`SNAPSHOTS=1`): a baseline is this
 * machine's drawing of the faces, and CI's Linux draws them differently, so
 * the pictures are kept beside the specs and out of the repository
 * (`e2e/__screenshots__`, ignored).
 *
 *   make or refresh it:  SNAPSHOTS=1 pnpm exec playwright test snapshots --update-snapshots
 *   compare against it:  SNAPSHOTS=1 pnpm exec playwright test snapshots
 *
 * Each on a database freshly migrated and seeded: the accounts and the story
 * a run makes are in every list a second run reads (Home's stuck passages,
 * Browse), and change the pages' height, which no mask can hide.
 *
 * What changes from one day, or one made-up account, to the next is masked:
 * times and dates, the calendar, the names of the accounts made here, Home's
 * greeting, the counts that depend on what else is in the database, and the
 * addresses with an id in them.
 */
test.skip(!process.env.SNAPSHOTS, 'baselines are made and compared on demand (SNAPSHOTS=1)')

const SIZES = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844 },
] as const

const DATED = /last written|joined|closes|closed|opened|ago|until|since|today|yesterday/iu

async function shoot(page: Page, name: string, extra: Locator[] = []): Promise<void> {
  for (const size of SIZES) {
    await page.setViewportSize({ width: size.width, height: size.height })
    await page.waitForLoadState('networkidle')
    await expect(page, name).toHaveScreenshot(`${name}-${size.name}.png`, {
      fullPage: true,
      animations: 'disabled',
      caret: 'hide',
      maxDiffPixelRatio: 0.02,
      mask: [
        page.locator('time'),
        page.locator('table'),
        page.locator('pre'),
        page.getByText(DATED),
        ...extra,
      ],
    })
  }
}

test('what a guest sees', async ({ page }) => {
  test.setTimeout(600_000)
  for (const path of [
    '/signin',
    '/signup',
    '/rules',
    '/privacy',
    '/terms',
    '/contact',
    '/unsubscribe',
  ]) {
    await page.goto(path)
    await shoot(page, `guest${path.replaceAll('/', '-')}`)
  }
  await page.goto('/browse')
  // The cards, and the counts of them in the band and over the list.
  await shoot(page, 'guest-browse', [
    page.locator('main [href^="/s/"]'),
    page.getByText(/^Open for help · /u),
    page.getByRole('status'),
  ])
  await page.goto('/nothing-is-here')
  await shoot(page, 'guest-not-found')

  // The seeded example, which stays as the seed wrote it.
  const story = '/s/pride-and-prejudice-seedpride01'
  for (const path of [story, `${story}/contributors`, `${story}/lineage`]) {
    await page.goto(path)
    await shoot(page, `guest-example${path.slice(story.length).replaceAll('/', '-') || '-reader'}`)
  }
  await page.goto(story)
  const request = await page
    .locator('a[href*="/help/"]:not([href$="/help/new"])')
    .first()
    .getAttribute('href')
  if (request) {
    await page.goto(request)
    await shoot(page, 'guest-example-request')
  }
  for (const path of [
    '/@example-helper-1',
    '/@example-helper-1/contributions',
    '/@example-helper-1/credits',
  ]) {
    await page.goto(path)
    await shoot(
      page,
      `guest-profile${path.slice('/@example-helper-1'.length).replaceAll('/', '-')}`,
    )
  }
})

test('what a member, a helper and the administrator see', async ({ page, browser }) => {
  test.setTimeout(900_000)
  const me = await signUpAndOnboard(page)
  const { path, requestPath } = await openRequest(page, 'A story for the record')
  const mine = (on: Page) => [
    on.getByText(me.username),
    on.getByRole('heading', { level: 1, name: /^good (morning|afternoon|evening)/iu }),
  ]

  for (const route of [
    '/',
    '/notifications',
    '/suggestions',
    '/invitations',
    '/settings',
    '/new',
    '/import',
  ]) {
    await page.goto(route)
    await shoot(page, `member${route === '/' ? '-home' : route.replaceAll('/', '-')}`, mine(page))
  }
  for (const tab of ['', '/contributions', '/credits']) {
    await page.goto(`/@${me.username}${tab}`)
    await shoot(page, `member-profile${tab.replaceAll('/', '-')}`, mine(page))
  }
  const tools = [
    '',
    '/c/1',
    '/contents',
    '/versions',
    '/publish',
    '/contributors',
    '/coauthors',
    '/lineage',
    '/export',
    '/settings',
    '/c/1/1/edit',
    '/c/1/1/history',
    '/help/new',
  ]
  for (const tool of tools) {
    await page.goto(`${path}${tool}`)
    await shoot(page, `member-story${tool.replaceAll('/', '-') || '-reader'}`, mine(page))
  }
  await page.goto(requestPath)
  await shoot(page, 'member-request', mine(page))

  // A helper writes for it; the author reads it to decide.
  const helperContext = await browser.newContext()
  const helper = await helperContext.newPage()
  const them = await signUpAndOnboard(helper)
  const theirs = (on: Page) => [...mine(on), on.getByText(them.username)]
  await helper.goto(requestPath)
  await helper.getByRole('button', { name: /write a suggestion/i }).click()
  await expect(helper).toHaveURL(/\/write$/u)
  await helper.getByRole('textbox', { name: /your suggestion/i }).click()
  await helper.keyboard.press('Control+a')
  await helper.keyboard.press('Delete')
  await writeInEditor(helper, passage('She did not write the ship down that morning.'))
  await shoot(helper, 'helper-composer', theirs(helper))
  await sendFromComposer(helper)
  await helperContext.close()
  await page.goto(requestPath)
  await page
    .getByRole('link', { name: /read and decide/i })
    .first()
    .click()
  await expect(page).toHaveURL(/\/help\/[^/]+\/s\/[^/]+$/u)
  await shoot(page, 'member-decision', theirs(page))

  // The panel, as its administrator. Its numbers are this database's.
  await grantAdmin(prisma, me.email)
  for (const screen of [
    '',
    '/reports',
    '/people',
    '/names',
    '/seeds',
    '/flags',
    '/events',
    '/errors',
  ]) {
    await page.goto(`/admin${screen}`)
    await shoot(page, `admin${screen.replaceAll('/', '-') || '-overview'}`, [
      ...mine(page),
      page.locator('main dl'),
      page.locator('main ul'),
      page.locator('main ol'),
    ])
  }
})
