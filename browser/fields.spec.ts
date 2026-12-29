import type { Page } from '@playwright/test'
import welding from '../content/pathways/welding.json' with { type: 'json' }
import { FIELDS, serveFields } from './fixtures/fields'
import { DEV_URL, expect, test } from './helpers'

const heading = (page: Page, level = 1) => page.getByRole('heading', { level })
const open = (page: Page, hash: string) => page.goto(`${DEV_URL}/${hash}`)
const tiles = (page: Page) => page.locator('.field-groups a')
const names = (page: Page) => page.locator('.field-groups .field-name')
const IN_ORDER = ['Chemistry', 'Physics', 'Building trades', 'Civil engineering']

/** A learner who has the first skill of the welding path. */
async function createLearner(page: Page, ageBand = '6-8') {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(
    async ({ ageBand, skill }) => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'star', ageBand })
      const now = Date.now()
      const known = {
        skill,
        ability: 4,
        uncertainty: 0.2,
        startAbility: 0,
        startUncertainty: 1,
        halfLife: 100,
        attempts: 20,
        lastSeen: now,
        updated: now,
        successDays: 3,
        lastSuccess: now,
        information: 40,
        weighted: 160,
      }
      await store.saveEngine(id, { mastery: [known], records: { start: { grade: 6 } } })
      store.close()
    },
    { ageBand, skill: welding.stages[0]!.skills[0]! },
  )
}

test('a learner finds the page under Paths, changes the view and opens a field', async ({ page }) => {
  await createLearner(page)
  await serveFields(page)
  await open(page, '#pathway')
  await page.getByRole('link', { name: 'Fields and industries' }).click()
  await expect(heading(page)).toHaveText('Fields and industries')
  await expect(heading(page, 2)).toHaveText(['Science', 'Build and power'])
  await expect(names(page)).toHaveText(IN_ORDER)

  // My progress is on, in words for a screen reader.
  await expect(page.getByRole('radio', { name: 'My progress' })).toBeChecked()
  const trades = page.getByRole('link', { name: /^Building trades, 1 of \d+ skills$/ })
  await expect(trades.locator('.track')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Chemistry, Courses are being written' })).toBeVisible()

  await page.getByRole('radio', { name: 'My progress' }).press('ArrowLeft')
  await expect(page.getByRole('radio', { name: 'Names' })).toBeFocused()
  await expect(page.getByRole('status').filter({ hasText: 'Fields, Names, as tiles.' })).toBeAttached()
  await expect(page.locator('.field-groups .track')).toHaveCount(0)
  await expect(names(page)).toHaveText(IN_ORDER)
  await page.getByRole('radio', { name: 'My progress' }).check()

  await trades.click()
  await expect(heading(page)).toHaveText('Building trades')
  await expect(page.getByRole('progressbar', { name: 'Skills you have' })).toHaveAttribute(
    'aria-valuetext',
    /^1 of \d+ skills$/,
  )
  await expect(heading(page, 3).filter({ hasText: /^(Technician|Professional)$/ })).toHaveText([
    'Technician',
    'Professional',
  ])
  await expect(page.getByText('Jobs: Line workers')).toBeVisible()
  await expect(page.getByRole('link', { name: welding.title })).toHaveAttribute('href', '#pathway=welding')
  await expect(page.getByRole('link', { name: 'Sample: naming parts of a whole' })).toBeVisible()

  await page.getByRole('link', { name: 'Construction' }).click()
  await expect(heading(page)).toHaveText('Construction')
  await expect(page).toHaveURL(/#fields=industry\.construction$/)
  await expect(page.locator('.field-links a')).toHaveText(['Civil engineering', 'Building trades'])

  // Going back shows the industries, where this one is.
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByRole('radio', { name: 'Industries' })).toBeChecked()
  await expect(names(page)).toHaveText(['Construction', 'Energy'])
  await expect(page).toHaveURL(/#fields$/)
})

test('remembers the list, which has the same fields in the same order', async ({ page }) => {
  await createLearner(page)
  await serveFields(page)
  await open(page, '#fields')
  await page.getByRole('button', { name: 'Show as a list' }).click()
  await expect(tiles(page).first()).toContainText('Courses are being written')
  await expect(names(page)).toHaveText(IN_ORDER)
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const path = '/src/app/storage/store.ts'
        const { openStore } = await import(/* @vite-ignore */ path)
        const store = await openStore()
        const { fieldsAs } = await store.preferences((await store.activeProfile()).id)
        store.close()
        return fieldsAs
      }),
    )
    .toBe('list')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Show as tiles' })).toBeVisible()
})

test('an industry leads to its example', async ({ page }) => {
  await serveFields(page)
  await open(page, '#fields=industry.energy')
  await expect(page.getByRole('link', { name: /^Can we keep the lights on\?/ })).toHaveAttribute(
    'href',
    '#course=energy-moves&example=keep-the-lights-on',
  )
  await open(page, '#fields=industry.gone')
  await expect(heading(page)).not.toHaveText('Energy')
})

test('works before anyone is set up, with names only', async ({ page }) => {
  await serveFields(page)
  await open(page, '#pathway')
  await page.getByRole('link', { name: 'Fields and industries' }).click()
  await expect(names(page)).toHaveText(IN_ORDER)
  await expect(page.getByRole('radio', { name: 'My progress' })).toHaveCount(0)
  await tiles(page).first().click()
  await expect(heading(page)).toHaveText('Chemistry')
  await expect(page.getByRole('progressbar')).toHaveCount(0)
  await expect(page.getByText('still being written')).toBeVisible()
})

test('a young learner sees things to try, and grown-ups see the progress', async ({ page }) => {
  await createLearner(page, '3-5')
  await serveFields(page)
  await open(page, '#pathway')
  await page.getByRole('link', { name: 'What do people do with it?' }).click()
  await expect(names(page)).toHaveText(IN_ORDER)
  await expect(page.getByRole('radio', { name: 'My progress' })).toHaveCount(0)
  await tiles(page).nth(2).click()
  await expect(heading(page)).toHaveText('Building trades')
  await expect(page.getByRole('progressbar')).toHaveCount(0)

  await open(page, '#strengths=grown-ups')
  await page.getByRole('link', { name: 'Fields and industries' }).click()
  await expect(page.getByRole('radio', { name: 'My progress' })).toBeChecked()
  await tiles(page).nth(2).click()
  await expect(page.getByRole('progressbar')).toBeVisible()
  // The same field for the child, right after it.
  await open(page, '#fields=building-trades')
  await expect(page).toHaveURL(/#fields=building-trades$/)
  await expect(page.getByRole('progressbar')).toHaveCount(0)
  // Again once the field is there, because the page has no bar either while it opens.
  await expect(heading(page)).toHaveText('Building trades')
  await expect(page.getByRole('progressbar')).toHaveCount(0)
  await page.goBack()
  await expect(page.getByRole('progressbar')).toBeVisible()
  // Back leads where the screen on the page says, so each press waits for its screen.
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(heading(page)).toHaveText('Fields and industries')
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(heading(page)).toHaveText('For grown-ups')
})

test('nothing leads to the page while there are no fields', async ({ page }) => {
  await serveFields(page, { ...FIELDS, fields: [], industries: [] })
  await open(page, '#pathway')
  await expect(heading(page)).toHaveText('Paths')
  await expect(page.getByRole('link', { name: 'Fields and industries' })).toHaveCount(0)
  await open(page, '#fields')
  await expect(page.getByText('The first fields are being written.')).toBeVisible()
})
