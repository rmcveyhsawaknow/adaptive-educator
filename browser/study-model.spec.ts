import type { EnvironmentId } from '../src/engine/environment'
import type {} from './fixtures/study'
import { expect, openFixture, test } from './helpers'

// A build machine draws a detailed model without a graphics card, which takes most of the usual 30 seconds.
test.describe.configure({ timeout: 90_000 })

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
    await expect(page.getByText(/The front half of the cylinder.* is cut away/).first()).toBeVisible()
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
  await page.mouse.move(width * 0.1, height / 2)
  await page.mouse.down()
  await page.mouse.move(width * 0.1 + 250, height / 2, { steps: 5 })
  await page.mouse.move(width * 0.1, height / 2, { steps: 5 })
  await page.mouse.move(width * 0.1 + 300, height / 2, { steps: 5 })
  await page.mouse.up()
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

test('a label picks its part, and a step has a close-up', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'room=workshop')
  const { width } = page.viewportSize()!
  await page.locator('.study-views').getByText('Cut open').click()
  if (width > 700) {
    await page.locator('.study-labels').getByText('Piston', { exact: true }).click()
    await expect(page.locator('.study-picked')).toContainText('slides up and down')
  }
  await page.getByRole('button', { name: 'Next step' }).click()
  await expect(page.locator('.study-steps')).toContainText('1. Suck')
  await expect(page.locator('.study-close-up')).toContainText('Inlet valve')
  await expect(page.locator('.study-process')).toContainText('Step 1 of 6: Suck')
  if (width > 700) await expect(page.locator('.study-labels button:not([hidden])')).toHaveCount(4)
  await page.locator('.study-steps').getByText('Run').click()
  await expect(page.locator('.study-steps')).toContainText('Moving')
  await expect(page.locator('.study-close-up')).toBeHidden()
})

test('the sources of a model open with their quotes, by keyboard', async ({ page }) => {
  await open(page, 'room=classroom&flat')
  const quote = page.getByText('Notice that the crankshaft makes two revolutions')
  await expect(quote).toBeHidden()
  await page.locator('summary', { hasText: 'Sources' }).focus()
  await page.keyboard.press('Enter')
  await expect(quote).toBeVisible()
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  expect(wide).toBeLessThanOrEqual(0)
})

test('the 2D mode has a picture for the view and the step', async ({ page }) => {
  await open(page, 'room=museum&flat')
  const picture = page.locator('.flat-study img')
  await expect(picture).toHaveAttribute('src', /complete-0\.webp$/)
  await page.getByRole('button', { name: 'Set the view to cut open' }).click()
  await page.getByRole('button', { name: 'Next step' }).click()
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

test('an assessment has no explanations beside the model', async ({ page }) => {
  await open(page, 'room=workshop&calm')
  await expect(page.locator('#panel')).not.toContainText('Facts')
  await open(page, 'room=workshop')
  await expect(page.locator('#panel')).toContainText('Facts')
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
