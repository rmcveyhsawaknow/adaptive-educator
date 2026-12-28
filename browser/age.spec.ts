// docs/privacy.md, P13: the app never asks for a birth date, a birth year or an exact age.
import type { Page } from '@playwright/test'
import { DEV_URL, expect, test } from './helpers'

const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const next = (page: Page) => page.getByRole('button', { name: /^(Next|Go)$/ }).click()

/** Fields that ask for an age or a birthday, by their kind, their label or the browser's own filling-in. */
const ageFields = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLInputElement>('input, select, textarea')]
      .filter((field) => {
        const words = [
          ...[...(field.labels ?? [])].map(({ textContent }) => textContent),
          field.getAttribute('aria-label'),
          field.getAttribute('placeholder'),
          field.name,
        ].join(' ')
        return (
          ['date', 'month', 'datetime-local'].includes(field.type) ||
          field.autocomplete.startsWith('bday') ||
          /\bbirth|\bborn\b|how old|\b(your|exact) age\b/i.test(words)
        )
      })
      .map(({ outerHTML }) => outerHTML),
  )

async function expectNoAge(page: Page) {
  expect(await ageFields(page)).toEqual([])
  expect(page.url()).not.toMatch(/age=|age-group|birth|born|grade=/i)
}

for (const [learner, choice] of [
  ['a child', '2'],
  ['a teenager', '10'],
  ['an adult', 'I am an adult learner'],
] as const)
  test(`${learner} is never asked for a birthday or an exact age`, async ({ page }) => {
    await page.goto(`${DEV_URL}/#onboarding`)
    await page.getByLabel(choice, { exact: true }).check({ force: true })
    await expectNoAge(page)
    await next(page)
    await expect(page.getByText('Step 2 of')).toBeVisible()
    const nickname = page.getByLabel('Nickname')
    if (await nickname.count()) await nickname.fill('Comet')
    await page.getByLabel('Owl', { exact: true }).check({ force: true })
    // Every other question may be left open.
    const done = heading(page).filter({ hasText: 'Find your start' })
    for (let step = 3; step < 10; step += 1) {
      await expectNoAge(page)
      await next(page)
      await expect(done.or(page.getByText(`Step ${step} of`)).first()).toBeVisible()
      if (await done.isVisible()) break
    }
    await expect(done).toBeVisible()
    for (const screen of ['home', 'pathway', 'strengths', 'settings', 'settings=my-data']) {
      // A new load, so that the heading is not still the one of the screen before.
      await page.goto('about:blank')
      await page.goto(`${DEV_URL}/#${screen}`)
      await expect(heading(page)).toBeVisible()
      await expectNoAge(page)
    }
  })

test('the check finds fields that ask for an age', async ({ page }) => {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(() => {
    document.body.innerHTML = `
      <label>Year you were born <input type="number"></label>
      <label>When <input type="date"></label>
      <select aria-label="How old are you?"></select>
      <label>Page <input></label>
      <label>Average <input></label>`
  })
  expect(await ageFields(page)).toHaveLength(3)
})
