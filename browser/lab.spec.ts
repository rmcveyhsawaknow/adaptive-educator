import type { Page } from '@playwright/test'
import sample from '../content/courses/sample-fractions/labs/fraction-strips.json' with { type: 'json' }
import { DEV_URL, disableWebGL, expect, test, ON_A_BUSY_MACHINE } from './helpers'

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
  await expect(page.locator('[data-scene=ready], [data-scene=flat]')).toBeVisible(ON_A_BUSY_MACHINE)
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
    .poll(async () => (await recorded(page)).map(({ verb }) => verb), ON_A_BUSY_MACHINE)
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

test('a lab counts when the tab is closed right after it, before the engine has loaded', async ({
  page,
  context,
}) => {
  await disableWebGL(page)
  await withLearner(page)
  // As on a slow connection.
  await page.route('**/src/app/engine.ts*', () => {})
  await start(page)
  await work(page)
  await expect(title(page)).toHaveText('Lab done')
  await page.close()

  const next = await context.newPage()
  await next.goto(`${DEV_URL}/#progress`)
  await expect
    .poll(async () => (await recorded(next)).map(({ verb }) => verb), ON_A_BUSY_MACHINE)
    .toEqual(['started', 'performed', 'performed', 'performed', 'performed', 'completed'])
  await next.close()
})

test('a lab works the same in flat view', async ({ page }) => {
  await disableWebGL(page)
  await start(page)
  await work(page)
  await expect(title(page)).toHaveText('Lab done')
})

for (const view of ['3D', 'flat'])
  test(`what was said about a wrong place goes away with the next move, in ${view} view`, async ({
    page,
  }) => {
    if (view === 'flat') await disableWebGL(page)
    const [animals, plants] = ['animals', 'plants'].map((id) => ({
      id,
      name: `Chart ${id}`,
      equipment: 'chart',
    }))
    const step = (target: string, to: string) => ({
      id: target,
      instruction: `Where does the ${target} go?`,
      action: 'place',
      target,
      to,
      check: { type: 'done' },
      feedback: 'Does it eat, or does it grow from the ground?',
    })
    const lab = {
      ...sample,
      hazards: [],
      materials: [
        animals,
        plants,
        { id: 'dog', name: 'Dog', equipment: 'card' },
        { id: 'oak', name: 'Oak', equipment: 'card' },
      ],
      stages: [
        {
          id: 'sort',
          title: 'Sort',
          ordered: false,
          steps: [step('dog', 'animals'), step('oak', 'plants')],
        },
      ],
    }
    await page.route(/fraction-strips[^/]*\.json/, (route) => route.fulfill({ json: lab }))
    await withLearner(page)
    await start(page)
    const said = page.locator('.lab').getByText('Does it eat')
    await act(page, 'pick-up:oak')
    await act(page, 'receive:animals')
    // Once to see and once to hear
    await expect(said).toHaveCount(2)
    await act(page, 'pick-up:oak')
    await expect(said).toHaveCount(0)
    await act(page, 'receive:plants')
    await expect(page.locator('.lab .note')).toHaveText('Done.')
    await expect(said).toHaveCount(0)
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
    .poll(async () => (await recorded(page)).map(({ verb, object }) => object ?? verb), ON_A_BUSY_MACHINE)
    .toEqual(['started', 'paper-cut', 'left'])
})

test('a lab says so when its room cannot be opened', async ({ page }) => {
  await page.route(/study-nook\.world/, (route) => route.abort())
  await page.goto(LAB)
  await expect(title(page)).toHaveText('The room did not open')
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
})

test('the step stands over the 3D view, and says what just happened', async ({ page }) => {
  await start(page)
  const words = page.locator('.scene-words')
  await expect(words).toContainText(/^Step 1 of \d+\. Look at the whole strip\./)
  await act(page, 'inspect:whole')
  await expect(words).toContainText(/^Step 2 of \d+\. Look at a one-fourth strip\./)
  // On a wide screen in the top left corner, clear of the buttons. On a phone below the picture.
  const [said, buttons, view] = await Promise.all(
    ['.scene-words', '.scene-buttons', '.scene-view'].map((one) => page.locator(one).boundingBox()),
  )
  if (view!.width >= 640) {
    expect(said!.x - view!.x).toBeLessThan(20)
    expect(said!.y - view!.y).toBeLessThan(20)
    expect(said!.x + said!.width).toBeLessThanOrEqual(buttons!.x)
  } else expect(said!.y).toBeGreaterThanOrEqual(view!.y + view!.height - 1)
  // The page has the same words, so they are not read twice.
  await expect(words).toHaveAttribute('aria-hidden', 'true')
  await page.getByRole('button', { name: 'Flat view' }).click()
  await expect(words).toBeHidden()
})

for (const view of ['3D', 'flat'])
  test(`the goal can be opened again during the steps with the keyboard, in ${view} view`, async ({
    page,
  }) => {
    if (view === 'flat') await disableWebGL(page)
    await page.route(/fraction-strips[^/]*\.json/, (route) =>
      route.fulfill({ json: { ...sample, goal: 'Sort the weights.\n\nTest 3 weighs **140 g**.' } }),
    )
    await start(page)
    const goal = page.locator('.lab').getByText('Test 3 weighs 140 g.')
    const opener = page.locator('.lab summary', { hasText: 'Your goal' })
    await expect(goal).toBeHidden()
    await opener.press('Enter')
    await expect(goal).toBeVisible()
    // Help that arrives leaves the learner where they are.
    await expect(opener).toBeFocused()
    await act(page, 'inspect:whole')
    await expect(title(page)).toHaveText('Look at a one-fourth strip.')
    await expect(goal).toBeVisible()
    await opener.press('Enter')
    await expect(goal).toBeHidden()
  })

test('the background can be hidden with the keyboard, and stays hidden', async ({ page }) => {
  await withLearner(page)
  await start(page)
  await page.getByRole('button', { name: 'Hide background' }).press('Enter')
  await expect(page.getByRole('button', { name: 'Show background' })).toBeFocused()
  await act(page, 'inspect:whole')
  await expect(title(page)).toHaveText('Look at a one-fourth strip.')
  // A busy machine takes a moment to store it.
  const saved = () =>
    page.evaluate(async () => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      const { background } = await store.preferences((await store.activeProfile()).id)
      store.close()
      return background as boolean
    })
  await expect.poll(saved, ON_A_BUSY_MACHINE).toBe(false)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Show background' })).toBeVisible(ON_A_BUSY_MACHINE)
  // There is no room behind the cards of the flat view.
  await page.getByRole('button', { name: 'Flat view' }).click()
  await expect(page.getByRole('button', { name: 'Show background' })).toBeHidden()
})
