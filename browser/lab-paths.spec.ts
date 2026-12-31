import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { handsOn, likesTools } from './fixtures/hands-on'
import { DEV_URL, disableWebGL, expect, ON_A_BUSY_MACHINE, test } from './helpers'

const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const open = (page: Page, hash: string) => page.goto(`${DEV_URL}/${hash}`)
const cards = (page: Page) => page.locator('.lab-cards > li')
const LIGHT = '#pathway=path.light-and-power'

interface Seed {
  ageBand?: string
  grade?: number
  known?: boolean
  /** Labs that were passed, as `course.lab`. */
  passed?: readonly string[]
}
async function seed(page: Page, { ageBand = '6-8', grade = 8, known = false, passed = [] }: Seed = {}) {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(
    async ({ ageBand, mastery, records, passed }) => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'star', ageBand })
      const time = Date.now() - 60_000
      await store.saveEngine(id, {
        mastery,
        records: { ...records, finished: Object.fromEntries(passed.map((key) => [key, time])) },
      })
      const events = passed.map((key) => {
        const [course, activity] = key.split('.')
        return { time, verb: 'completed', course, type: 'lab', activity, seconds: 600, score: 0.9 }
      })
      if (events.length) await store.addEvents(id, events)
      store.close()
    },
    {
      ageBand,
      passed,
      mastery: known ? handsOn : [],
      records: { start: { grade }, ...(known && { interests: likesTools }) },
    },
  )
}
const routes = (page: Page) =>
  page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const { routes } = await store.records((await store.activeProfile()).id)
    store.close()
    return Object.fromEntries(
      Object.entries((routes ?? {}) as Record<string, { answer: string }>).map(([id, { answer }]) => [
        id,
        answer,
      ]),
    )
  })
const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true })
}

test('the Path page starts with up to six lab paths, each with a lab for every route', async ({ page }) => {
  await disableWebGL(page)
  await seed(page)
  await open(page, '#pathway')
  await expect(page.getByRole('heading', { name: 'Lab paths' })).toBeVisible()
  const count = await cards(page).count()
  expect(count).toBeGreaterThan(2)
  expect(count).toBeLessThanOrEqual(6)
  await expect(cards(page).first()).toContainText('3 labs')
  await shot(page, 'paths')
  await cards(page).first().getByRole('link').click()
  await expect(cards(page)).toHaveCount(3)
  await expect(cards(page).locator('.tag')).toHaveText(['Trade', 'Technical', 'Study'])
  for (const card of await cards(page).all())
    await expect(card.getByRole('link', { name: /^Course: / })).toHaveAttribute('href', /^#course=/)
  // Nobody can know which kind they like before a lab.
  await expect(page.getByText('Do one of the labs first.')).toBeVisible()
  await shot(page, 'lab-path')

  // A lab leads back to its lab path.
  const last = cards(page).nth(2)
  const title = (await last.locator('.lab-words > b').textContent())!
  await last.getByRole('link', { name: title, exact: true }).click()
  await expect(page).toHaveURL(/&lab=.*&from=path\./)
  await expect(heading(page)).toHaveText(title, ON_A_BUSY_MACHINE)
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(cards(page)).toHaveCount(3)
})

test('an answer counts only after the learner has read what it means', async ({ page }) => {
  // A dialog that is still fading in has too little contrast.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await seed(page, { known: true, passed: ['electric-circuits.one-path-or-two'] })
  await open(page, LIGHT)
  await expect(page.getByText('1 of 3')).toBeVisible()
  const more = page.getByRole('button', { name: 'More like the technical lab' })
  const dialog = page.getByRole('dialog')
  await more.click()
  await expect(dialog.getByRole('heading', { name: 'More of the technical route?' })).toBeVisible()
  for (const part of ['Now', 'Your next 10 activities', 'Further on', 'What stays'])
    await expect(dialog.getByText(part, { exact: true })).toBeVisible()
  await expect(dialog.getByText(/^Technical work often starts with/)).toBeVisible()
  await expect(dialog.getByText(/^Your basics stay in your plan/)).toBeVisible()
  await shot(page, 'meaning')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await dialog.getByRole('button', { name: 'Not now' }).click()
  expect(await routes(page)).toEqual({})

  await more.click()
  await dialog.getByRole('button', { name: 'Yes, more of this' }).click()
  await expect(page.getByText('You want more of the technical route.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Where this can go: Energy' })).toBeVisible()
  expect(await routes(page)).toEqual({ 'light-and-power': 'technical' })
  await shot(page, 'answered')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  // It can be changed, which asks again, and taken back.
  await page.getByRole('button', { name: 'Change my answer' }).click()
  await page.getByRole('button', { name: 'All the same to me' }).click()
  await dialog.getByRole('button', { name: 'Yes, keep all three' }).click()
  await expect(page.getByText('You like all three kinds the same.')).toBeVisible()
  expect(await routes(page)).toEqual({ 'light-and-power': 'equal' })
  await page.getByRole('button', { name: 'Take my answer back' }).click()
  await expect(more).toBeVisible()
  expect(await routes(page)).toEqual({})
})

test('up to grade 5 there are labs and no question', async ({ page }) => {
  await seed(page, { ageBand: '3-5', grade: 5 })
  await open(page, '#pathway')
  await expect(page.getByRole('heading', { name: 'Lab paths' })).toBeVisible()
  await cards(page).first().getByRole('link').click()
  await expect(cards(page)).toHaveCount(3)
  await expect(page.getByText('Which kind do you want more of?')).toHaveCount(0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('without a learner the labs are open, and nothing is asked', async ({ page }) => {
  await open(page, '#pathway')
  await expect(page.getByRole('heading', { name: 'Lab paths' })).toBeVisible()
  await open(page, LIGHT)
  await expect(cards(page)).toHaveCount(3)
  await expect(page.getByRole('link', { name: 'Set up' })).toBeVisible()
  // Safety stands ahead of the lab that needs it.
  await expect(cards(page).first()).toContainText('Do this first.')
  await expect(cards(page).first().getByRole('link').first()).toHaveText('Walk the shop')
  await expect(page.getByRole('button', { name: /^More like/ })).toHaveCount(0)
  await open(page, '#pathway=path.nowhere')
  await expect(heading(page)).not.toHaveText('Opening…')
  await expect(cards(page)).toHaveCount(0)
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } })
  test('nothing is wider than the screen', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await seed(page, { known: true, passed: ['electric-circuits.one-path-or-two'] })
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    await open(page, '#pathway')
    await expect(cards(page).first()).toBeVisible()
    expect(await wide()).toBeLessThanOrEqual(0)
    await open(page, LIGHT)
    await expect(cards(page)).toHaveCount(3)
    await shot(page, 'phone-lab-path')
    expect(await wide()).toBeLessThanOrEqual(0)
    await page.getByRole('button', { name: 'More like the trade lab' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/phone-meaning.png` })
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
})
