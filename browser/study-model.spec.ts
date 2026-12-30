import type { EnvironmentId } from '../src/engine/environment'
import type {} from './fixtures/study'
import { expect, openFixture, test } from './helpers'

// A build machine draws a detailed model without a graphics card, which takes most of the usual 30 seconds.
test.describe.configure({ timeout: 90_000 })
// For the same reason one picture can take more than a second, so a comparison waits for the picture it expects.
const pictures = expect.configure({ timeout: 20_000 })

/** A picture that is the same again a moment later. */
async function settled(picture: () => Promise<Buffer>): Promise<Buffer> {
  let last = await picture()
  await pictures
    .poll(
      async () => {
        const before = last
        last = await picture()
        return last.equals(before)
      },
      { intervals: [1000] },
    )
    .toBe(true)
  return last
}

const open = async (page: Parameters<typeof openFixture>[0], query: string) => {
  await openFixture(page, `study.html?${query}`)
  await page.waitForFunction(() => window.study)
}

for (const room of [
  'classroom',
  'study-nook',
  'workshop',
  'science-lab',
  'museum',
  'world-location',
  'field-station',
  'test-hall',
  'research-lab',
  'grid-control',
  'cleanroom',
  'clinic',
  'hydro-station',
] satisfies EnvironmentId[])
  test(`a study model opens in the ${room}`, async ({ page }) => {
    const warnings: string[] = []
    page.on('console', (message) => {
      if (message.text().includes('did not load')) warnings.push(message.text())
    })
    await open(page, `room=${room}`)
    expect(await page.evaluate(() => [window.study.room, window.study.view.state.flat])).toEqual([
      room,
      null,
    ])
    await page.getByRole('button', { name: 'Set the view to cut open' }).click()
    await expect(page.getByText(/Cut away: the front half of the cylinder/).first()).toBeVisible()
    expect(warnings).toEqual([])
  })

test('a click finds the part that can be seen, through what is cut away', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }) // the view changes at once
  await open(page, 'room=workshop')
  const { width, height } = (await page.locator('#stage').boundingBox())!
  const middle = { x: width / 2, y: height * 0.46 }
  await page.locator('#stage').click({ position: middle })
  expect(await page.evaluate(() => window.study.world.value('thing', 'part'))).toBe('barrel')
  await page.evaluate(() => window.study.world.perform('choose.view.cutaway:thing'))
  await page.evaluate(() => new Promise((done) => setTimeout(done, 300)))
  await page.locator('#stage').click({ position: middle })
  expect(await page.evaluate(() => window.study.world.value('thing', 'part'))).toMatch(/piston|mixture/)
})

test('another part can be clicked after the first, and a click beside the model brings all back', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'room=science-lab')
  const { width, height } = (await page.locator('#stage').boundingBox())!
  const part = () => page.evaluate(() => window.study.world.value('thing', 'part'))
  const click = async (x: number, y: number) => {
    await page.locator('#stage').click({ position: { x: width * x, y: height * y } })
    await page.evaluate(() => new Promise((done) => setTimeout(done, 100)))
  }
  await click(0.5, 0.46)
  expect(await part()).toBe('barrel')
  await click(0.5, 0.66)
  expect(await part()).toBe('crankcase')
  await click(0.03, 0.1)
  expect(await part()).toBe('none')
})

test('the light copy is replaced by the detailed one once the room is open', async ({ page }) => {
  const files: string[] = []
  page.on('request', (request) => {
    const file = /media\/petrol-engine\/(\w+)\.glbz/.exec(request.url())?.[1]
    if (file) files.push(file)
  })
  await open(page, 'room=study-nook&quality=medium')
  await expect.poll(() => files).toEqual(['low', 'medium'])
})

test('without the detailed copy the light one stays', async ({ page }) => {
  await page.route('**/medium.glbz', (route) => route.abort())
  const warning = page.waitForEvent('console', (message) => message.text().includes('The medium copy'))
  await open(page, 'room=study-nook&quality=medium')
  await warning
  expect(await page.evaluate(() => window.study.view.state.flat)).toBeNull()
})

