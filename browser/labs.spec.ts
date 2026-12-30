import type { Page } from '@playwright/test'
import sample from '../content/courses/sample-fractions/labs/fraction-strips.json' with { type: 'json' }
import { DEV_URL, expect, test, ON_A_BUSY_MACHINE } from './helpers'

// The Labs page, the sorted list of courses, and what the end of a lab suggests (docs/design/flows.md, 7 and 16).
const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const title = (page: Page) => page.locator('.lab h2')
const act = (page: Page, id: string) => page.locator(`.env-actions [data-action="${id}"]`).press('Enter')
const group = (page: Page, name: string) =>
  page.locator('.browse-group').filter({ has: page.locator('summary b', { hasText: name }) })

const labGroup = (page: Page, name: string) =>
  page.locator('.lab-group').filter({ has: page.locator('h3', { hasText: name }) })

async function withLearner(page: Page, ageBand: string, grade: number, records: object = {}) {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(
    async ({ ageBand, grade, records }) => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand })
      await store.saveEngine(id, { records: { start: { grade }, ...records } })
      store.close()
    },
    { ageBand, grade, records },
  )
}
const events = (page: Page) =>
  page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const found = await store.events((await store.activeProfile()).id)
    store.close()
    return found as { verb: string; object?: string; offered?: string[] }[]
  })

async function openStrips(page: Page) {
  await expect(page.locator('[data-scene=ready], [data-scene=flat]')).toBeVisible(ON_A_BUSY_MACHINE)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
}
async function coverTheWhole(page: Page) {
  await act(page, 'inspect:whole')
  await act(page, 'inspect:fourths')
  for (const id of ['fourths', 'fourths-2', 'fourths-3', 'fourths-4']) {
    await act(page, `pick-up:${id}`)
    await act(page, 'receive:whole')
  }
  await act(page, 'pick-up:fourths')
  await act(page, 'put-back:fourths')
  await act(page, 'pick-up:whole')
  await act(page, 'measure:fourths')
}

test('the course list is short, and sorts by grade, industry and interest', async ({ page }) => {
  await page.goto('/#course')
  await expect(heading(page)).toHaveText('Courses')
  // Every group is closed, so no course is on the page yet.
  await expect(page.locator('.browse-group').first()).toBeVisible()
  await expect(page.locator('.link-list a')).toHaveCount(0)

  await page.getByRole('radio', { name: '6-8' }).check()
  await expect(page.getByRole('status').filter({ hasText: 'for grades 6-8.' })).toBeVisible()
  await group(page, 'Math').locator('summary').click()
  await expect(group(page, 'Math').getByRole('link').first()).toContainText('Grades 6-8')

  await page.getByRole('radio', { name: 'Industry' }).check()
  await expect(page.getByRole('heading', { name: 'Build and power' })).toBeVisible()
  await expect(group(page, 'Construction and infrastructure')).toBeVisible()
  await page.getByRole('radio', { name: 'Interest' }).check()
  await group(page, 'Physics').locator('summary').press('Enter')
  const link = group(page, 'Physics').getByRole('link').first()
  const name = (await link.locator('b').textContent())!
  await link.click()
  await expect(heading(page)).toHaveText(name)

  // Going back finds the list as it was.
  await page.goBack()
  await expect(page.getByRole('radio', { name: 'Interest' })).toBeChecked()
  await expect(page.getByRole('radio', { name: '6-8' })).toBeChecked()
  await expect(group(page, 'Physics').getByRole('link').first()).toBeVisible()
})

test('the search finds courses, and says when there are none', async ({ page }) => {
  await page.goto('/#course')
  const box = page.getByLabel('Search courses')
  await box.fill('weld')
  await expect(page.getByRole('link', { name: /Weld a square frame/ })).toBeVisible()
  await box.fill('zzzz')
  await expect(page.getByText('Nothing found in all grades. Try another word.')).toBeVisible()
  await expect(box).toBeFocused()
  // What was typed is in no address.
  expect(new URL(page.url()).hash).toBe('#course')
  await box.fill('')
  await expect(page.locator('.browse-group').first()).toBeVisible()
})

