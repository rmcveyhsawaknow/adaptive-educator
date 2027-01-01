import { DEV_URL, expect, test } from './helpers'

test('an educator opens the page from the footer, and it says what it is not', async ({ page }) => {
  await page.goto(`${DEV_URL}/#home`)
  await page.getByRole('link', { name: 'For educators' }).click()
  await expect(page.getByRole('heading', { name: 'Standards and alignment', level: 1 })).toBeVisible()
  expect(new URL(page.url()).hash).toBe('#standards')
  await expect(page.getByText('No state has approved or endorsed this app.')).toBeVisible()
  await page.getByRole('link', { name: 'Look up one state' }).click()
  await expect(page.getByRole('heading', { name: 'State standards', level: 1 })).toBeVisible()
  await page.getByRole('link', { name: 'Standards and alignment for all states' }).click()
  await expect(page.getByRole('heading', { name: 'Standards and alignment', level: 1 })).toBeVisible()
})

test('all states are listed with a link to their page of the report', async ({ page }) => {
  await page.goto(`${DEV_URL}/#standards`)
  const states = page.getByRole('region', {
    name: 'Standards covered by our courses, by state and subject',
  })
  await expect(states.getByRole('row')).toHaveCount(52)
  await expect(states.getByRole('link', { name: 'Texas' })).toHaveAttribute(
    'href',
    'https://github.com/rmcveyhsawaknow/adaptive-educator/blob/main/docs/quality/state-alignment/states/tx.md',
  )
  // The bar carries no words of its own, because the numbers stand below it.
  await expect(states.getByRole('row').nth(1).locator('.reach[aria-hidden=true]')).toHaveCount(4)
  // Only the table may scroll sideways, never the page.
  const wider = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(wider).toBe(0)
})

test('an offer to review warns first and leads to the contributor form', async ({ page }) => {
  await page.goto(`${DEV_URL}/#standards`)
  await page.getByRole('button', { name: 'Offer to review a course' }).click()
  await expect(page.getByRole('button', { name: 'Stay here' })).toBeFocused()
  const dialog = page.getByRole('dialog', { name: 'Offer to review a course' })
  await expect(dialog).toContainText('Anyone can read what you send.')
  await expect(dialog.getByRole('link', { name: 'Open the form on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/rmcveyhsawaknow/adaptive-educator/issues/new?template=contribute.yml',
  )
})