test('the detailed copy stands in the same place when the light one is missing', async ({ page }) => {
  await page.route('**/low.glbz', (route) => route.abort())
  const files = page.waitForResponse('**/medium.glbz')
  await open(page, 'room=study-nook&quality=medium')
  await files
  const { width, height } = (await page.locator('#stage').boundingBox())!
  await expect(async () => {
    await page.locator('#stage').click({ position: { x: width / 2, y: height * 0.46 } })
    expect(await page.evaluate(() => window.study.world.value('thing', 'part'))).toBe('barrel')
  }).toPass()
})

test('the skin of a person can have another color, with the keyboard too', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'room=clinic&model=human-body')
  const button = page.getByRole('button', { name: /^Change the color of the skin/ })
  await expect(button).toHaveAccessibleName(/medium brown now$/)
  const picture = () => page.locator('#stage').screenshot()
  const before = await settled(picture)
  await button.focus()
  for (const name of ['brown', 'dark brown']) {
    await page.keyboard.press('Enter')
    await expect(button).toHaveAccessibleName(new RegExp(`is ${name} now$`))
    await expect(page.getByRole('status').filter({ hasText: `The skin is ${name} now.` })).toHaveCount(1)
  }
  await pictures.poll(async () => (await picture()).equals(before)).toBe(false)
})

test('a model that is no person has no button for the skin', async ({ page }) => {
  await open(page, 'room=workshop')
  await expect(page.getByRole('button', { name: 'Turn the model to the left' })).toBeVisible()
  await expect(page.getByRole('button', { name: /color of the skin/ })).toHaveCount(0)
})

test('the model turns and comes closer with buttons, keys, the wheel and a drag', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'room=workshop')
  const labels = page.locator('.study-labels button:not([hidden])')
  const stage = page.locator('#stage')
  // Something at the back is seen only after the model was turned round. On a phone only the part in question has a label.
  await page.evaluate(() => window.study.world.setFocus('thing-chain'))
  const chain = labels.filter({ hasText: 'Timing chain' })
  await expect(chain).toHaveCount(0)
  await page.getByRole('button', { name: 'Turn the model to the left' }).focus()
  for (let i = 0; i < 6; i++) await page.keyboard.press('Enter')
  await expect(chain).toBeVisible()
  await page.getByRole('button', { name: 'Turn the model back to the front' }).click()
  await expect(chain).toHaveCount(0)
  const { width, height } = (await stage.boundingBox())!
  await stage.focus()
  for (let i = 0; i < 26; i++) await page.keyboard.press('Shift+ArrowRight')
  await expect(chain).toBeVisible()
  await page.getByRole('button', { name: 'Turn the model back to the front' }).click()
  await expect(chain).toHaveCount(0)
  // Two long drags turn it so far that its back is in full view.
  for (let i = 0; i < 2; i++) {
    await page.mouse.move(width * 0.1, height / 2)
    await page.mouse.down()
    await page.mouse.move(width * 0.1 + 300, height / 2, { steps: 5 })
    await page.mouse.up()
  }
  await expect(chain).toBeVisible()
  await page.getByRole('button', { name: 'Turn the model back to the front' }).click()

  // Only from near by does the wheel move the learner back. From the first place it scrolls the page.
  const expectNear = (isNear: boolean) =>
    expect
      .poll(() =>
        stage.evaluate((element) => {
          const wheel = new WheelEvent('wheel', { deltaY: 0.01, bubbles: true, cancelable: true })
          return !element.dispatchEvent(wheel)
        }),
      )
      .toBe(isNear)
  await expectNear(false)
  await page.getByRole('button', { name: 'Come closer to the model' }).click()
  await expectNear(true)
  await page.getByRole('button', { name: 'Go back from the model' }).click()
  await expectNear(false)
  await stage.focus()
  await page.keyboard.press('+')
  await expectNear(true)
  await page.keyboard.press('-')
  await expectNear(false)
  await page.mouse.move(width / 2, height / 2)
  await page.mouse.wheel(0, -500)
  await expectNear(true)
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('the labels are there when a view has opened slowly and nothing moves any more', async ({ page }) => {
  await open(page, 'room=workshop')
  await page.evaluate(() => {
    window.study.world.setFocus('thing-piston')
    window.study.world.perform('choose.view.cutaway:thing')
  })
  await expect(
    page.locator('.study-labels button:not([hidden])').filter({ hasText: 'Piston' }).first(),
  ).toBeVisible()
})

