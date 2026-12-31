import type { Page } from '@playwright/test'
import type { LearningEvent } from '../src/engine/events'
import { DEV_URL, disableWebGL, expect, test } from './helpers'

// No published course shows a study model yet, so the sample lesson and lab get one for this test.
const change = (page: Page, path: string, edit: object) =>
  page.route(`**/content/courses/sample-fractions/${path}`, async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, json: { ...(await response.json()), ...edit } })
  })

const scene = (id: string, edit: object) => ({
  id,
  type: 'scene',
  cue: 'focus',
  target: 'petrol-engine',
  model: 'petrol-engine',
  body: id,
  ...edit,
})
const STEPS = [
  scene('whole', {}),
  scene('open', { view: 'cutaway', step: 'squeeze' }),
  scene('part', { target: 'piston' }),
  scene('gone', { cue: 'hide' }),
  { id: 'end', type: 'text', body: 'end' },
]

const openLesson = async (page: Page) => {
  await change(page, 'lessons/one-part.json', { steps: STEPS })
  await page.goto(`${DEV_URL}/#course=sample-fractions&lesson=one-part`)
}
const panelOf = (page: Page) => page.getByRole('region', { name: 'About the petrol engine' })

test('a step of a lesson shows the model in its view and step, and the panel has the words', async ({
  page,
}) => {
  await disableWebGL(page)
  await openLesson(page)
  const panel = panelOf(page)
  await expect(panel.getByRole('radio', { name: 'Complete' })).toBeChecked()
  await expect(panel.getByText('Go through it in 6 steps.')).toBeVisible()
  const next = page.locator('.lesson').getByRole('button', { name: 'Next', exact: true })
  await next.click()
  await expect(panel.getByRole('radio', { name: 'Cut open' })).toBeChecked()
  await expect(panel.getByRole('heading', { name: 'Step 2 of 6: Squeeze' })).toBeVisible()
  await expect(page.locator('.lesson h2')).toBeFocused()

  // The learner goes on alone.
  await panel.getByRole('button', { name: 'Next step' }).click()
  await expect(panel.getByRole('heading', { name: 'Step 3 of 6: Bang' })).toBeVisible()
  await expect(panel.getByText(/A spark sets fire/)).toBeVisible()
  await page.getByRole('button', { name: 'Look closely at the piston' }).click()
  await expect(panel.getByRole('heading', { name: 'You picked: Piston' })).toBeVisible()
  await panel.getByRole('button', { name: 'Show the whole again' }).click()
  await expect(panel.getByRole('heading', { name: 'You picked: Piston' })).toBeHidden()
  await expect(panel.getByRole('heading', { name: 'About the petrol engine' })).toBeFocused()
  await panel.getByRole('radio', { name: 'Transparent' }).check()
  await expect(page.getByText(/are clear like glass/)).toBeVisible()
  await panel.getByRole('button', { name: 'Show it in motion' }).click()
  await expect(panel.getByRole('button', { name: 'Stop the motion' })).toBeVisible()

  // Without the model there is nothing to press, and its words stay.
  await next.click()
  await next.click()
  await expect(panel.getByRole('button', { name: 'Next step' })).toBeHidden()
  await expect(panel.getByText('Sources', { exact: true })).toBeVisible()
})

test('what the learner looks at is recorded once, and what the lesson shows is not', async ({ page }) => {
  await disableWebGL(page)
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    await store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand: '6-8' })
    store.close()
  })
  await openLesson(page)
  const panel = panelOf(page)
  await page.locator('.lesson').getByRole('button', { name: 'Next', exact: true }).click()
  await panel.getByRole('button', { name: 'Next step' }).click()
  await panel.getByRole('button', { name: 'Step back' }).click()
  await panel.getByRole('button', { name: 'Next step' }).click()
  await panel.getByRole('radio', { name: 'Complete' }).check()
  const recorded = () =>
    page.evaluate(async () => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      const [{ id }] = await store.listProfiles()
      const events = (await store.events(id)) as LearningEvent[]
      store.close()
      return events.flatMap((event) =>
        event.verb === 'explored' ? [`${event.activity} ${event.model} ${event.what} ${event.object}`] : [],
      )
    })
  await expect
    .poll(recorded)
    .toEqual([
      'one-part petrol-engine step bang',
      'one-part petrol-engine step squeeze',
      'one-part petrol-engine view complete',
    ])
})

