import type { Page } from '@playwright/test'
import sample from '../content/courses/sample-fractions/labs/fraction-strips.json' with { type: 'json' }
import { addVoice, said } from './fixtures/voice'
import { DEV_URL, disableWebGL, expect, test } from './helpers'

const act = (page: Page, id: string) => page.locator(`.env-actions [data-action="${id}"]`).press('Enter')
const last = (page: Page) => expect.poll(async () => (await said(page)).at(-1))

/** A learner in kindergarten to grade 2, who may not read yet. */
async function open(page: Page, hash: string) {
  await addVoice(page)
  await disableWebGL(page)
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    await store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand: 'k-2' })
    store.close()
  })
  await page.goto(`${DEV_URL}/#course=sample-fractions&${hash}`)
}

test('a lab says its feedback and hints, and the button repeats them', async ({ page }) => {
  await open(page, 'lab=fraction-strips')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await last(page).toBe('Look at the whole strip.')

  // Too early.
  await act(page, 'pick-up:fourths')
  await act(page, 'receive:whole')
  const early = 'That comes later. First: Look at the whole strip.'
  await last(page).toBe(early)

  await page.locator('.lab').getByRole('button', { name: 'Stop reading' }).click()
  await page.locator('.lab').getByRole('button', { name: 'Read aloud' }).click()
  await last(page).toBe(`Look at the whole strip. ${early}`)

  await act(page, 'inspect:whole')
  await last(page).toBe('Done. Look at a one-fourth strip.')
  await act(page, 'inspect:fourths')
  const step = 'Place one-fourth strips along the whole strip until it is covered.'
  await last(page).toBe(`Done. ${step}`)

  // The feedback that is still there is not said again.
  await page.getByRole('button', { name: 'Hint' }).click()
  const hint = 'Here is a hint: Line the strips up end to end with no gaps.'
  await last(page).toBe(hint)
  const before = (await said(page)).length
  await page.getByRole('button', { name: 'Show me where' }).click()
  expect((await said(page)).length).toBe(before)
  await page.locator('.lab').getByRole('button', { name: 'Stop reading' }).click()
  await page.locator('.lab').getByRole('button', { name: 'Read aloud' }).click()
  await last(page).toBe(`${step} Done. ${hint}`)
})

test('the goal of a lab can be heard again during the steps', async ({ page }) => {
  await open(page, 'lab=fraction-strips')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await last(page).toBe('Look at the whole strip.')
  await page.locator('.lab').getByRole('button', { name: 'Stop reading' }).click()
  await page.locator('.lab summary', { hasText: 'Your goal' }).press('Enter')
  await page.getByRole('button', { name: 'Read the goal aloud' }).press('Enter')
  await last(page).toBe(sample.goal)
  // The next step is read, and not the rest of the goal.
  await act(page, 'inspect:whole')
  await last(page).toBe('Done. Look at a one-fourth strip.')
})

test('a lesson says a hint when it opens', async ({ page }) => {
  await open(page, 'lesson=one-part')
  const next = page.getByRole('button', { name: 'Next', exact: true })
  await next.waitFor()
  const hint = page.getByRole('button', { name: 'Hint' })
  while (!(await hint.isVisible())) await next.click()
  await hint.click()
  await last(page).toMatch(/^Here is a hint: How many equal/)
})

test('a check reads its questions by itself, but not the words that the child has to read', async ({
  page,
}) => {
  await open(page, 'assessment=unit-check')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect.poll(async () => (await said(page)).length).toBeGreaterThan(0)

  await page.goto(`${DEV_URL}/#course=read-short-words&assessment=short-words-check`)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await last(page).toBe('Read the words. Which one fits the picture?')
  await expect(page.getByText('Read this one by yourself.')).toBeVisible()
  await page.getByRole('button', { name: 'Hint' }).click()
  await last(page).toBe('Here is a hint: It starts with fr.')
})