test('a label picks its part, and a step has a close-up', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'room=workshop')
  const { width } = page.viewportSize()!
  await page.locator('.study-views').getByText('Cut open').click()
  if (width > 700) {
    await page.locator('.study-labels').getByText('Piston', { exact: true }).click()
    expect(await page.evaluate(() => window.study.world.value('thing', 'part'))).toBe('piston')
  }
  await page.locator('.study-steps').getByText('›').click()
  await expect(page.locator('.study-steps')).toContainText('1. Suck')
  await expect(page.locator('.study-close-up')).toContainText('Inlet valve')
  if (width > 700) await expect(page.locator('.study-labels button:not([hidden])')).toHaveCount(4)
  // While nothing changes, a copy stands in for the close-up. It has more than one color, so it is no empty square.
  const copy = page.locator('.study-close-up canvas:not([hidden])')
  await expect(copy).toBeVisible()
  const colors = await copy.evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
    return new Set(new Uint32Array(data.buffer)).size
  })
  expect(colors).toBeGreaterThan(50)
  await page.locator('.study-steps').getByText('Run').click()
  await expect(page.locator('.study-steps')).toContainText('Moving')
  await expect(page.locator('.study-close-up')).toBeHidden()
})

test('the close-up goes away with the model, and comes back with it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'room=workshop')
  const stage = page.locator('#stage')
  const go = (to: string) => page.evaluate((to) => window.study.world.perform(`travel:${to}`), to)
  const [stand, other] = await page.evaluate(() => {
    const { station, stations } = window.study.world
    return [station, stations.find(({ id }) => id !== station)!.id]
  })
  await go(other)
  await expect(page.locator('.study-cover')).toBeHidden()
  const before = await settled(() => stage.screenshot())
  await go(stand)
  await page.evaluate(() => {
    window.study.world.perform('choose.view.cutaway:thing')
    window.study.world.set('thing', 'step', 1)
  })
  const copy = page.locator('.study-close-up canvas:not([hidden])')
  await expect(copy).toBeVisible()
  // The learner leaves right after a change, while the close-up is still drawn in each frame.
  await page.evaluate(async (to) => {
    const frame = () => new Promise(requestAnimationFrame)
    window.study.world.set('thing', 'step', 0)
    await frame()
    await frame()
    window.study.world.set('thing', 'step', 1)
    await frame()
    await frame()
    window.study.world.perform(`travel:${to}`)
  }, other)
  await expect(page.locator('.study-close-up')).toBeHidden()
  // The square was in the picture of the room itself, not in the page over it.
  await pictures.poll(async () => (await stage.screenshot()).equals(before)).toBe(true)
  await go(stand)
  await expect(copy).toBeVisible()
})

test('the buttons look at the model from higher up and lower down', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'room=workshop')
  // A label may stay on the side where it was.
  await page.addStyleTag({ content: '.study-labels { visibility: hidden }' })
  const picture = () => page.locator('#stage').screenshot()
  const press = async (name: string) => {
    await page.getByRole('button', { name }).click()
    // Without the outline of the button, which the picture would show.
    await page.evaluate(() => (document.activeElement as HTMLElement).blur())
    await page.mouse.move(5, 5)
  }
  await press('Turn the model back to the front')
  const first = await settled(picture)
  await press('Look at the model from higher up')
  await pictures.poll(async () => (await picture()).equals(first)).toBe(false)
  await press('Look at the model from lower down')
  await pictures.poll(async () => (await picture()).equals(first)).toBe(true)
})

test('a model can be seen from higher up at first', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  let first: Buffer | undefined
  for (const tilt of [0.2, 0.2 + Math.PI / 12]) {
    await open(page, `room=workshop&tilt=${tilt}`)
    await page.addStyleTag({ content: '.study-labels { visibility: hidden }' })
    // One press down from the second place is the first.
    if (first) {
      await page.getByRole('button', { name: 'Look at the model from lower down' }).click()
      await page.evaluate(() => (document.activeElement as HTMLElement).blur())
    }
    await page.mouse.move(5, 5)
    const picture = () => page.locator('#stage').screenshot()
    if (first) await pictures.poll(async () => (await picture()).equals(first!)).toBe(true)
    else first = await settled(picture)
  }
})

