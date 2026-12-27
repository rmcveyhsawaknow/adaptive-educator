import budgets from '../scripts/asset-budgets.json' with { type: 'json' }
import type {} from './fixtures/room'
import { countColors, expect, keepFrames, openFixture, test } from './helpers'

/** Every room in the registry, with the stations it can start at. */
const ROOMS = { 'study-nook': ['desk', 'chair'] }

for (const [room, bays] of Object.entries(ROOMS)) {
  test(`the ${room} draws at each station within the scene budget`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await keepFrames(page)
    for (const bay of bays) {
      await openFixture(page, `room.html?room=${room}&bay=${bay}`)
      await page.waitForFunction(() => window.room)
      const { station, drawCalls, triangles } = await page.evaluate(() => {
        const { stage, world } = window.room
        stage.setQuality('high') // shadows draw the scene twice
        return { station: world.station, ...stage.stats }
      })
      expect(station).toBe(bay)
      expect(drawCalls).toBeLessThanOrEqual(budgets.scene.drawCalls)
      expect(triangles).toBeLessThanOrEqual(budgets.scene.triangles)
      expect(await countColors(page.locator('#stage'))).toBeGreaterThan(20)
    }
  })
}

test('the study nook follows the choices of the learner without piling up memory', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openFixture(page, 'room.html?room=study-nook&bay=desk')
  await page.waitForFunction(() => window.room)
  const result = await page.evaluate(() => {
    const { stage, world } = window.room
    const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
    const picture = () => {
      stage.step(16)
      return canvas.toDataURL()
    }
    stage.pause()
    stage.setQuality('high')
    const round = () => {
      const pictures = [picture()]
      for (const action of ['choose.time.night:window', 'choose.time.day:window', 'switch.on:lamp']) {
        world.perform(action)
        pictures.push(picture())
      }
      world.perform('switch.on:lamp')
      world.perform('choose.time.evening:window')
      picture()
      const { geometries, textures, programs } = stage.stats
      return { different: new Set(pictures).size, memory: { geometries, textures, programs } }
    }
    const first = round()
    let last = first
    for (let i = 0; i < 5; i++) last = round()
    return { first, last }
  })
  expect(result.first.different).toBe(4)
  expect(result.last.memory).toEqual(result.first.memory)
})

test('a lesson can show a picture on the board', async ({ page }) => {
  await openFixture(page, 'room.html?room=study-nook&bay=desk')
  await page.waitForFunction(() => window.room)
  const changed = await page.evaluate(() => {
    const { stage, environment } = window.room
    const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
    const picture = document.createElement('canvas')
    picture.width = picture.height = 64
    picture.getContext('2d')!.fillRect(0, 0, 64, 64)
    stage.pause()
    stage.step(0)
    const before = canvas.toDataURL()
    environment.surfaces!.wall.show(picture)
    stage.step(0)
    const during = canvas.toDataURL()
    environment.surfaces!.wall.show(null)
    stage.step(0)
    return { shown: during !== before, cleared: canvas.toDataURL() === before }
  })
  expect(changed).toEqual({ shown: true, cleared: true })
})
