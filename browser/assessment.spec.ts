import type { Page } from '@playwright/test'
import type { LearningEvent } from '../src/engine/events'
import { expect, openFixture, test } from './helpers'

const events = (page: Page) =>
  page.evaluate(() => (window as unknown as { events(): Promise<LearningEvent[]> }).events())

const heading = (page: Page) => page.getByRole('heading', { level: 2 })

test('an assessment can be done with the keyboard alone', async ({ page }) => {
  await openFixture(page, 'assessment.html')
  await expect(heading(page)).toHaveText('Equal parts check')
  const { keyboard } = page
  /** Presses Tab until the control is reached, as a keyboard user would. */
  const tabTo = async (role: 'button' | 'radio' | 'checkbox' | 'textbox', name?: string | RegExp) => {
    const target = page.getByRole(role, name === undefined ? {} : { name, exact: true })
    for (let i = 0; i < 40; i++) {
      if (await target.first().evaluate((element) => element === document.activeElement)) return
      await keyboard.press('Tab')
    }
    throw new Error(`Tab never reached ${role} ${name}`)
  }
  const next = async (name = 'Next') => {
    await tabTo('button', name)
    await keyboard.press('Enter')
  }
  await next('Start')

  await expect(heading(page)).toHaveText('Question 1 of 6')
  await expect(heading(page)).toBeFocused()
  // Arrow keys move inside the group of choices until the right one is picked.
  await keyboard.press('Tab')
  const right = page.locator('input[value="b"]')
  await keyboard.press('Space')
  for (let i = 0; i < 3 && !(await right.isChecked()); i++) await keyboard.press('ArrowDown')
  await expect(right).toBeChecked()
  await next()

  await tabTo('checkbox', 'A square cut into 4 equal triangles')
  await keyboard.press('Space')
  await tabTo('button', 'Hint')
  await keyboard.press('Enter')
  await expect(page.getByText('Fourths must all be the same size.')).toBeVisible()
  await next('Back')
  await expect(right).toBeChecked()
  await next()
  await tabTo('checkbox', 'A tray cut into 4 equal strips')
  await keyboard.press('Space')
  await next()

  await tabTo('textbox')
  await keyboard.type('one')
  await expect(page.getByText('Write a number')).toBeVisible()
  await keyboard.press('ControlOrMeta+A')
  await keyboard.type('1/3')
  await expect(page.getByText('Write a number')).toBeHidden()
  await next()

  // Sort by moving the smallest entry up to the top, then the next.
  const entries = page.locator('.item-order li')
  for (const [place, value] of ['\\frac{1}{8}', '\\frac{1}{4}'].entries()) {
    const entry = entries.filter({ has: page.locator('annotation', { hasText: value }) })
    const up = entry.getByRole('button', { name: 'Move up' })
    const index = () => entry.evaluate((element) => [...element.parentElement!.children].indexOf(element))
    await up.focus()
    while ((await index()) > place) {
      await keyboard.press('Enter')
      await expect(up).toBeFocused()
    }
  }
  await next()

  for (const [group, value] of [
    ['half', 0],
    ['third', 1],
    ['fourth', 2],
  ] as const) {
    const input = page.locator('.item-match fieldset').nth(value).locator(`input[value="${group}"]`)
    await input.focus()
    await keyboard.press('Space')
    await expect(input).toBeChecked()
  }
  await next()

  await tabTo('button', 'First part')
  await keyboard.press('Enter')
  await next('Finish')

  await expect(heading(page)).toHaveText('You can do this')
  await expect(page.getByText('5.8 of 6 points')).toBeVisible()
  await next('Look over my answers')
  await expect(page.locator('.assessment-verdict')).toHaveText(Array(6).fill('Right'))

  const recorded = await events(page)
  expect(recorded.map((event) => event.verb)).toEqual([
    'started',
    ...Array(6).fill('answered'),
    'completed',
  ])
  expect(recorded.slice(1, 7).map((event) => 'score' in event && event.score)).toEqual(Array(6).fill(1))
  expect(recorded[2]).toMatchObject({ object: 'fair-shares', hints: 1 })
})

test('an assessment can be done by touch, left and carried on', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 360, height: 640 } })
  const page = await context.newPage()
  await openFixture(page, 'assessment.html')
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap()
  await tap('Start')
  await page
    .locator('.item-option')
    .filter({ has: page.locator('input[value="a"]') })
    .tap()
  await tap('Next')
  await expect(heading(page)).toHaveText('Question 2 of 6')

  await page.reload()
  await expect(page.getByText('Your answers so far are saved.')).toBeVisible()
  await tap('Carry on at question 2')
  await tap('I have not learned this yet')
  await tap('Next')
  await tap('Next')
  await page.locator('.item-match .item-option').first().tap()
  // No sideways scrolling, and targets a finger can hit.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  for (const box of await page.locator('.assessment button, .item-option').all())
    expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(48)
  await tap('Next')
  await page.locator('.item-region').nth(1).tap()
  await tap('Finish')

  await expect(heading(page)).toHaveText('1 question is blank')
  await tap('Go to question 3')
  await page.getByRole('textbox').fill('1/3')
  for (const name of ['Next', 'Next', 'Next', 'Finish']) await tap(name)
  await expect(heading(page)).toHaveText('Not there yet')
  await tap('Look over my answers')
  const verdicts = page.locator('.assessment-verdict')
  await expect(verdicts).toHaveCount(6)
  await expect(verdicts.nth(0)).toHaveText('Not yet')
  await expect(verdicts.nth(1)).toHaveText('Not learned yet')
  await expect(verdicts.nth(2)).toHaveText('Right')
  await expect(page.getByText('There are 6 equal parts, and one of them is')).toBeVisible()
  const recorded = await events(page)
  expect(recorded.filter((event) => event.verb === 'started')).toHaveLength(1)
  expect(recorded.at(-1)).toMatchObject({ verb: 'completed' })
  await context.close()
})
