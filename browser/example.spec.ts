import type { Page } from '@playwright/test'
import { validateContent } from '../src/schema/validate'
import { EXAMPLE, serveExample } from './fixtures/example'
import { addVoice, said } from './fixtures/voice'
import { DEV_URL, expect, test } from './helpers'

const COURSE = `${DEV_URL}/#course=sample-fractions`
const ADDRESS = `${COURSE}&example=${EXAMPLE.id}`

/** Makes a learner, because without one nothing is recorded. */
async function createLearner(page: Page) {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    await store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand: '6-8' })
    store.close()
  })
}
const tried = (page: Page) =>
  page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const events = await store.events((await store.activeProfile()).id)
    store.close()
    return (events as { verb: string }[]).filter(({ verb }) => verb === 'tried')
  })

// The list of courses may still be on its way when a test ends that does not need it.
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }))

test('the sample follows the format', () => {
  const file = `courses/sample/examples/${EXAMPLE.id}.json`
  const { problems } = validateContent(new Map([[file, JSON.stringify(EXAMPLE)]]))
  expect(problems.filter((problem) => problem.file === file && problem.path)).toEqual([])
})

test('an amount below 0 has its sign, and its bar ends at the line for 0', async ({ page }) => {
  const [first, second, third] = EXAMPLE.input.options
  await createLearner(page)
  await serveExample(page, {
    ...EXAMPLE,
    outcome: { name: 'Boards to spare' },
    input: { ...EXAMPLE.input, options: [first!, { ...second!, result: -3, familiar: 6 }, third!] },
  })
  await page.goto(ADDRESS)
  await page.getByRole('radio', { name: '3 shelves' }).check()
  await expect(page.getByRole('status').filter({ hasText: 'Boards to spare' })).toContainText(
    'Fractions: −3',
  )
  const edges = (selector: string) =>
    page.locator(selector).evaluate((element) => {
      const { left, right } = element.getBoundingClientRect()
      return { left, right }
    })
  const zero = page.locator('.example-zero')
  await expect(zero).toHaveCount(2)
  const line = await zero.first().evaluate((element) => {
    const { left, right } = element.getBoundingClientRect()
    return (left + right) / 2
  })
  await expect.poll(async () => Math.abs((await edges('.taught')).right - line)).toBeLessThan(1)
  await expect.poll(async () => Math.abs((await edges('.known')).left - line)).toBeLessThan(1)
})

test('a learner plays an industry example from the course and back, with the keyboard', async ({
  page,
}) => {
  await createLearner(page)
  await serveExample(page)
  await page.goto(COURSE)
  await expect(page.getByRole('heading', { name: 'Where people use this' })).toBeVisible()
  await page.getByRole('link', { name: `${EXAMPLE.title} Construction` }).press('Enter')

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(EXAMPLE.title)
  await expect(page.getByText('Construction. An example that takes about a minute.')).toBeVisible()
  const result = page.getByRole('status').filter({ hasText: 'Wood wasted' })
  await expect(result).toContainText('both ways waste the same')
  await expect(result.getByText('Better here')).toHaveCount(2)
  await expect(result.getByText('Better here').filter({ visible: true })).toHaveCount(0)

  await page.getByRole('radio', { name: '2 shelves' }).press('ArrowRight')
  await expect(page.getByRole('radio', { name: '3 shelves' })).toBeChecked()
  await expect(result).toContainText('Fractions: 2 inches')
  await expect(result).toContainText('By eye: 12.5 inches')
  await expect(result).toContainText('Thirds are hard to guess by eye.')
  // Less waste is better, so the mark is with the shorter bar.
  await expect(result.getByText('Better here').filter({ visible: true })).toHaveCount(1)
  await expect(result.locator('.example-way').first().getByText('Better here')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(result).toContainText('a little wood into dust')

  await expect(page.getByRole('heading', { name: 'What this leaves out' })).toBeVisible()
  await expect(page.getByText('Boards have knots and cracks to cut around.')).toBeVisible()
  await expect(page.getByText('The numbers are made up to show the idea.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Read aloud' })).toHaveCount(0) // no voice on this device

  await page.getByRole('main').getByRole('link', { name: 'Sample: naming parts of a whole' }).click()
  await expect(page.getByRole('heading', { name: 'Where people use this' })).toBeVisible()
  // Once for the visit, however often the setting changes.
  await expect
    .poll(async () => await tried(page))
    .toMatchObject([
      { verb: 'tried', course: 'sample-fractions', example: EXAMPLE.id, industry: 'construction' },
    ])
})

test('reads the example aloud as it stands, with the voice of the device', async ({ page }) => {
  await addVoice(page)
  await serveExample(page)
  await page.goto(ADDRESS)
  await page.getByRole('radio', { name: '3 shelves' }).check()
  expect(await said(page)).toEqual([])
  await page.getByRole('button', { name: 'Read aloud' }).click()
  const [words] = await said(page)
  expect(words).toContain(EXAMPLE.title)
  expect(words).toContain('Wood that is left over is waste.')
  expect(words).toContain(
    'Fractions: 2 inches. By eye: 12.5 inches. Better here: Fractions. Thirds are hard to guess by eye.',
  )
  expect(words).toContain('Boards have knots')
  expect(words).not.toContain('*')
})

test('opens without the names of the industries, such as offline', async ({ page }) => {
  await serveExample(page)
  await page.route('**/content/fields.json', (route) => route.abort())
  await page.goto(ADDRESS)
  await expect(page.getByText('An example that takes about a minute.', { exact: true })).toBeVisible()
  await page.goto(`${COURSE}&example=gone`)
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(EXAMPLE.title)
})

test('a long list of examples goes by industry and is folded', async ({ page }) => {
  await createLearner(page)
  await page.goto(`${DEV_URL}/#course=three-industry-cases`)
  const more = page.getByText(/^\d+ more examples$/)
  await expect(more).toBeVisible()
  const names = page.locator('.link-list a[href*="example="] small')
  await expect(names.filter({ visible: true })).toHaveCount(6)
  const all = await names.allTextContents()
  expect(all).toEqual([...all].sort((a, b) => a.localeCompare(b, 'en')))
  await more.press('Enter')
  await expect(names.filter({ visible: true })).toHaveCount(all.length)
})