test('a guest can open a lab from the Labs page, and comes back to it', async ({ page }) => {
  await page.goto('/#plan')
  await page.getByRole('link', { name: 'Labs', exact: true }).click()
  await expect(heading(page)).toHaveText('Labs')
  await expect(page.getByRole('link', { name: 'Set up' })).toBeVisible()
  await page.getByLabel('Search labs').fill('strips')
  await page.locator('.lab-card a').first().click()
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(heading(page)).toHaveText('Labs')
})

test('a learner starts at their grades, sees labs with reasons, and a pick counts as a choice', async ({
  page,
}) => {
  await withLearner(page, '6-8', 7)
  await page.goto(`${DEV_URL}/#labs`)
  await expect(page.getByRole('radio', { name: '6-8' })).toBeChecked()
  await expect(page.getByRole('heading', { name: 'Labs for you' })).toBeVisible()
  const suggested = page.locator('.screen > .lab-cards .lab-card')
  await expect(suggested).toHaveCount(3)
  for (const link of await suggested.all()) await expect(link).toContainText(/\d+ min.+\./)
  await suggested.first().getByRole('link').click()
  await expect(page.locator('.lab h2')).toBeVisible()
  await expect
    .poll(async () => (await events(page)).find(({ verb }) => verb === 'chose')?.offered?.length)
    .toBe(3)

  // Going back to the same lab is not a second choice. Another lab is.
  await page.goBack()
  await suggested.first().getByRole('link').click()
  await expect(page.locator('.lab h2')).toBeVisible()
  await page.goBack()
  await suggested.nth(1).getByRole('link').click()
  await expect.poll(async () => (await events(page)).filter(({ verb }) => verb === 'chose').length).toBe(2)
})

test('the youngest see a few labs first and find the rest', async ({ page }) => {
  await withLearner(page, 'k-2', 1)
  await page.goto(`${DEV_URL}/#labs`)
  await expect(page.locator('.main-nav').getByRole('link')).toHaveText(['Today', 'Labs', 'Try', 'Me'])
  await expect(page.locator('.screen > .lab-cards .lab-card')).toHaveCount(3)
  await expect(page.getByLabel('Search labs')).toBeHidden()
  await page.getByRole('button', { name: 'Show more' }).click()
  await expect(page.getByLabel('Search labs')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'K-2' })).toBeChecked()
})

test('a lab that went well leads on to other labs', async ({ page }) => {
  await withLearner(page, '3-5', 3)
  await page.goto(`${DEV_URL}/#course=sample-fractions&lab=fraction-strips&from=labs`)
  await openStrips(page)
  await coverTheWhole(page)
  await expect(title(page)).toHaveText('Lab done')
  await expect(page.getByRole('heading', { name: 'Labs to try next' })).toBeVisible()
  const next = page.locator('.lab-more').getByRole('link')
  await expect(next).toHaveCount(3)
  await expect(next.first()).toContainText(/This (goes further|uses the same skill)/)
  await expect(title(page)).toBeFocused()
  await page.getByRole('button', { name: 'Back to the labs' }).click()
  await expect(heading(page)).toHaveText('Labs')
  await labGroup(page, 'Math')
    .getByRole('button', { name: /^Show all/ })
    .click()
  const card = labGroup(page, 'Math').locator('.lab-card', { hasText: 'Build a whole from strips' })
  await expect(card).toContainText('Done')
})

