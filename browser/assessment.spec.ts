import type { Page } from '@playwright/test'
import type { LearningEvent } from '../src/engine/events'
import { DEV_URL, disableWebGL, expect, openFixture, test } from './helpers'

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
  await expect(page.locator('.assessment-hints li')).toBeFocused()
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
    const up = entry.getByRole('button', { name: 'Up' })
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
    .locator('.tile')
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
  await page.locator('.item-match .tile').first().tap()
  // No sideways scrolling, and targets a finger can hit.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  for (const box of await page.locator('.assessment button:visible, .assessment .tile').all())
    expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(48)
  await tap('Next')
  await page.locator('.item-region').nth(1).tap()
  await tap('Finish')

  await expect(heading(page)).toHaveText('2 questions are blank')
  await tap('Go to question 3')
  await page.getByRole('textbox').fill('1/3')
  await tap('Next')
  // The order was only looked at, so it was no answer yet.
  await tap('This order is right')
  for (const name of ['Next', 'Next', 'Finish']) await tap(name)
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

test('arrow keys in a match keep the answers of the other rows', async ({ page }) => {
  await openFixture(page, 'assessment.html?only=match')
  await page.getByRole('button', { name: 'Start' }).click()
  const rows = page.locator('.item-match fieldset')
  await rows.nth(0).locator('input').first().focus()
  await page.keyboard.press('Space')
  const kept = await rows.nth(0).locator('input:checked').inputValue()
  // Going through every choice of the second row passes over the one picked in the first.
  await page.keyboard.press('Tab')
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown')
  await expect(rows.nth(1).locator('input:checked')).toHaveCount(1)
  await expect(rows.nth(0).locator('input:checked')).toHaveValue(kept)
})

test('the review names the mistake behind a typed answer', async ({ page }) => {
  await openFixture(page, 'assessment.html?only=numeric')
  await page.getByRole('button', { name: 'Start' }).click()
  await page.getByRole('textbox').fill('6/2')
  await page.getByRole('button', { name: 'Finish' }).click()
  await page.getByRole('button', { name: 'Look over my answers' }).click()
  await expect(page.getByText('That is how many parts there are.')).toBeVisible()
})

test('text that is not a number is kept, and named before handing in', async ({ page }) => {
  await openFixture(page, 'assessment.html?only=numeric')
  await page.getByRole('button', { name: 'Start' }).click()
  await page.getByRole('textbox').fill('a third')
  await page.getByRole('button', { name: 'Finish' }).click()
  await expect(page.getByText('The answer to question 1 is not a number we can read.')).toBeVisible()
  await page.getByRole('button', { name: 'Go to question 1' }).click()
  await expect(page.getByRole('textbox')).toHaveValue('a third')
  await expect(page.getByText('Write a number')).toBeVisible()
})

test('only the question is bold in a prompt that holds a text', async ({ page }) => {
  const open = async (prompt: string) => {
    await openFixture(page, `assessment.html?only=numeric&prompt=${encodeURIComponent(prompt)}`)
    await page.getByRole('button', { name: 'Start' }).click()
    return page.locator('.item-prompt > *').evaluateAll((blocks) =>
      blocks.map((block) => {
        const { fontWeight, marginTop } = getComputedStyle(block)
        return { bold: fontWeight === '700', space: parseFloat(marginTop) > 0 }
      }),
    )
  }
  const text = { bold: false, space: true }
  expect(await open('How many parts are there?')).toEqual([{ bold: true, space: false }])
  expect(await open('The fog came in.\n\nNobody saw the boat.\n\nHow many people looked?')).toEqual([
    { bold: false, space: false },
    text,
    { bold: true, space: true },
  ])
  // A line of worked steps is no question, so the first paragraph is the one.
  expect(await open('Which line does not follow?\n\nLine 1: $2x = 6$\n\nLine 2: $x = 4$')).toEqual([
    { bold: true, space: false },
    text,
    text,
  ])
})

test('a test across disciplines has a result for each', async ({ page }) => {
  await openFixture(page, 'assessment.html?parts')
  await page.getByRole('button', { name: 'Start' }).click()
  await page.locator('input[value="b"]').check()
  while (await page.getByRole('button', { name: 'Next' }).count())
    await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Finish' }).click()
  await page.getByRole('button', { name: 'Hand in anyway' }).click()
  await expect(heading(page)).toHaveText('Not there yet')
  await expect(page.getByText('You reached the goal in Civil. Strengthen Fluids')).toBeVisible()
  const rows = page.locator('.assessment-parts > li')
  await expect(rows.nth(0)).toContainText('To strengthen: 0%. The goal is 60%.')
  await expect(rows.nth(0)).toContainText('Size a pipe')
  await expect(rows.nth(1)).toContainText('Goal reached: 100%.')
})

test('a young learner hears which skill to practice, without percent', async ({ page }) => {
  await openFixture(page, 'assessment.html?parts&young')
  await page.getByRole('button', { name: 'Start' }).click()
  await page.locator('input[value="b"]').check()
  while (await page.getByRole('button', { name: 'Next' }).count())
    await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Finish' }).click()
  await page.getByRole('button', { name: 'Hand in anyway' }).click()
  await expect(heading(page)).toHaveText('Not there yet')
  await expect(page.getByText('Practice more: Fluids. Then try again.')).toBeVisible()
  const rows = page.locator('.assessment-parts > li')
  await expect(rows.nth(0)).toHaveText('CivilYou can do this.')
  await expect(rows.nth(1)).toHaveText('FluidsPractice this more.')
  await expect(page.locator('.assessment')).not.toContainText('%')
})

test('the review of a task says what had to be true first', async ({ page }) => {
  await disableWebGL(page)
  await page.goto(DEV_URL)
  const text = await page.evaluate(async () => {
    const path = '/src/app/assessment/item-view.ts'
    const { createItemView } = await import(/* @vite-ignore */ path)
    const step = (id: string) => ({
      id,
      instruction: `Do ${id}.`,
      action: 'inspect',
      target: 'torch',
      check: { type: 'done' },
      given: [{ target: 'torch', check: { type: 'done' }, feedback: 'The gas is closed already.' }],
      feedback: 'The cut is not clean.',
    })
    const item = { id: 't', type: 'task', prompt: 'P', goal: 'G', skills: [], materials: [], hazards: [] }
    const { element } = createItemView({
      item: { ...item, stages: [{ id: 's', title: 'S', ordered: true, steps: [step('a'), step('b')] }] },
      seed: 1,
      media: String,
      response: { type: 'task', passed: [], missing: { a: 0 } },
      review: true,
      onChange() {},
    })
    return [...element.querySelectorAll('li')].map((line: HTMLElement) => line.textContent)
  })
  expect(text[0]).toContain('The gas is closed already.')
  expect(text[0]).not.toContain('not clean')
  expect(text[1]).toContain('The cut is not clean.')
})
