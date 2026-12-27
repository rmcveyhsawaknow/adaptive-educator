import type { Page } from '@playwright/test'
import { DEV_URL, expect, openFixture, test } from './helpers'

const LAB = `${DEV_URL}/#course=sample-fractions&lab=fraction-strips`
/** What each part of the page has asked the sound of the device for. */
const contexts = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { contexts: AudioContext[] }).contexts.map(({ state }) => state),
  )

test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    const contexts: AudioContext[] = []
    Object.assign(window, { contexts })
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        contexts.push(this)
      }
    }
  }),
)

test('rooms are silent until the learner turns sound on, and again after they turn it off', async ({
  page,
}) => {
  await page.goto(LAB)
  await expect(page.locator('[data-scene=ready]')).toBeVisible()
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  expect(await contexts(page)).toEqual([])
  await page.getByRole('button', { name: 'Turn sound on' }).press('Enter')
  await expect.poll(() => contexts(page)).toEqual(['running'])
  await page.getByRole('button', { name: 'Turn sound off' }).press('Enter')
  await expect.poll(() => contexts(page)).toEqual(['suspended'])
})

test('the choice is kept, and waits for a touch on the next visit', async ({ page }) => {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand: '3-5' })
    await store.setPreferences(id, { sound: 'normal' })
    store.close()
  })
  // The room behind the list of learners is only a picture, and has no switch.
  await page.goto(`${DEV_URL}/#home`)
  await expect(page.locator('[data-scene=ready]')).toBeVisible()
  await page.getByRole('heading', { level: 1 }).click()
  expect(await contexts(page)).toEqual([])
  await page.goto('about:blank')
  await page.goto(LAB)
  await expect(page.locator('[data-scene=ready]')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Turn sound off' })).toBeVisible()
  // Chromium counts a page as untouched until the first real press.
  if (!(await page.evaluate(() => navigator.userActivation.hasBeenActive)))
    expect(await contexts(page)).toEqual([])
  await page.keyboard.press('Shift')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect.poll(() => contexts(page)).toEqual(['running'])
  await page.goto(`${DEV_URL}/#settings`)
  await expect(page.getByRole('radio', { name: 'Normal' }).last()).toBeChecked()
})

test('sound starts with a later touch where a browser refuses it at first', async ({ page }) => {
  // Like Safari, which starts sound only while a touch is being handled.
  await page.addInitScript(() => {
    let isTouched = false
    for (const type of ['pointerup', 'keydown'])
      addEventListener(
        type,
        () => {
          isTouched = true
          setTimeout(() => (isTouched = false))
        },
        true,
      )
    const resume = AudioContext.prototype.resume
    AudioContext.prototype.resume = function () {
      return isTouched ? resume.call(this) : new Promise(() => {})
    }
    const Base = window.AudioContext
    window.AudioContext = class extends Base {
      constructor() {
        super()
        if (!isTouched) void this.suspend()
      }
    }
  })
  await page.goto(LAB)
  await expect(page.locator('[data-scene=ready]')).toBeVisible()
  await page.getByRole('button', { name: 'Turn sound on' }).click()
  await expect.poll(() => contexts(page)).toEqual(['suspended'])
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect.poll(() => contexts(page)).toEqual(['running'])
})

test('every sound can be heard and none is too loud', async ({ page }) => {
  await openFixture(page, 'empty.html')
  const levels = await page.evaluate(async () => {
    // Rooms are made of random noise. The same numbers every time keep one rare peak from failing the test.
    let seed = 1
    Math.random = () => (seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647
    const load = (path: string) => import(/* @vite-ignore */ path)
    const { openOutput, scheduleEffect, startAmbience } = await load('/src/env/sound/player.ts')
    const { EFFECTS, AMBIENCE } = await load('/src/env/sound/recipes.ts')
    const measure = async (play: (context: OfflineAudioContext, out: AudioNode) => void) => {
      const context = new OfflineAudioContext(1, 44_100 * 3, 44_100)
      play(context, openOutput(context))
      const samples = (await context.startRendering()).getChannelData(0)
      return Math.max(...Array.from({ length: 300 }, (_, i) => Math.abs(peak(samples, i))))
    }
    const peak = (samples: Float32Array, part: number) => {
      let most = 0
      for (let i = part * 441; i < (part + 1) * 441; i++) most = Math.max(most, Math.abs(samples[i]!))
      return most
    }
    const levels: Record<string, number> = {}
    for (const [id, effect] of Object.entries(EFFECTS))
      levels[id] = await measure((context, out) => scheduleEffect(context, out, effect))
    for (const [id, room] of Object.entries(AMBIENCE))
      levels[`room ${id}`] = await measure((context, out) => startAmbience(context, out, room))
    return levels
  })
  for (const [id, level] of Object.entries(levels)) {
    expect(level, id).toBeGreaterThan(0.005)
    expect(level, id).toBeLessThan(id.startsWith('room') ? 0.15 : 0.7)
  }
})

test('captions show what a voice says, over the room and on a page without one', async ({ page }) => {
  await page.goto(LAB)
  await expect(page.locator('[data-scene=ready]')).toBeVisible()
  const say = (text?: string) =>
    page.evaluate(async (text) => {
      const path = '/src/app/captions.ts'
      const { captions } = await import(/* @vite-ignore */ path)
      captions.say(text)
    }, text)
  const caption = page.locator('.scene-caption')
  await expect(caption).toBeHidden()
  await say('Look at the whole strip.')
  await expect(caption).toHaveText('Look at the whole strip.')
  await expect(caption).toBeInViewport({ ratio: 1 })
  await say()
  await expect(caption).toBeHidden()
  await page.goto(`${DEV_URL}/#settings`)
  await expect(page.locator('.without-scene')).toBeVisible()
  await say('This page has no room.')
  await expect(caption).toBeInViewport({ ratio: 1 })
})