test('sources open with their quotes, and the panel fits a small phone', async ({ page }) => {
  await disableWebGL(page)
  await page.setViewportSize({ width: 360, height: 640 })
  await openLesson(page)
  const panel = panelOf(page)
  await panel.getByText('Sources', { exact: true }).click()
  await expect(panel.getByRole('link', { name: 'Engine mechanical operation' })).toBeVisible()
  await expect(panel.getByText(/The force on the piston is transmitted/)).toBeVisible()
  await panel.getByText('How it differs from the real thing').click()
  await panel.getByText('Good to know').click()
  await panel.getByText('What the parts do together').click()
  await expect(panel.getByText(/Inlet valve, Exhaust valve, Cams/)).toBeVisible()
  await expect(panel.getByText(/Only one stroke in four pushes/)).toBeVisible()
  const wide = await page.evaluate(() =>
    [...document.querySelectorAll('.scene-panel, .study-panel, .study-panel *')]
      .filter((element) => element.scrollWidth > element.clientWidth + 1 && element.clientWidth > 0)
      .map((element) => element.className || element.tagName),
  )
  expect(wide).toEqual([])
})

test('a lab opens at the stand of its model, and goes to the work table when it starts there', async ({
  page,
}) => {
  await disableWebGL(page)
  await page.route('**/content/courses/sample-fractions/labs/*.json', async (route) => {
    const response = await route.fetch()
    const lab = (await response.json()) as { materials: object[] }
    const engine = { id: 'engine', name: 'Petrol engine', equipment: 'study-model', model: 'petrol-engine' }
    await route.fulfill({ response, json: { ...lab, materials: [...lab.materials, engine] } })
  })
  await page.goto(`${DEV_URL}/#course=sample-fractions&lab=fraction-strips`)
  const panel = panelOf(page)
  const go = panel.getByRole('button', { name: 'Go to the stand with the petrol engine' })
  await panel.getByRole('button', { name: 'Next step' }).click()
  await expect(panel.getByRole('heading', { name: 'Step 1 of 6: Suck' })).toBeVisible()
  await expect(go).toBeHidden()
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(page.getByRole('button', { name: /^Pick up the/ }).first()).toBeVisible()
  await go.click()
  await expect(panel.getByRole('button', { name: 'Next step' })).toBeVisible()
})

test('a task of an assessment shows the model without the panel, which could give answers away', async ({
  page,
}) => {
  await disableWebGL(page)
  await page.route('**/content/courses/sample-fractions/assessments/*.json', async (route) => {
    const response = await route.fetch()
    const check = (await response.json()) as { items: { type: string; materials?: object[] }[] }
    const engine = { id: 'engine', name: 'Petrol engine', equipment: 'study-model', model: 'petrol-engine' }
    const items = check.items
      .filter(({ type }) => type === 'task')
      .map((task) => ({ ...task, materials: [...task.materials!, engine] }))
    await route.fulfill({ response, json: { ...check, items } })
  })
  await page.goto(`${DEV_URL}/#course=sample-fractions&assessment=unit-check`)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByRole('button', { name: 'Go to the stand with the petrol engine' }).click()
  await expect(page.getByRole('button', { name: 'Set the view to cut open' })).toBeVisible()
  await expect(panelOf(page)).toHaveCount(0)
})

for (const flat of [true, false])
  test(`a task never says the time of a clock that the learner has to read, ${flat ? '2D' : '3D'}`, async ({
    page,
  }) => {
    if (flat) await disableWebGL(page)
    await page.route('**/content/courses/how-long-what-time/assessments/time-*.json', async (route) => {
      const response = await route.fetch()
      const check = (await response.json()) as { items: { type: string; materials?: object[] }[] }
      const items = check.items
        .filter(({ type }) => type === 'task')
        .map((task) => ({
          ...task,
          goal: 'Stop the clock at the right time.',
          materials: task.materials!.map((material) => ({ ...material, stepNames: false })),
        }))
      await route.fulfill({ response, json: { ...check, items } })
    })
    await page.goto(`${DEV_URL}/#course=how-long-what-time&assessment=time-and-money-check`)
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    const step = page.getByRole('slider', { name: 'step' })
    await step.focus()
    for (let i = 0; i < 6; i++) await step.press('ArrowRight')
    await expect(page.getByText(/The long hand is half way around again/).first()).toBeVisible()
    if (!flat) await expect(page.locator('.study-steps span')).toHaveText('Step 6')
    await expect(page.locator('body')).not.toContainText(/half past|o'clock|4:30/i)
  })

test('the panel of a lab leaves out the names of the steps when the lab asks for that', async ({
  page,
}) => {
  await disableWebGL(page)
  await page.route('**/content/courses/how-long-what-time/labs/inside-the-clock.json', async (route) => {
    const response = await route.fetch()
    const lab = (await response.json()) as { materials: object[] }
    const materials = lab.materials.map((material) => ({ ...material, stepNames: false }))
    await route.fulfill({ response, json: { ...lab, materials } })
  })
  await page.goto(`${DEV_URL}/#course=how-long-what-time&lab=inside-the-clock`)
  const panel = page.getByRole('region', { name: 'About the wind-up clock' })
  for (let step = 1; step <= 4; step++) await panel.getByRole('button', { name: 'Next step' }).click()
  await expect(panel.getByRole('heading', { name: 'Step 4 of 7', exact: true })).toBeVisible()
  await expect(panel).not.toContainText('Half past three')
})
