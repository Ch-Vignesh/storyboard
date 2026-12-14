import { expect, test } from '@playwright/test'

import { signUpAndOnboard, storyPath } from './helpers'

/**
 * FR-5.4, amended by decision 0057 — the author writes the story so far, or
 * takes it from up to three of the sections before the one asked about: the
 * one just before is ticked to begin with, a fourth cannot be, and the words
 * come in reading order, ready to change before the request opens.
 */

const SECTIONS = [
  'Ruth became harbourmaster of the northern port on a wet Monday, and on her first morning she logged a ship as arriving. It never arrived. She has written the same entry every morning since, eleven years of it, in the same ink.',
  'Nobody in the town has ever asked her about it. The fishermen nod at her on the quay, the girl at the bakery keeps a loaf back on Fridays, and the logbook sits on its shelf at the height she first chose.',
  'In the eleventh winter a letter comes addressed to the harbourmaster, not to Ruth, from a shipping office that closed before she was born. She puts it on the desk unopened and makes tea, and then a second cup.',
  'The second cup goes cold beside the letter while the tide turns. When she finally slits the envelope with the brass knife, there is a single page inside, and the page is a copy of her own first entry.',
] as const

const ASK =
  'I know what is in the letter but not what Ruth does next. She has to answer it somehow without admitting to anyone, herself included, that the ship was never coming.'

test('the story so far is taken from earlier sections, three at most, or written', async ({
  page,
}) => {
  await signUpAndOnboard(page)
  await page.goto('/new')
  await page.getByLabel('Title').fill('The letter for the harbourmaster')
  await page.getByRole('button', { name: 'Literary fiction', exact: true }).click()
  await page.getByRole('button', { name: /create and start writing/i }).click()
  await expect(page).toHaveURL(/\/s\//u)
  const path = storyPath(page)

  // Five sections, the first four written.
  await page.goto(`${path}/contents`)
  for (let count = 2; count <= 5; count += 1) {
    await page.getByRole('button', { name: 'Add a section' }).click()
    await expect(page.getByRole('link', { name: 'Write' })).toHaveCount(count)
  }
  for (const [index, text] of SECTIONS.entries()) {
    await page.goto(`${path}/c/1/${String(index + 1)}/edit`)
    const editor = page.getByRole('textbox', { name: /section text/i })
    await editor.click()
    await editor.pressSequentially(text)
    await page.getByRole('button', { name: /save now/i }).click()
    await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  }

  // Stuck on the fifth, and asking from there.
  await page.goto(`${path}/c/1/5/edit`)
  await page.getByRole('link', { name: 'Ask for help here' }).click()
  await page.getByRole('button', { name: /write what comes next/i }).click()

  const take = page.getByRole('button', { name: 'Take it from earlier sections' })
  const write = page.getByRole('button', { name: 'Write it myself' })
  const which = page.getByRole('group', { name: /^Which sections/u })
  const box = page.getByLabel(/the story so far/i)
  const tick = (place: string) =>
    which.getByRole('checkbox', { name: new RegExp(`^${place} `, 'u') })

  // The section just before is ticked, and its words are in the box.
  await expect(take).toHaveAttribute('aria-pressed', 'true')
  await expect(which.getByRole('checkbox')).toHaveCount(4)
  await expect(tick('1\\.4')).toBeChecked()
  await expect(box).toHaveValue(SECTIONS[3])
  await expect(which).toContainText('1 of 3')

  // Choosing again replaces the words, changes and all, even with the same
  // section as last time; choosing none leaves nothing taken.
  await box.fill('Changed by hand.')
  await tick('1\\.4').uncheck()
  await expect(box).toHaveValue('')
  await tick('1\\.4').check()
  await expect(box).toHaveValue(SECTIONS[3])

  // Three at most, and read in order whatever order they were ticked in.
  await tick('1\\.2').check()
  await tick('1\\.3').check()
  await expect(which).toContainText('3 of 3')
  await expect(tick('1\\.1')).toBeDisabled()
  await expect(box).toHaveValue([SECTIONS[1], SECTIONS[2], SECTIONS[3]].join('\n\n'))
  await expect(page.getByText(/^Taken from the sections you chose\./u)).toBeVisible()

  // Written instead: an empty box, and each way keeps its own words.
  await write.click()
  await expect(write).toHaveAttribute('aria-pressed', 'true')
  await expect(which).toHaveCount(0)
  await expect(box).toHaveValue('')
  await box.fill('Words of my own.')
  await take.click()
  await expect(box).toHaveValue([SECTIONS[1], SECTIONS[2], SECTIONS[3]].join('\n\n'))
  await write.click()
  await expect(box).toHaveValue('Words of my own.')

  // Taken, changed a little, and opened.
  await take.click()
  await box.press('ControlOrMeta+End')
  await box.pressSequentially(' She read it twice.')
  // 42, 39 and 39 words taken, and four more.
  await expect(page.getByText(/^124 words/u)).toBeVisible()
  await page.getByLabel('Title').fill('What is in the letter?')
  await page.getByLabel(/what is wrong/i).fill(ASK)
  await page.getByRole('button', { name: /open this for help/i }).click()

  await expect(page.getByRole('heading', { name: 'What is in the letter?' })).toBeVisible()
  await expect(page.getByText(/^Nobody in the town has ever asked her about it\./u)).toBeVisible()
  await expect(page.getByText(/her own first entry\. She read it twice\.$/u)).toBeVisible()
  await expect(page.getByText(/on a wet Monday/u)).toHaveCount(0)

  // The 2026-12-05 audit — arriving without a section, on the first, with
  // nothing before it, and choosing a later one here. The choice between the
  // two ways was made once, on arrival, so the form stayed on "Write it
  // myself" with no sections offered.
  await page.goto(`${path}/help/new`)
  await page.getByRole('button', { name: /write what comes next/i }).click()
  // Nothing comes before the first section, so there is nothing to take.
  await expect(take).toHaveCount(0)
  await expect(box).toHaveValue('')
  await page.getByLabel('Which section?').selectOption({ index: 4 })
  await expect(take).toHaveAttribute('aria-pressed', 'true')
  await expect(tick('1\\.4')).toBeChecked()
  await expect(box).toHaveValue(SECTIONS[3])

  // Words typed over what was taken are the author's: choosing another
  // section keeps them, as written by them, rather than replacing them.
  await box.fill('In my own words: a letter came, and she has not opened it.')
  await page.getByLabel('Which section?').selectOption({ index: 3 })
  await expect(write).toHaveAttribute('aria-pressed', 'true')
  await expect(box).toHaveValue('In my own words: a letter came, and she has not opened it.')
})