test('the lamp in front of a model goes back to its room, and new lamps are taken too', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'room=study-nook')
  const stage = page.locator('#stage')
  const go = (to: string) => page.evaluate((to) => window.study.world.perform(`travel:${to}`), to)
  const picture = () => stage.screenshot()
  await page.addStyleTag({ content: '.study-labels { visibility: hidden }' })
  const stand = await page.evaluate(() => window.study.world.station)
  const opening = await settled(picture)
  let last = opening
  const seen: Buffer[] = []
  for (const place of ['chair', stand]) {
    await go(place)
    // A slow machine still shows the place before for a while, and that picture is still, too.
    await pictures.poll(async () => (await picture()).equals(last)).toBe(false)
    last = await settled(picture)
    seen.push(last)
  }
  expect(last.equals(opening)).toBe(true)
  for (const [i, place] of ['chair', stand].entries()) {
    await go(place)
    await pictures.poll(async () => (await picture()).equals(seen[i]!)).toBe(true)
  }
})

test('the 2D mode has a picture for the view and the step', async ({ page }) => {
  await open(page, 'room=museum&flat')
  const picture = page.locator('.flat-study img')
  await expect(picture).toHaveAttribute('src', /complete-0\.webp$/)
  await page.getByRole('button', { name: 'Set the view to cut open' }).click()
  await page.evaluate(() => window.study.world.set('thing', 'step', 1))
  await expect(picture).toHaveAttribute('src', /cutaway-1\.webp$/)
  await expect(picture).toBeVisible()
  await page
    .getByRole('button', { name: /^Go to the/ })
    .first()
    .click()
  await expect(picture).toBeHidden()
})

test('the views and steps work in the 2D mode', async ({ page }) => {
  await open(page, 'room=museum&flat')
  await page.getByRole('button', { name: 'Set the view to transparent' }).click()
  await expect(page.getByText(/are clear like glass/).first()).toBeVisible()
  expect(await page.evaluate(() => window.study.world.value('thing', 'view'))).toBe('transparent')
})

test('the model is there again after the graphics card was lost', async ({ page }) => {
  await open(page, 'room=workshop&quality=medium')
  const errors: string[] = []
  page.on('pageerror', ({ message }) => errors.push(message))
  await page.evaluate(async () => {
    const gl = document.querySelector<HTMLCanvasElement>('#stage')!.getContext('webgl2')!
    const extension = gl.getExtension('WEBGL_lose_context')!
    extension.loseContext()
    await new Promise((done) => setTimeout(done, 300))
    extension.restoreContext()
  })
  await page.evaluate(() => window.study.world.setFocus('thing-barrel'))
  await expect(
    page.locator('.study-labels button:not([hidden])', { hasText: 'Cylinder' }).first(),
  ).toBeVisible()
  expect(errors).toEqual([])
})

test('the keyboard shows what it will do with the model, and a click on a label leaves it the picture', async ({
  page,
}) => {
  await open(page, 'room=workshop')
  const stage = page.locator('#stage')
  await page.evaluate(() => window.study.world.setFocus('thing-barrel'))
  await stage.click({ position: { x: 5, y: 60 } })
  await page.evaluate(() => window.study.world.setFocus('thing-barrel'))
  await page.locator('.study-labels button:not([hidden])', { hasText: 'Cylinder' }).first().click()
  await expect(stage).toBeFocused()
  await page.keyboard.press('Shift')
  await page.evaluate(() => window.study.world.setFocus(null))
  await page.evaluate(() => window.study.world.setFocus('thing'))
  await expect(page.locator('.env-bubble')).toContainText('Petrol engine')
})

test('a lesson that only shows a view changes the picture and the list too', async ({ page }) => {
  await open(page, 'room=museum&flat')
  await page.evaluate(() => window.study.view.cue('show', 'thing', { view: 'cutaway', step: 'bang' }))
  await expect(page.locator('.flat-study img')).toHaveAttribute('src', /cutaway-3\.webp$/)
})
