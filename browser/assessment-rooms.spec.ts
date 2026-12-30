import type { Page } from '@playwright/test'
import { DEV_URL, disableWebGL, expect, openFixture, test, ON_A_BUSY_MACHINE } from './helpers'

const heading = (page: Page) => page.getByRole('heading', { level: 2 })
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const act = (page: Page, id: string) => page.locator(`.env-actions [data-action="${id}"]`).press('Enter')

/** Opens the sample assessment and goes to its last question, which is a practical task. */
async function toTheTask(page: Page) {
  await page.goto(`${DEV_URL}/#course=sample-fractions&assessment=unit-check`)
  await expect(page.locator('[data-scene=ready], [data-scene=flat]')).toBeVisible(ON_A_BUSY_MACHINE)
  await press(page, 'Start')
  for (let i = 1; i < 7; i++) {
    await expect(heading(page)).toHaveText(`Question ${i} of 7`)
    await press(page, 'Next')
  }
  await expect(heading(page)).toHaveText('Question 7 of 7')
}

for (const flat of [false, true])
  test(`a practical task is done in the room and scored at the end, ${flat ? 'flat view' : '3D'}`, async ({
    page,
  }) => {
    if (flat) await disableWebGL(page)
    await toTheTask(page)
    const task = page.locator('.item-task')
    await expect(task).toContainText('You need: Whole strip, One-fourth strips (4).')
    await act(page, 'pick-up:fourths')
    await act(page, 'receive:whole')
    await act(page, 'pick-up:fourths-2')
    await act(page, 'receive:whole')
    await expect(task).not.toContainText(/right|not yet/i)

    // The work is kept when the learner looks at another question, and can be done again from the start.
    await page.locator('.assessment').getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page.locator('.env-actions [data-action="inspect:book"]')).toBeAttached()
    await press(page, 'Next')
    await expect(task).toContainText('Your work on this task is saved.')
    await press(page, 'Do the task again')
    await expect(page.locator('.item-goal')).toBeFocused()
    await act(page, 'pick-up:fourths')
    await act(page, 'receive:whole')

    await press(page, 'Finish')
    await press(page, 'Hand in anyway')
    await press(page, 'Look over my answers')
    await expect(page.locator('.assessment-review > li').last()).toContainText('Place one strip. Right')
  })

test('the result names a critical step that is missing', async ({ page }) => {
  await disableWebGL(page)
  await page.route('**/assessments/unit-check.json', async (route) => {
    const assessment = await (await route.fetch()).json()
    assessment.items.at(-1).stages[0].steps[0].critical = true
    await route.fulfill({ json: assessment })
  })
  await toTheTask(page)
  await press(page, 'Finish')
  await press(page, 'Hand in anyway')
  await expect(heading(page)).toHaveText('Not there yet')
  await expect(page.locator('.assessment .note')).toHaveText(
    'You need this step to pass. It was missing or not safe:Place one strip.',
  )
})

test('a critical danger is told at once, and named in the result', async ({ page }) => {
  await disableWebGL(page)
  await page.route('**/assessments/unit-check.json', async (route) => {
    const assessment = await (await route.fetch()).json()
    assessment.items.at(-1).hazards = [
      {
        id: 'bare',
        name: 'Working without gloves',
        severity: 'danger',
        teaching: 'Put on gloves first.',
        critical: true,
        rule: { type: 'forbid', action: 'pick-up', target: 'fourths' },
      },
    ]
    await route.fulfill({ json: assessment })
  })
  await toTheTask(page)
  await act(page, 'pick-up:fourths')
  await expect(page.locator('.item-task')).toContainText('nobody passes with this danger')
  await press(page, 'I understand')
  await press(page, 'Finish')
  await press(page, 'Hand in anyway')
  await expect(page.locator('.assessment .note')).toHaveText(
    'You did not pass because of this danger:Working without gloves',
  )
})

