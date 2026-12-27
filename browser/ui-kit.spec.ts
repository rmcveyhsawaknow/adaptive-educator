import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './helpers'

async function openKit(page: Page) {
  await page.goto('/#kit')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Component kit')
}
const pick = (page: Page, label: string) => page.getByLabel(label, { exact: true }).check({ force: true })

test('the kit passes WCAG 2.2 AA checks in every theme and at both ends of the age range', async ({
  page,
}) => {
  await openKit(page)
  const scan = async (name: string) => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    const found = violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => `${id}: ${target}`))
    expect(found, name).toEqual([])
  }
  // Colors fade between themes, so settle them before measuring contrast.
  await pick(page, 'Less motion')
  for (const theme of ['Light', 'Dark']) {
    await pick(page, theme)
    for (const band of ['K-2', 'Adult']) {
      await pick(page, band)
      await scan(`${theme}, ${band}`)
    }
    await page.getByLabel('High contrast').check({ force: true })
    await scan(`${theme}, high contrast`)
    await page.getByLabel('High contrast').uncheck({ force: true })
  }
})

test('nothing is cut off sideways in any age band', async ({ page }) => {
  await openKit(page)
  for (const band of ['K-2', '3-5', '6-8', '9-12', 'Adult']) {
    await pick(page, band)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, band).toBe(0)
  }
})

test('controls are at least as large as the age band asks for', async ({ page }) => {
  await openKit(page)
  for (const [band, size] of [
    ['K-2', 64],
    ['3-5', 56],
    ['6-8', 48],
  ] as const) {
    await pick(page, band)
    const small = await page.locator('button:visible, .tile, .field input, .main-nav a').evaluateAll(
      (elements, least) =>
        elements
          .filter((element) => {
            const { width, height } = element.getBoundingClientRect()
            return width < least || height < least
          })
          .map((element) => element.textContent),
      size,
    )
    expect(small, band).toEqual([])
  }
})

test('the controls over a scene stay inside it', async ({ page }) => {
  await openKit(page)
  for (const band of ['K-2', 'Adult']) {
    await pick(page, band)
    const outside = await page.locator('.scene-box').evaluate((box) => {
      const frame = box.getBoundingClientRect()
      return [...box.querySelectorAll('button, summary, p')]
        .filter((control) => control.checkVisibility())
        .filter((control) => {
          const { left, right, bottom } = control.getBoundingClientRect()
          return left < frame.left || right > frame.right || bottom > frame.bottom
        })
        .map((control) => control.textContent)
    })
    expect(outside, band).toEqual([])
  }
})

test('tabs work with the arrow keys', async ({ page }) => {
  await openKit(page)
  await page.getByRole('tab', { name: 'Lessons' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Lab' })).toBeFocused()
  await expect(page.getByRole('tabpanel')).toHaveText('Light two bulbs from one battery.')
  await page.keyboard.press('End')
  await expect(page.getByRole('tab', { name: 'Assessment' })).toHaveAttribute('aria-selected', 'true')
})

test('a dialog keeps the keyboard inside, closes with Escape and returns focus', async ({ page }) => {
  await openKit(page)
  const opener = page.getByRole('button', { name: 'Erase learner' })
  await opener.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Erase Comet?' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Save a progress file first' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(opener).toBeFocused()
})

test('a field explains its problem and ties the words to the input', async ({ page }) => {
  await openKit(page)
  const input = page.getByLabel('Nickname')
  await input.fill('')
  await page.getByRole('button', { name: 'Check' }).first().click()
  await expect(input).toBeFocused()
  await expect(input).toHaveAttribute('aria-invalid', 'true')
  await expect(input).toHaveAccessibleDescription(/Type a nickname/)
  await input.fill('Otter')
  await expect(input).not.toHaveAttribute('aria-invalid')
})

test('choices stop at the limit and can be changed', async ({ page }) => {
  await openKit(page)
  const shelf = page.getByLabel('Build a shelf')
  await shelf.check({ force: true })
  await expect(page.getByLabel('Fix an engine')).toBeDisabled()
  await shelf.uncheck({ force: true })
  await expect(page.getByLabel('Fix an engine')).toBeEnabled()
})

test('a scene can be worked from its action list by keyboard', async ({ page }) => {
  await openKit(page)
  await page.locator('.hud-actions > summary').focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Connect the wire' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('.hud-status').first()).toHaveText('Step 4 of 6')
  await page.getByRole('button', { name: 'Short the battery' }).press('Enter')
  await expect(page.getByRole('alert')).toHaveText('Stop. Wires get hot.')
  const bulb = page.getByRole('button', { name: 'Bulb' })
  await bulb.focus()
  await page.keyboard.press('Enter')
  await expect(bulb).toBeFocused()
  await expect(bulb).toHaveAttribute('aria-pressed', 'true')
})

test('a toast leaves by itself unless it offers an action', async ({ page }) => {
  await page.clock.install()
  await openKit(page)
  await page.getByRole('button', { name: 'Show a toast' }).click()
  await page.getByRole('button', { name: 'Toast with undo' }).click()
  await page.mouse.move(0, 0)
  await page.getByRole('heading', { level: 1 }).click()
  await page.clock.runFor(20_000)
  await expect(page.getByText('Saved to this device.')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(page.getByText('Put back.')).toBeVisible()
})

test('movement stops when the device or the learner asks for less', async ({ page }) => {
  const duration = () =>
    page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--slow').trim())
  await openKit(page)
  expect(await duration()).toBe('.24s')
  await pick(page, 'Less motion')
  expect(await duration()).toMatch(/^0m?s$/)
  await page.getByLabel('Less motion').uncheck({ force: true })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(duration).toMatch(/^0m?s$/)
})
