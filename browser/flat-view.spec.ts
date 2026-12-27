import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import type {} from './fixtures/flat'
import { disableWebGL, expect, openFixture, test } from './helpers'

async function open(page: Page, query = '') {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openFixture(page, `flat.html${query}`)
  await page.waitForFunction(() => window.flat)
}
const action = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const lists = (page: Page) => page.getByRole('region', { name: 'What you can do here' })
const canvas = (page: Page) => page.locator('#stage')
const state = (page: Page) => page.evaluate(() => window.flat.view.state)
const notice = (page: Page) => page.locator('.env-notice')

test('a task can be done from start to finish in flat view, without three.js', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await open(page, '?flat')
  await expect(canvas(page)).toBeHidden()
  await expect(page.locator('.env-description')).toHaveText(
    'You are at the workbench. Here: safety glasses, screwdriver, parts tray. You can go to the wall panel.',
  )
  await action(page, 'Put on the safety glasses').press('Enter')
  await action(page, 'Pick up the screwdriver').press('Enter')
  await action(page, 'Go to the wall panel').press('Enter')
  await action(page, 'Tighten the cover screw').press('Enter')
  await action(page, 'Switch on the power supply').press('Enter')
  await page.getByRole('slider', { name: 'Voltage' }).press('ArrowRight')
  await expect(page.locator('.env-description')).toHaveText(
    'You are at the wall panel. You are wearing the safety glasses. You are holding the screwdriver. ' +
      'Here: outlet, power supply (on, voltage 1 V). You can go to the workbench.',
  )
  await expect(page.locator('.flat-card[data-card="supply"]')).toContainText('voltage 1 V')
  const deeds = await page.evaluate(() => window.flat.outcomes.map(({ deed }) => deed.action))
  expect(deeds).toEqual(['wear', 'pick-up', 'travel', 'use', 'switch-on', 'set'])
  expect(requests.filter((url) => /three/.test(url))).toEqual([])
})

test('a device without WebGL gets flat view and is told why', async ({ page }) => {
  await disableWebGL(page)
  await open(page)
  await expect(notice(page)).toContainText('This device cannot show 3D')
  await expect(page.locator('.flat-view')).toBeVisible()
  expect(await state(page)).toEqual({ flat: 'unsupported', can3D: false })
})

test('switching views in the middle of a task keeps the work and the keyboard position', async ({
  page,
}) => {
  await open(page)
  await expect(canvas(page)).toBeVisible()
  await action(page, 'Pick up the screwdriver').press('Enter')
  await action(page, 'Go to the wall panel').focus()

  await page.evaluate(() => window.flat.view.setFlat(true))
  await expect(canvas(page)).toBeHidden()
  await expect(lists(page)).toHaveCount(1)
  await expect(page.locator('.flat-self')).toContainText('screwdriver')
  await expect(action(page, 'Go to the wall panel')).toBeFocused()
  await page.keyboard.press('Enter')

  await page.evaluate(() => window.flat.view.setFlat(false))
  await expect(canvas(page)).toBeVisible()
  await expect(lists(page)).toHaveCount(1)
  await expect(page.locator('.flat-view')).toHaveCount(0)
  await action(page, 'Tighten the cover screw').press('Enter')
  const deeds = await page.evaluate(() => window.flat.outcomes.map(({ deed }) => deed.action))
  expect(deeds).toEqual(['pick-up', 'travel', 'use'])
})

test('a scene that does not load leaves the learner in flat view, and the next place tries 3D', async ({
  page,
}) => {
  await open(page, '?broken')
  await expect(notice(page)).toContainText('did not load')
  await expect(action(page, 'Pick up the screwdriver')).toBeVisible()
  expect(await state(page)).toEqual({ flat: 'failed', can3D: true })
  await page.evaluate(() => window.flat.view.show(window.flat.place('workshop')))
  expect(await state(page)).toEqual({ flat: null, can3D: true })
  await expect(notice(page)).toBeEmpty()
})

