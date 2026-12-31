import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { FIELDS, serveFields } from './fixtures/fields'
import { handsOn, likesTools } from './fixtures/hands-on'
import { DEV_URL, expect, test } from './helpers'

const open = (page: Page, hash: string) => page.goto(`${DEV_URL}/${hash}`)
const star = (page: Page) => page.locator('.field-groups .fit')
const why = (page: Page) => page.locator('details.fit')

/** Good with tools and shapes, and likes them, as soon as there is something to go by. */
async function createLearner(page: Page, ageBand: string, grade: number, known = true) {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(
    async ({ ageBand, mastery, records }) => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'star', ageBand })
      await store.saveEngine(id, { mastery, records })
      store.close()
    },
    {
      ageBand,
      mastery: known ? handsOn : [],
      records: { start: { grade }, ...(known && { interests: likesTools }) },
    },
  )
}

test('an industry has a star of its own, also when a field has the same id', async ({ page }) => {
  await createLearner(page, '6-8', 6)
  // Energy is a field and an industry. The path that fits belongs to building trades, which leads to construction.
  const energy = { ...FIELDS.fields.find(({ id }) => id === 'chemistry')!, id: 'energy', title: 'Energy' }
  await serveFields(page, { ...FIELDS, fields: [...FIELDS.fields, energy] })
  await open(page, '#fields')
  await expect(star(page)).toHaveCount(1)
  await page.getByRole('radio', { name: 'Industries' }).check()
  await expect(page.getByRole('link', { name: /^Construction, Fits you/ })).toBeVisible()
  await expect(star(page)).toHaveCount(1)
  await page.getByText('Fits you: Construction. Why?').click()
  await expect(why(page).getByText(/^Building trades leads here\. You are strong in/)).toBeVisible()
  await open(page, '#fields=industry.construction')
  await expect(page.locator('.card.fit')).toContainText('Building trades leads here.')
  for (const id of ['energy', 'industry.energy']) {
    await open(page, `#fields=${id}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Energy')
    await expect(page.locator('.fit')).toHaveCount(0)
  }
})

test('a star marks what fits, with its reason one tap away', async ({ page }) => {
  await createLearner(page, '6-8', 6)
  await serveFields(page)
  await open(page, '#fields')
  await expect(star(page)).toHaveText(['Fits you'])
  await expect(page.getByRole('link', { name: /^Building trades, Fits you, .* skills$/ })).toBeVisible()
  const reason = /You are strong in .*, and you like making and fixing/
  await expect(why(page).getByText(reason)).toBeHidden()
  await page.getByText('Fits you: Building trades. Why?').click()
  await expect(why(page).getByText(reason)).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  // It stays under Need, and Names is only names.
  await page.getByRole('radio', { name: 'Need' }).check()
  await expect(page.getByRole('link', { name: 'Building trades, Fits you, Faster' })).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Show as a list' }).click()
  await expect(star(page)).toHaveText(['Fits you'])
  await page.getByRole('radio', { name: 'Names' }).check()
  await expect(page.locator('.fit')).toHaveCount(0)

  await open(page, '#fields=building-trades')
  await expect(page.locator('.card.fit')).toContainText(reason)
  // Another field is as open as this one, and nothing says that it does not fit.
  await open(page, '#fields=chemistry')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Chemistry')
  await expect(page.locator('.fit')).toHaveCount(0)
})

test('before there is enough to go by, there is no star', async ({ page }) => {
  await createLearner(page, '6-8', 6, false)
  await serveFields(page)
  await open(page, '#fields')
  await expect(page.getByText('Once you have done more, a star marks what fits you.')).toBeVisible()
  await expect(page.locator('.fit')).toHaveCount(0)
})

test('below grade 6 only the grown-ups see the star', async ({ page }) => {
  await createLearner(page, '3-5', 5)
  // The look of older learners does not change that.
  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    await store.setPreferences((await store.activeProfile()).id, { look: '6-8' })
    store.close()
  })
  await serveFields(page)
  await open(page, '#fields')
  await expect(page.getByRole('radio', { name: 'My progress' })).toBeChecked()
  await expect(page.locator('.fit')).toHaveCount(0)
  await expect(page.getByText(/a star marks/)).toHaveCount(0)

  for (const id of ['building-trades', 'grown.building-trades']) {
    await open(page, `#fields=${id}`)
    await expect(page.getByRole('heading', { name: 'Ways to work in it' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Learn toward this' })).toHaveCount(0)
  }
  await open(page, '#fields=grown.ups')
  await expect(star(page)).toHaveText(['Fits them'])
  await page.getByText('Fits them: Building trades. Why?').click()
  await expect(
    why(page).getByText(/^Why, in words written to the learner: “You are strong in/),
  ).toBeVisible()
})

const saved = (page: Page) =>
  page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const { fields, plan } = await store.records((await store.activeProfile()).id)
    store.close()
    const items = (plan?.items ?? []) as { field?: string; reason: string }[]
    return { fields, reasons: items.filter(({ field }) => field).map(({ reason }) => reason) }
  })

test('a learner can learn toward a field, sees it in the plan and can stop', async ({ page }) => {
  // A dialog that is still fading in has too little contrast.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await createLearner(page, '6-8', 6)
  await serveFields(page)
  await open(page, '#fields=building-trades')
  const choose = page.getByRole('button', { name: 'Learn toward this', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Add Building trades to your plan?' })
  await choose.click()
  await expect(dialog.getByText('You start with work at your level:')).toBeVisible()
  await expect(dialog.getByRole('listitem').first()).toHaveText(/, \d+ min$/)
  await expect(dialog.getByText('Your basics stay in your plan,')).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  // Looking changes nothing.
  await dialog.getByRole('button', { name: 'Not now' }).click()
  expect((await saved(page)).fields ?? {}).toEqual({})

  await choose.click()
  await dialog.getByRole('button', { name: 'Add it' }).click()
  await expect(page.getByText('You learn toward this.')).toBeVisible()
  expect((await saved(page)).fields).toEqual({ 'building-trades': { choice: 'followed' } })

  await open(page, '#plan')
  await page.getByRole('button', { name: 'Make my plan' }).click()
  await expect.poll(async () => (await saved(page)).reasons.join()).toContain('Building trades')
  const [reason] = (await saved(page)).reasons
  await expect(page.getByText(reason!).first()).toBeVisible()

  for (const hash of ['#fields', '#pathway']) {
    await open(page, hash)
    await expect(page.getByText('You learn toward: Building trades.')).toBeVisible()
  }
  await page.getByText('You learn toward:').getByRole('link', { name: 'Building trades' }).click()
  await page.getByRole('button', { name: 'Stop learning toward this' }).click()
  await expect(choose).toBeVisible()
  expect(await saved(page)).toEqual({ fields: {}, reasons: [] })
  await open(page, '#fields')
  await expect(star(page)).toHaveCount(1)
  await expect(page.getByText('You learn toward:')).toHaveCount(0)
})

test('an industry can be chosen too, and one without courses says so', async ({ page }) => {
  await createLearner(page, '6-8', 6)
  await serveFields(page)
  await open(page, '#fields=chemistry')
  await page.getByRole('button', { name: 'Learn toward this', exact: true }).click()
  await expect(page.getByRole('dialog').getByText(/There is no new course for it yet/)).toBeVisible()
  await page.keyboard.press('Escape')
  await open(page, '#fields=industry.construction')
  await page.getByRole('button', { name: 'Learn toward this', exact: true }).click()
  await page.getByRole('button', { name: 'Add it' }).click()
  await expect(page.getByText('You learn toward this.')).toBeVisible()
  expect((await saved(page)).fields).toEqual({ 'industry.construction': { choice: 'followed' } })
})

test('with a plan for today it says when the plan changes, and a younger look can still stop it', async ({
  page,
}) => {
  await createLearner(page, '6-8', 6)
  await serveFields(page)
  await open(page, '#plan')
  await page.getByRole('button', { name: 'Make my plan' }).click()
  await expect(page.locator('.plan-item').first()).toBeVisible()
  await open(page, '#fields=building-trades')
  await page.getByRole('button', { name: 'Learn toward this', exact: true }).click()
  await expect(
    page.getByRole('dialog').getByText(/^(Some of the work that is still open today|Today stays)/),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Add it' }).click()
  await expect(page.getByText('You learn toward this.')).toBeVisible()

  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    await store.setPreferences((await store.activeProfile()).id, { look: '3-5' })
    store.close()
  })
  await page.reload()
  await page.getByRole('button', { name: 'Stop learning toward this' }).click()
  await expect(page.getByRole('button', { name: /earn(ing)? toward this/ })).toHaveCount(0)
  expect((await saved(page)).fields).toEqual({})
})
