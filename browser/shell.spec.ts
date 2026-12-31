import type { Page } from '@playwright/test'
import { DEV_URL, disableWebGL, expect, test } from './helpers'

const heading = (page: Page) => page.getByRole('heading', { level: 1 })

/** Every address, with its heading. The course ones need the drafts that only the development server shows. */
const ADDRESSES = {
  '#home': 'Learn in a way that fits you',
  '#onboarding': 'What grade are you in?',
  '#placement': 'Find your start',
  '#plan': 'Today',
  '#course': 'Courses',
  '#labs': 'Labs',
  '#strengths': 'Strengths',
  '#pathway': 'Paths',
  '#settings': 'Settings',
}
const COURSE = '#course=sample-fractions'

/** Makes a learner the way setup will. */
async function addLearner(page: Page, nickname: string) {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(async (nickname) => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    await store.createProfile({ nickname, avatar: 'fox', ageBand: '3-5' })
    store.close()
  }, nickname)
}

for (const [hash, title] of Object.entries(ADDRESSES))
  test(`${hash} opens in the build from a pasted link, and loads 3D only if it shows it`, async ({
    page,
  }) => {
    const three: string[] = []
    page.on(
      'request',
      (request) => /\/(three|stage)-[^/]+\.js/.test(request.url()) && three.push(request.url()),
    )
    await page.goto(`/${hash}`)
    await expect(heading(page)).toHaveText(title)
    await page.waitForLoadState('networkidle')
    expect(three.length > 0).toBe(hash === '#home')
  })

test('course, lesson, lab and assessment open from a pasted link', async ({ page }) => {
  for (const [hash, title] of [
    [COURSE, 'Sample: naming parts of a whole'],
    [`${COURSE}&lesson=one-part`, 'One part of a whole'],
    [`${COURSE}&lab=fraction-strips`, 'Build a whole from strips'],
    [`${COURSE}&assessment=unit-check`, 'Equal parts check'],
  ]) {
    await page.goto('about:blank')
    await page.goto(`${DEV_URL}/${hash}`)
    await expect(heading(page), hash).toHaveText(title)
    await expect(page).toHaveTitle(`${title} · Adaptive Educator`)
  }
})

test('an address that leads nowhere says so and offers a way on', async ({ page }) => {
  for (const hash of ['#nowhere', '#course=gone', `${COURSE}&lesson=gone`]) {
    await page.goto('about:blank')
    await page.goto(`${DEV_URL}/${hash}`)
    await expect(heading(page), hash).toHaveText('There is nothing at this address')
  }
  await page.getByRole('link', { name: 'Go to the start' }).click()
  await expect(heading(page)).toHaveText(ADDRESSES['#home'])
})

