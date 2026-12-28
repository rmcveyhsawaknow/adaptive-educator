import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { serveFields } from './fixtures/fields'
import { addVoice, said } from './fixtures/voice'
import { DEV_URL, expect, test } from './helpers'

const people = [
  { industry: 'construction', who: 'A tile setter', does: 'Counts tiles in tens to fill a floor.' },
  { industry: 'energy', who: 'A line worker', does: 'Counts the poles along a road.' },
]
const cards = (page: Page) => page.locator('.people-list li')

/** Gives the people to a course of these grades. */
async function openCourse(page: Page, gradeBand: string) {
  await serveFields(page)
  await page.route('**/content/index.json', async (route) => {
    const index = await (await route.fetch()).json()
    const course = index.courses.find(({ id }: { id: string }) => id === 'sample-fractions')
    Object.assign(course, { people, gradeBand })
    await route.fulfill({ json: index })
  })
  await page.goto(`${DEV_URL}/#course=sample-fractions`)
  await expect(page.getByRole('heading', { name: 'Where people use this' })).toBeVisible()
}

test('a course for the youngest shows and reads who uses it, without a way out', async ({ page }) => {
  await addVoice(page)
  await openCourse(page, 'k-2')
  await expect(cards(page)).toHaveCount(2)
  await expect(cards(page).first()).toContainText('A tile setter')
  await expect(cards(page).first()).toContainText('Counts tiles in tens to fill a floor.')
  await expect(cards(page).getByRole('link')).toHaveCount(0)
  await page.getByRole('button', { name: 'Read aloud' }).click()
  await expect
    .poll(async () => (await said(page)).join(' '))
    .toContain('A tile setter. Counts tiles in tens to fill a floor.')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('from grade 3 the industry is a link', async ({ page }) => {
  await openCourse(page, '3-5')
  await expect(page.getByRole('button', { name: 'Read aloud' })).toHaveCount(0)
  await cards(page).getByRole('link', { name: 'Construction' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Construction')
})