test('losing the graphics context moves to flat view only when it does not come back', async ({ page }) => {
  await page.clock.install()
  await open(page)
  const lose = () =>
    page.evaluate(() => {
      const gl = window.flat.canvas.getContext('webgl2')!
      const extension = gl.getExtension('WEBGL_lose_context')!
      Object.assign(window, { restore: () => extension.restoreContext() })
      extension.loseContext()
    })
  const restore = () => page.evaluate(() => (window as unknown as { restore(): void }).restore())
  const can3D = (value: boolean) =>
    page.waitForFunction((expected) => window.flat.view.state.can3D === expected, value)

  await lose()
  await can3D(false)
  await page.clock.fastForward(1000)
  await restore()
  await can3D(true)
  await page.clock.fastForward(10_000)
  expect(await state(page)).toEqual({ flat: null, can3D: true })

  await action(page, 'Pick up the screwdriver').press('Enter')
  await lose()
  await can3D(false)
  await page.clock.fastForward(5000)
  await expect(notice(page)).toContainText('The 3D view stopped')
  await expect(action(page, 'Put the screwdriver back')).toBeFocused()

  await restore()
  await can3D(true)
  await expect(canvas(page)).toBeHidden() // going back is the learner's choice
  await page.evaluate(() => window.flat.view.setFlat(false))
  await expect(canvas(page)).toBeVisible()
  await expect(action(page, 'Put the screwdriver back')).toBeVisible()
})

test('going back to the place on screen gives up on the next one', async ({ page }) => {
  await open(page)
  const result = await page.evaluate(async () => {
    const { view, place, bench } = window.flat
    const away = view.show(place('museum'))
    const back = view.show(bench)
    return { entered: [await away, await back], stayed: view.shown === bench }
  })
  expect(result).toEqual({ entered: [false, true], stayed: true })
  await expect(lists(page)).toHaveCount(1)
})

/**
 * Waits for the still picture of a canvas that has just appeared. The stage draws it when the browser reports the
 * new size, also while paused. That comes after the callbacks of a frame, so only the second frame is past it.
 */
const settle = (page: Page) =>
  page.evaluate(async () => {
    for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame)
  })

test('a paused view draws nothing until it resumes, also after a switch', async ({ page }) => {
  await open(page)
  const count = () => page.evaluate(() => window.flat.frames.count)
  const drawsOn = async () => {
    const before = await count()
    await page.evaluate(async () => {
      for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame)
    })
    return (await count()) > before
  }
  const pause = () =>
    page.evaluate(async () => {
      window.flat.view.pause()
      await new Promise(requestAnimationFrame)
    })
  expect(await drawsOn()).toBe(true)
  await pause()
  expect(await drawsOn()).toBe(false)
  await page.evaluate(async () => {
    await window.flat.view.setFlat(true)
    await window.flat.view.setFlat(false)
  })
  await settle(page)
  expect(await drawsOn()).toBe(false)
  await page.evaluate(() => window.flat.view.resume())
  await expect.poll(drawsOn).toBe(true)
})

test('pausing before any scene has loaded holds for the first one', async ({ page }) => {
  await open(page, '?flat')
  await page.evaluate(async () => {
    window.flat.view.pause()
    await window.flat.view.setFlat(false)
  })
  await settle(page)
  await page.evaluate(async () => {
    window.flat.frames.count = 0
    for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame)
  })
  expect(await page.evaluate(() => window.flat.frames.count)).toBe(0)
})

test('a paused scene that loads before the next layout is drawn once', async ({ page }) => {
  await open(page) // the scene is downloaded, so it comes back at once
  const pictures = await page.evaluate(async () => {
    const { view, frames } = window.flat
    view.pause()
    await view.setFlat(true)
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    frames.count = 0
    await view.setFlat(false)
    for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame)
    return frames.count
  })
  expect(pictures).toBe(1)
})

test('pressing a card in the drawing goes to its actions', async ({ page }) => {
  await open(page, '?flat')
  await page.locator('.flat-card', { hasText: 'screwdriver' }).click()
  await expect(action(page, 'Pick up the screwdriver')).toBeFocused()
})

test('the 3D view has the same description for screen readers', async ({ page }) => {
  await open(page)
  await expect(canvas(page)).toHaveAccessibleDescription(/^You are at the workbench\. Here: safety glasses/)
  await action(page, 'Pick up the screwdriver').press('Enter')
  await expect(canvas(page)).toHaveAccessibleDescription(/You are holding the screwdriver\./)
})

test('flat view passes WCAG 2.2 AA checks and fits the screen in every theme', async ({ page }) => {
  await disableWebGL(page) // shows the notice too
  await open(page)
  for (const theme of ['light', 'dark'] as const) {
    for (const band of ['k-2', 'adult'] as const) {
      await page.evaluate((look) => window.flat.applyLook({ ...look, motion: 'less' }), { theme, band })
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      const found = violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => `${id}: ${target}`))
      expect(found, `${theme}, ${band}`).toEqual([])
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow, `${theme}, ${band}`).toBe(0)
    }
  }
})
