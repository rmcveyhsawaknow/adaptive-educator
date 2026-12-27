import type { Page } from '@playwright/test'
import { controlClock, countColors, disableWebGL, expect, keepFrames, openFixture, test } from './helpers'

const MIN_COLORS = 8

async function openPreview(page: Page) {
  await keepFrames(page)
  const pause = await controlClock(page)
  await page.goto('/')
  await expect(page.getByRole('status')).toContainText('Preview of the')
  await pause()
  return page.locator('#stage')
}

test('the app loads and draws the scene', async ({ page }) => {
  const canvas = await openPreview(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Adaptive Educator')
  await expect(canvas).toBeVisible()
  expect(await countColors(canvas)).toBeGreaterThanOrEqual(MIN_COLORS)
})

test('the page fits the screen without sideways scrolling', async ({ page }) => {
  for (const path of ['/', '/privacy.html']) {
    await page.goto(path)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, path).toBe(0)
  }
})

test('frames repeat exactly when the clock is stepped', async ({ browser }) => {
  // The clock is shared by every page of a context, so each run gets its own.
  // It is small because software WebGL draws every stepped frame.
  const run = async () => {
    const context = await browser.newContext({
      viewport: { width: 320, height: 240 },
      deviceScaleFactor: 1,
    })
    const page = await context.newPage()
    const canvas = await openPreview(page)
    const frame = () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL())
    const frames = [await frame()]
    await page.clock.runFor(1000)
    frames.push(await frame())
    await context.close()
    return frames
  }
  const [first, second] = [await run(), await run()]
  // Compared as booleans, because a failed comparison would print whole images.
  expect(first[0] === first[1], 'stepping the clock changes the frame').toBe(false)
  expect(first[0] === second[0], 'the first frames match').toBe(true)
  expect(first[1] === second[1], 'the later frames match').toBe(true)
})

test('the app shows its content when WebGL is not available', async ({ page }) => {
  await disableWebGL(page)
  await page.goto('/')
  await expect(page.getByRole('status')).toContainText('text only')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Privacy' })).toBeVisible()
  await expect(page.locator('#stage')).toBeHidden()
})

test('the scene check rejects a scene with nothing in it', async ({ page }) => {
  await keepFrames(page)
  await openFixture(page, 'empty-scene.html')
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true')
  expect(await countColors(page.locator('#stage'))).toBeLessThan(MIN_COLORS)
})

test('the browser blocks requests to other hosts', async ({ page }) => {
  await page.goto('/privacy.html')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your privacy')
  const blocked = await page.evaluate(async () => {
    const violation = new Promise<string>((resolve) =>
      document.addEventListener('securitypolicyviolation', (event) => resolve(event.effectiveDirective)),
    )
    await fetch('https://example.com/').catch(() => {})
    return violation
  })
  expect(blocked).toBe('connect-src')
})
