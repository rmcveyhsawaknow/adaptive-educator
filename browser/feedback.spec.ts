import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { DEV_URL, expect, test } from './helpers'

const COURSE = '#course=sample-fractions'
const open = (page: Page) => page.getByRole('button', { name: 'Report a problem' }).click()
const form = (page: Page) => page.getByRole('link', { name: 'Open the form on GitHub' })
/** What the form would show in its place field. */
const place = async (page: Page) =>
  new URL((await form(page).getAttribute('href'))!).searchParams.get('location')

test('every screen can report a problem, with the place filled in', async ({ page }) => {
  for (const [hash, expected] of Object.entries({
    '#home': 'Page home',
    '#onboarding': 'Page onboarding',
    '#placement': 'Page placement',
    '#plan': 'Page plan',
    '#course': 'List of courses',
    '#strengths': 'Page strengths',
    '#pathway': 'Page pathway',
    '#settings': 'Page settings',
    [COURSE]: 'Course sample-fractions',
    [`${COURSE}&lesson=one-part`]: 'Course sample-fractions, lesson one-part, step hook',
    [`${COURSE}&lab=fraction-strips`]: 'Course sample-fractions, lab fraction-strips',
    '#nowhere': 'An address that leads nowhere',
  })) {
    await page.goto('about:blank')
    await page.goto(`${DEV_URL}/${hash}`)
    await expect(page.locator('.screen h1')).toBeAttached()
    await expect(page.locator('.screen h1')).not.toHaveText('Opening…')
    await open(page)
    expect(await place(page), hash).toBe(expected)
  }
})

test('a report from an assessment names the question on screen, and no answer', async ({ page }) => {
  await page.goto(`${DEV_URL}/${COURSE}&assessment=unit-check`)
  const start = page.getByRole('button', { name: 'Start' })
  await expect(start).toBeVisible()
  await open(page)
  const assessment = 'Course sample-fractions, assessment unit-check'
  expect(await place(page)).toBe(assessment)
  await page.getByRole('button', { name: 'Stay here' }).click()
  await start.click()
  await page.locator('input[value="b"]').check({ force: true })
  await open(page)
  const first = await place(page)
  expect(first).toMatch(new RegExp(`^${assessment}, question [\\w.-]+$`))
  await page.keyboard.press('Escape')
  await expect(page.locator('input[value="b"]')).toBeChecked()
  await page.getByRole('button', { name: 'Next' }).click()
  await open(page)
  expect(await place(page)).not.toBe(first)
})

test('the warning comes first, and the form opens beside the app', async ({ page, context }) => {
  // The guard in helpers.ts watches only the first page. Nothing may reach GitHub from a test.
  await context.route('https://github.com/**', (route) => route.fulfill({ body: 'form' }))
  await page.goto('/#settings')
  await page.getByRole('button', { name: 'Report a problem' }).focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Tell us what to fix' })
  await expect(page.getByRole('button', { name: 'Stay here' })).toBeFocused()
  await expect(dialog).toContainText('Anyone can read what you send.')
  await expect(dialog).toContainText('under 13, ask an adult')
  await expect(dialog).toContainText('Page settings')
  const { violations } = await new AxeBuilder({ page }).include('dialog').analyze()
  expect(violations).toEqual([])
  const popup = context.waitForEvent('page')
  await form(page).focus()
  await page.keyboard.press('Enter')
  const opened = await popup
  await opened.waitForURL(/^https:\/\/github\.com\/rmcveyhsawaknow\/adaptive-educator\/issues\/new\?/)
  expect(await opened.evaluate(() => [window.opener, document.referrer])).toEqual([null, ''])
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings')
})

test('the header fits a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto(`${DEV_URL}/${COURSE}&lesson=one-part`)
  await expect(page.getByRole('button', { name: 'Report a problem' })).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('link', { name: 'Settings' })).toBeInViewport({ ratio: 1 })
  await open(page)
  await expect(form(page)).toBeInViewport({ ratio: 1 })
})

test('the footer leads to the discussions, after a warning, and stays out of lessons', async ({ page }) => {
  const contribute = page.getByRole('button', { name: 'Contribute' })
  for (const hash of [
    '#home',
    '#plan',
    '#course',
    COURSE,
    '#strengths',
    '#pathway',
    '#standards',
    '#settings',
  ]) {
    await page.goto('about:blank')
    await page.goto(`${DEV_URL}/${hash}`)
    await expect(contribute, hash).toBeVisible()
  }
  await contribute.click()
  await expect(page.getByRole('button', { name: 'Stay here' })).toBeFocused()
  await expect(page.getByRole('dialog', { name: 'Help build this app' })).toContainText(
    'under 13, ask an adult',
  )
  await expect(page.getByRole('link', { name: 'Open the discussions on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/rmcveyhsawaknow/adaptive-educator/discussions',
  )
  const { violations } = await new AxeBuilder({ page }).include('dialog').analyze()
  expect(violations).toEqual([])
  for (const activity of ['lesson=one-part', 'lab=fraction-strips', 'assessment=unit-check']) {
    await page.goto('about:blank')
    await page.goto(`${DEV_URL}/${COURSE}&${activity}`)
    await expect(page.locator('.screen h1')).not.toHaveText(/^(Opening…)?$/)
    await expect(contribute, activity).toHaveCount(0)
  }
})
