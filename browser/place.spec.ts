import type { Page } from '@playwright/test'
import { DEV_URL, disableWebGL, expect, test } from './helpers'

// No course is a history course yet, so the sample lesson is moved into a museum made for this test.
const exhibit = (id: string, name: string) => ({
  id,
  name,
  about: `${name} on a plinth.`,
  story: `The story of ${name}.`,
  form: 'jar',
  sources: ['handbook'],
})
const WING = {
  id: 'rivers',
  title: 'River cities',
  summary: 'Life beside a river.',
  sources: [
    {
      id: 'handbook',
      title: 'Handbook',
      publisher: 'Sample press',
      url: 'https://example.org/handbook',
      accessed: '2026-12-27',
      use: 'reference',
    },
  ],
  rooms: [
    {
      id: 'market',
      title: 'Market',
      exhibits: [exhibit('grain-jar', 'grain jar'), exhibit('oil-jar', 'oil jar')],
    },
  ],
}
const scene = (id: string, cue: string, target: string) => ({ id, type: 'scene', cue, target, body: id })
const STEPS = [
  { id: 'start', type: 'text', body: 'start' },
  scene('put-away', 'hide', 'oil-jar'),
  scene('look', 'focus', 'grain-jar'),
  scene('bring-back', 'show', 'oil-jar'),
]

async function openLesson(page: Page, { wing = true } = {}) {
  const change = (path: string, edit: object) =>
    page.route(`**/content/courses/sample-fractions/${path}`, async (route) => {
      const response = await route.fetch()
      await route.fulfill({ response, json: { ...(await response.json()), ...edit } })
    })
  await change('course.json', { environment: { kind: 'history', variant: 'rivers', bay: 'market' } })
  await change('lessons/one-part.json', { steps: STEPS })
  await page.route('**/content/wings/rivers.json', (route) =>
    wing ? route.fulfill({ json: WING }) : route.fulfill({ status: 500 }),
  )
  await page.goto(`${DEV_URL}/#course=sample-fractions&lesson=one-part`)
}
const thing = (page: Page, name: string) => page.getByRole('heading', { name, exact: true, level: 3 })

for (const flat of [false, true])
  test(`a history lesson leads through its wing of the museum${flat ? ' in flat view' : ''}`, async ({
    page,
  }) => {
    if (flat) await disableWebGL(page)
    await openLesson(page)
    await expect(thing(page, 'Grain jar')).toBeVisible()
    await expect(thing(page, 'Oil jar')).toBeVisible()
    // The tour of the museum has buttons with the same names.
    const next = page.locator('.lesson').getByRole('button', { name: 'Next', exact: true })
    await next.click()
    await expect(thing(page, 'Oil jar')).toBeHidden()
    await next.click()
    // The label of what the step points at opens, and the focus stays on the lesson.
    await expect(page.getByText('The story of grain jar.')).toBeVisible()
    await expect(page.locator('.lesson h2')).toBeFocused()
    await next.click()
    await expect(thing(page, 'Oil jar')).toBeVisible()
    await page.locator('.lesson').getByRole('button', { name: 'Back', exact: true }).click()
    await expect(thing(page, 'Oil jar')).toBeHidden()
    // The next activity in the same room finds everything in its place.
    await page.goto(`${DEV_URL}/#course=sample-fractions&assessment=unit-check`)
    await expect(thing(page, 'Oil jar')).toBeVisible()
  })

test('a lesson works without its wing', async ({ page }) => {
  await openLesson(page, { wing: false })
  await expect(page.getByText('start', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByText('put-away', { exact: true })).toBeVisible()
})
