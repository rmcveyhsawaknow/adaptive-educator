import type { Page } from '@playwright/test'
import sample from '../content/courses/sample-fractions/labs/fraction-strips.json' with { type: 'json' }
import { DEV_URL, disableWebGL, expect, test } from './helpers'

const LAB = `${DEV_URL}/#course=sample-fractions&lab=fraction-strips`
const title = (page: Page) => page.locator('.lab h2')
const act = (page: Page, id: string) => page.locator(`.env-actions [data-action="${id}"]`).press('Enter')

async function withLearner(page: Page) {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    await store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand: '3-5' })
    store.close()
  })
}
const recorded = (page: Page) =>
  page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const events = await store.events((await store.activeProfile()).id)
    store.close()
    return events as { verb: string; object?: string; score?: number }[]
  })

async function start(page: Page, level = 'With help') {
  await page.goto(LAB)
  await expect(page.locator('[data-scene=ready], [data-scene=flat]')).toBeVisible()
  await page.getByRole('radio', { name: new RegExp(level) }).check()
  await page.getByRole('button', { name: 'Start', exact: true }).click()
}

/** Everything from the first look to the last measurement. */
async function work(page: Page) {
  await act(page, 'inspect:whole')
  await expect(title(page)).toHaveText('Look at a one-fourth strip.')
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

test('a lab runs from its content file with the keyboard, and counts', async ({ page }) => {
  await withLearner(page)
  await start(page)
  await expect(title(page)).toBeFocused()
  await expect(title(page)).toHaveText('Look at the whole strip.')
  await work(page)
  await expect(title(page)).toHaveText('Lab done')
  await expect(title(page)).toBeFocused()
  await expect(page.getByRole('link', { name: /^Next: / })).toBeVisible()
  await expect
    .poll(async () => (await recorded(page)).map(({ verb }) => verb))
    .toEqual(['started', 'performed', 'performed', 'performed', 'performed', 'completed'])

  // Another time, the room is as it was at first, and the harder level is chosen.
  await page.getByRole('button', { name: 'Try it with less help' }).click()
  await expect(page.getByRole('radio', { name: /On my own/ })).toBeChecked()
  // In the room from before, the whole strip is still in the hand. Until the new one is there, a press is lost.
  await expect(page.locator('.env-actions [data-action="pick-up:whole"]')).toBeVisible()
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(title(page)).toHaveText('Your goal')
  await act(page, 'pick-up:fourths')
  await act(page, 'receive:whole')
  await expect(page.locator('.lab .note')).toHaveText('Something else has to be done before that.')
  await page.getByRole('button', { name: 'Show the steps' }).click()
  await expect(title(page)).toHaveText('Look at the whole strip.')
})

test('a lab works the same in flat view', async ({ page }) => {
  await disableWebGL(page)
  await start(page)
  await work(page)
  await expect(title(page)).toHaveText('Lab done')
})

test('a danger stops the work and teaches, and then the learner goes on', async ({ page }) => {
  const hazard = {
    id: 'paper-cut',
    name: 'Sharp edge',
    severity: 'danger',
    teaching: 'The edge of a **long** strip can cut your skin.',
    rule: { type: 'forbid', action: 'pick-up', target: 'whole' },
  }
  await page.route(/fraction-strips[^/]*\.json/, (route) =>
    route.fulfill({ json: { ...sample, hazards: [hazard] } }),
  )
  await withLearner(page)
  await start(page)
  await act(page, 'pick-up:whole')
  await expect(title(page)).toHaveText('Stop. Sharp edge')
  await expect(title(page)).toBeFocused()
  await expect(page.locator('.lab .note.stop')).toContainText('The edge of a long strip can cut your skin.')
  await page.getByRole('button', { name: 'I understand' }).press('Enter')
  await expect(title(page)).toHaveText('Look at the whole strip.')
  await expect(title(page)).toBeFocused()
  await expect(page.locator('.env-actions [data-action="pick-up:whole"]')).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).first().click()
  await expect
    .poll(async () => (await recorded(page)).map(({ verb, object }) => object ?? verb))
    .toEqual(['started', 'paper-cut', 'left'])
})

test('a lab says so when its room cannot be opened', async ({ page }) => {
  await page.route(/study-nook\.world/, (route) => route.abort())
  await page.goto(LAB)
  await expect(title(page)).toHaveText('The room did not open')
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
})