test('a learner can go on when the room of a task does not open', async ({ page }) => {
  await page.route(/study-nook\.world/, (route) => route.abort())
  await page.goto(`${DEV_URL}/#course=sample-fractions&assessment=unit-check`)
  await press(page, 'Start')
  for (let i = 1; i < 7; i++) {
    await expect(heading(page)).toHaveText(`Question ${i} of 7`)
    await press(page, 'Next')
  }
  await expect(page.locator('.item-task').getByRole('status')).toContainText('The room did not open.')
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
  await press(page, 'Finish')
  await expect(page.getByRole('button', { name: 'Hand in anyway' })).toBeVisible()
})

const ROOMS = {
  classroom: { kind: 'classroom' },
  workshop: { kind: 'trade', bay: 'welding-booth' },
}
for (const [name, environment] of Object.entries(ROOMS))
  test(`the question is on the board, and nothing moves by itself: ${name}`, async ({ page }) => {
    await openFixture(page, 'empty.html')
    const seen = await page.evaluate(async (environment) => {
      const load = (path: string) => import(/* @vite-ignore */ path)
      const [{ PlaceView }, { EnvironmentGuide }] = await Promise.all([
        load('/src/env/place-view.ts'),
        load('/src/env/registry.ts'),
      ])
      document.body.innerHTML =
        '<div style="position:relative;width:480px;height:270px"><canvas style="width:100%;height:100%"></canvas><div></div></div><div></div>'
      const [view, panel] = document.body.children
      const [canvas, overlay] = view.children
      const place = new PlaceView({ view, canvas, overlay, panel }, { quality: 'medium' })
      const guide = new EnvironmentGuide(place, () => ({ space: 'shared' }))
      const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))
      const picture = async () => {
        // Pixels can only be read in the frame that drew them.
        await new Promise(requestAnimationFrame)
        const copy = document.createElement('canvas')
        copy.width = 200
        copy.height = 112
        const context = copy.getContext('2d')!
        context.drawImage(canvas as HTMLCanvasElement, 0, 0, 200, 112)
        return context.getImageData(0, 0, 200, 112).data
      }
      const differs = (a: Uint8ClampedArray, b: Uint8ClampedArray) =>
        a.reduce((sum, value, i) => sum + (Math.abs(value - b[i]!) > 24 ? 1 : 0), 0)
      await guide.enter({ course: { environment }, calm: true })
      await wait(600)
      const before = await picture()
      await wait(900)
      const later = await picture()
      const step = {
        title: 'Read',
        text: 'Three eighths plus two eighths is five eighths.',
        boardOnly: true,
      }
      place.present(step)
      await wait(400)
      const opened = differs(later, await picture())
      place.present(null)
      place.present({ title: 'Question 1 of 2', text: 'A bar is split into 6 equal parts. '.repeat(3) })
      await wait(400)
      const asked = await picture()
      place.present(null)
      await wait(400)
      const cleared = differs(later, await picture())
      place.present(step)
      await wait(400)
      return {
        moved: differs(before, later),
        card: differs(later, asked),
        cleared,
        opened,
        lesson: differs(later, await picture()),
      }
    }, environment)
    expect(seen).toMatchObject({ moved: 0, cleared: 0 })
    expect(seen.card).toBeGreaterThan(100)
    // A lesson uses the board of a room, and no clipboard.
    expect(seen.opened).toBe(seen.lesson)
    if (name === 'classroom') expect(seen.lesson).toBeGreaterThan(100)
    else expect(seen.lesson).toBe(0)
  })

test('a task says which parts of a study model count as the answer', async ({ page }) => {
  await page.goto(`${DEV_URL}/#course=places-and-people&assessment=places-check`)
  await press(page, 'Start')
  const task = page.locator('.item-task')
  while (!(await task.isVisible())) {
    const before = await heading(page).textContent()
    await press(page, 'Next')
    await expect(heading(page)).not.toHaveText(before!)
  }
  const status = task.getByRole('status')
  await expect(status).toContainText('Work in the room.', { timeout: 15_000 })
  await act(page, 'inspect:test-ger-wall')
  await expect(status).toContainText('The last 2 parts you look at count as your answer. So far:')
  await act(page, 'inspect:test-ger-felt')
  await expect(status).toContainText('To change it, look at both again.')
})