test('the browser buttons and the tabs move between screens, and the focus follows', async ({ page }) => {
  await page.goto('/#plan')
  await page.getByRole('link', { name: 'Courses', exact: true }).click()
  await expect(heading(page)).toHaveText('Courses')
  await expect(heading(page)).toBeFocused()
  await expect(page.getByRole('link', { name: 'Courses', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await page.goBack()
  await expect(heading(page)).toHaveText('Today')
  await page.goForward()
  await expect(heading(page)).toHaveText('Courses')
})

test('a screen that cannot load keeps the app usable', async ({ page }) => {
  await page.goto(`${DEV_URL}/#plan`)
  await page.route('**/content/index.json', (route) => route.fulfill({ status: 500 }))
  await page.getByRole('link', { name: 'Courses', exact: true }).click()
  await expect(heading(page)).toHaveText('This page did not open')
  await page.unroute('**/content/index.json')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(heading(page)).toHaveText('Courses')
})

test('the app says when it is offline, and when it is back', async ({ page, context }) => {
  await page.goto('/#plan')
  await expect(heading(page)).toHaveText('Today')
  await context.setOffline(true)
  await expect(page.getByText('You are offline.')).toBeVisible()
  await context.setOffline(false)
  await expect(page.getByText('You are offline.')).toBeHidden()
})

test('the learner and the open question survive a reload', async ({ page }) => {
  await addLearner(page, 'Comet')
  await page.goto(`${DEV_URL}/${COURSE}&assessment=unit-check`)
  await page.getByRole('button', { name: 'Start' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  // As a learner would. Without this, the page can be gone before the click has saved anything.
  await expect(page.getByRole('heading', { name: 'Question 2 of 7' })).toBeVisible()
  // The question shows a moment before the place is saved, and a reload in between would drop it.
  const savedPlaces = () =>
    page.evaluate(async () => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      const [{ id }] = await store.listProfiles()
      const places = await store.bookmarks(id)
      store.close()
      return places.map(({ state }: { state: { position: number } }) => state.position)
    })
  await expect.poll(savedPlaces).toEqual([1])
  await page.reload()
  await page.getByRole('button', { name: 'Carry on at question 2' }).click()
  await expect(page.getByRole('heading', { name: 'Question 2 of 7' })).toBeFocused()
  await page.goto(`${DEV_URL}/#home`)
  await expect(page.getByRole('button', { name: 'Comet' })).toBeVisible()
})

test('settings apply at once and stay', async ({ page }) => {
  await addLearner(page, 'Comet')
  await page.goto(`${DEV_URL}/#settings`)
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-band', '3-5')
  await page.getByRole('group', { name: 'Colors' }).getByLabel('Dark').check({ force: true })
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('group', { name: 'Flat view' }).getByLabel('On').check({ force: true })
  await expect(page.getByText('Saved.')).toBeVisible()
  await page.reload()
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await page.goto(`${DEV_URL}/${COURSE}&lesson=one-part`)
  await expect(heading(page)).toHaveText('One part of a whole')
  await expect(page.locator('#stage')).toBeHidden()
})

test('a tab keeps its learner when another tab switches', async ({ page, context }) => {
  await addLearner(page, 'Luna')
  await addLearner(page, 'Comet')
  await page.goto(`${DEV_URL}/#settings`)
  await expect(page.getByText('For Comet.')).toBeVisible()
  const other = await context.newPage()
  await other.goto(`${DEV_URL}/#home`)
  await other.getByRole('button', { name: 'Luna' }).click()
  await expect(heading(other)).toHaveText('Today')
  await other.goto(`${DEV_URL}/#settings`)
  await expect(other.getByText('For Luna.')).toBeVisible()
  await page.getByRole('group', { name: 'Colors' }).getByLabel('Dark').check({ force: true })
  await expect(page.getByText('Saved.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('For Comet.')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await other.reload()
  await expect(other.getByText('For Luna.')).toBeVisible()
  await expect(other.locator('html')).not.toHaveAttribute('data-theme')
})

test('answers reach the engine', async ({ page }) => {
  await addLearner(page, 'Comet')
  await page.goto(`${DEV_URL}/${COURSE}&assessment=unit-check`)
  await page.getByRole('button', { name: 'Start' }).click()
  await page.locator('input[value="b"]').check({ force: true })
  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Finish' }).click()
  await page.getByRole('button', { name: 'Hand in anyway' }).click()
  await expect(page.getByRole('heading', { name: 'Not there yet' })).toBeVisible()
  const mastery = () =>
    page.evaluate(async () => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      const { id } = await store.activeProfile()
      const records = await store.mastery(id)
      store.close()
      return records.map(({ skill }: { skill: string }) => skill)
    })
  await expect.poll(mastery).toContain('math.fractions.unit-fractions')
})

test('the switch beside the scene changes to flat view and is remembered', async ({ page }) => {
  await addLearner(page, 'Comet')
  await page.goto(`${DEV_URL}/${COURSE}&lesson=one-part`)
  const layout = page.locator('.scene-layout')
  await expect(layout).toHaveAttribute('data-scene', 'ready')
  await page.getByRole('button', { name: 'Flat view' }).click()
  await expect(layout).toHaveAttribute('data-scene', 'flat')
  await expect(page.locator('.flat-view')).toBeVisible()
  await page.goto(`${DEV_URL}/#settings`)
  await expect(page.getByRole('group', { name: 'Flat view' }).getByLabel('On')).toBeChecked()
  await page.goto(`${DEV_URL}/${COURSE}&lesson=one-part`)
  await page.getByRole('button', { name: 'Show in 3D' }).click()
  await expect(layout).toHaveAttribute('data-scene', 'ready')
})

test('settings opened right after the switch already show the choice', async ({ page }) => {
  await addLearner(page, 'Comet')
  await page.goto(`${DEV_URL}/${COURSE}&lesson=one-part`)
  await expect(page.locator('.scene-layout')).toHaveAttribute('data-scene', 'ready')
  // Before the choice can be saved.
  await page.getByRole('button', { name: 'Flat view' }).evaluate((element: HTMLElement) => {
    element.click()
    location.hash = '#settings'
  })
  await expect(page.getByRole('group', { name: 'Flat view' }).getByLabel('On')).toBeChecked()
})

test('the room stays on screen while a slow page opens', async ({ page }) => {
  await page.goto(`${DEV_URL}/${COURSE}&lesson=one-part`)
  await expect(page.locator('.scene-layout')).toHaveAttribute('data-scene', 'ready')
  let answer = () => {}
  const held = new Promise<void>((resolve) => (answer = resolve))
  await page.route('**/labs/*.json', async (route) => {
    await held
    await route.continue()
  })
  await page.evaluate((hash) => {
    location.hash = hash
  }, `${COURSE}&lab=fraction-strips`)
  await expect(heading(page)).toHaveText('Opening…')
  await expect(page.locator('#stage')).toBeVisible()
  answer()
  await expect(heading(page)).toHaveText('Build a whole from strips')
})

test('text can be read on a short screen', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 })
  await page.goto(`${DEV_URL}/${COURSE}&assessment=unit-check`)
  await page.getByRole('button', { name: 'Start' }).click()
  const [text, scene] = await Promise.all(
    ['.screen', '.scene-box'].map((part) => page.locator(part).boundingBox()),
  )
  expect(text!.x).toBeGreaterThanOrEqual(scene!.x + scene!.width)
  expect(scene!.height).toBeLessThanOrEqual(360)
  await page.setViewportSize({ width: 320, height: 256 })
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('heading', { name: 'Question 2 of 7' })).toBeInViewport()
})

test('the app explains when saved progress cannot be opened', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new Error('broken')
    }
  })
  await page.goto('/#plan')
  await expect(heading(page)).toHaveText('This page did not open')
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
})

