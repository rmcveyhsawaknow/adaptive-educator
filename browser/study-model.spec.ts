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

test('the views and steps work in the 2D mode', async ({ page }) => {
  await open(page, 'room=museum&flat')
  await page.getByRole('button', { name: 'Set the view to transparent' }).click()
  await expect(page.getByText(/are clear like glass/).first()).toBeVisible()
  expect(await page.evaluate(() => window.study.world.value('thing', 'view'))).toBe('transparent')
})