test('a lab that did not go well gives a way back, which stays until the lab is passed', async ({
  page,
}) => {
  // One danger costs half of the safety score, and here nothing else counts.
  const hazard = {
    id: 'sharp-edge',
    name: 'Sharp edge',
    severity: 'danger',
    teaching: 'The edge of a strip can cut your skin.',
    rule: { type: 'forbid', action: 'pick-up', target: 'whole' },
  }
  const [look, build] = sample.stages
  const lab = {
    ...sample,
    hazards: [hazard],
    stages: [look, { ...build!, steps: build!.steps.slice(0, 1) }],
    rubric: { ...sample.rubric, weights: { accuracy: 0, order: 0, safety: 1, time: 0 } },
  }
  await page.route(/fraction-strips[^/]*\.json/, (route) => route.fulfill({ json: lab }))
  await withLearner(page, '3-5', 3)
  await page.goto(`${DEV_URL}/#course=sample-fractions&lab=fraction-strips&from=labs`)
  await openStrips(page)
  await act(page, 'pick-up:whole')
  await page.getByRole('button', { name: 'I understand' }).click()
  await act(page, 'inspect:whole')
  await act(page, 'inspect:fourths')
  for (const id of ['fourths', 'fourths-2', 'fourths-3', 'fourths-4']) {
    await act(page, `pick-up:${id}`)
    await act(page, 'receive:whole')
  }
  await expect(title(page)).toHaveText('Not there yet')
  await expect(page.getByRole('heading', { name: 'A way to get there' })).toBeVisible()
  const lesson = page.locator('.lab-more').getByRole('link', { name: /One part of a whole/ })
  await expect(lesson).toContainText('This lesson is about:')

  // The same way stands on the Labs page, and a lesson from it leads back there.
  await page.getByRole('button', { name: 'Back to the labs' }).click()
  await expect(page.getByRole('heading', { name: 'Your way to “Build a whole from strips”' })).toBeVisible()
  await page.getByRole('link', { name: /One part of a whole/ }).click()
  await expect(page.locator('.lesson')).toBeVisible()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(heading(page)).toHaveText('Labs')
  await expect(page.getByRole('link', { name: 'Try the lab again' })).toHaveAttribute(
    'href',
    '#course=sample-fractions&lab=fraction-strips&from=labs',
  )
})

test('once the steps are done, the Labs page says to try again', async ({ page }) => {
  await withLearner(page, '3-5', 3, {
    finished: {
      'sample-fractions.fraction-strips': Date.now() - 60_000,
      'sample-fractions.one-part': Date.now(),
      'fractions.what-a-fraction-is': Date.now(),
    },
  })
  await page.goto(`${DEV_URL}/#labs`)
  await expect(page.getByText(/^1 step done|^2 steps done/)).toBeVisible()
  await expect(page.getByRole('link', { name: /One part of a whole/ })).toHaveCount(0)
})

test('without fields and industries, the lists still work by subject', async ({ page }) => {
  await page.route('**/content/fields.json', (route) => route.fulfill({ status: 500 }))
  await page.goto('/#labs')
  await expect(labGroup(page, 'Math')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Industry' })).toHaveCount(0)
})

test('every lab has its picture and what it is about, and a group shows the rest when asked', async ({
  page,
}) => {
  await page.goto('/#labs')
  const math = labGroup(page, 'Math')
  const cards = math.locator('.lab-card')
  await expect(cards).toHaveCount(6)
  for (const card of await cards.all()) await expect(card.locator('p')).toHaveText(/\w+ \w+/)
  const picture = cards.first().locator('img')
  await picture.scrollIntoViewIfNeeded()
  await expect.poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(480)

  await math.getByRole('button', { name: /Show all \d+ labs in Math/ }).click()
  await expect(cards.first().getByRole('link')).toBeFocused()
  expect(await cards.count()).toBeGreaterThan(20)
  // It stays open when the learner comes back from a lab.
  await cards.nth(10).getByRole('link').click()
  await page.goBack()
  await expect.poll(() => cards.count()).toBeGreaterThan(20)
})

test('without the file about labs, the titles are still there', async ({ page }) => {
  await page.route('**/content/labs.json', (route) => route.fulfill({ status: 500 }))
  await page.goto('/#labs')
  await expect(page.locator('.lab-card a').first()).toBeVisible()
  await expect(page.locator('.lab-card img')).toHaveCount(0)
})

test('a search that finds many labs shows some, and the rest when asked', async ({ page }) => {
  await page.goto('/#labs')
  await page.getByLabel('Search labs').fill('a')
  const cards = page.locator('.lab-card')
  await expect(cards).toHaveCount(24)
  await page.getByRole('button', { name: /^Show all \d+ labs$/ }).click()
  await expect(cards.nth(24).getByRole('link')).toBeFocused()
  const all = await cards.count()
  await cards.nth(24).getByRole('link').click()
  await expect(page.locator('.lab h2')).toBeVisible()
  await page.goBack()
  await expect(cards).toHaveCount(all)
})