test('a hidden room is not drawn', async ({ page }) => {
  await page.addInitScript(() => {
    const draw = WebGL2RenderingContext.prototype.drawElements
    const counter = { draws: 0 }
    Object.assign(window, { counter })
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      counter.draws++
      return draw.apply(this, args)
    }
  })
  const draws = () =>
    page.evaluate(() => (window as unknown as { counter: { draws: number } }).counter.draws)
  await page.goto(`${DEV_URL}/${COURSE}&lab=fraction-strips`)
  await expect(page.locator('.scene-layout')).toHaveAttribute('data-scene', 'ready')
  expect(await draws()).toBeGreaterThan(0)
  await page.goto(`${DEV_URL}/#plan`)
  await expect(heading(page)).toHaveText('Today')
  // On a busy runner a last frame can still finish after the screen has changed. Then the drawing stops for good.
  let before = 0
  await expect
    .poll(async () => {
      before = await draws()
      await page.waitForTimeout(300)
      return (await draws()) - before
    })
    .toBe(0)
  await page.goBack()
  await expect.poll(draws).toBeGreaterThan(before)
})

test('what a learner changes in their room is there again next time', async ({ page }) => {
  await addLearner(page, 'Ana')
  await page.goto(`${DEV_URL}/${COURSE}&lab=fraction-strips`)
  // A lab starts at its work table.
  const toDesk = page.locator('.env-actions').getByRole('button', { name: 'Go to the desk' })
  await toDesk.click()
  const off = page.locator('.env-actions').getByRole('button', { name: 'Switch off the desk lamp' })
  await page.locator('.env-actions').getByRole('button', { name: 'Set the time of day to night' }).click()
  await off.click()
  const on = page.locator('.env-actions').getByRole('button', { name: 'Switch on the desk lamp' })
  await expect(on).toBeVisible()
  const saved = () =>
    page.evaluate(async () => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      const [{ id }] = await store.listProfiles()
      const { room } = await store.preferences(id)
      store.close()
      return room
    })
  await expect.poll(saved).toEqual({ time: 'night', lamp: false })
  await page.reload()
  await toDesk.click()
  await expect(on).toBeVisible()
})

test('the scene stays while the learner moves between two places that share a room', async ({ page }) => {
  await page.goto(`${DEV_URL}/${COURSE}&lesson=one-part`)
  const layout = page.locator('.scene-layout')
  await expect(layout).toHaveAttribute('data-scene', 'ready')
  await page.locator('#stage').evaluate((canvas) => (canvas.dataset.mark = 'same'))
  await page.goto(`${DEV_URL}/#plan`)
  await expect(page.locator('#stage')).toBeHidden()
  await page.goto(`${DEV_URL}/#home`)
  await expect(layout).toHaveAttribute('data-scene', 'ready')
  await expect(page.locator('#stage')).toHaveAttribute('data-mark', 'same')
})

test('every screen works without WebGL', async ({ page }) => {
  await disableWebGL(page)
  await page.goto(`${DEV_URL}/${COURSE}&assessment=unit-check`)
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByRole('heading', { name: 'Question 1 of 7' })).toBeVisible()
  await expect(page.locator('#stage')).toBeHidden()
})

test('no screen scrolls sideways', async ({ page }) => {
  for (const hash of [...Object.keys(ADDRESSES), COURSE, `${COURSE}&lesson=one-part`]) {
    await page.goto('about:blank')
    await page.goto(`${DEV_URL}/${hash}`)
    await expect(page.locator('.screen h1')).toHaveText(/^(?!Opening…).+/)
    const wide = await page.evaluate(() =>
      [document.documentElement, ...document.querySelectorAll('.scene-panel')].some(
        (box) => box.scrollWidth > box.clientWidth,
      ),
    )
    expect(wide, hash).toBe(false)
  }
})
