import budgets from '../scripts/asset-budgets.json' with { type: 'json' }
import type { EnvironmentId } from '../src/engine/environment'
import { ROOMS } from '../src/env/registry'
import type {} from './fixtures/rooms'
import { expect, openFixture, test } from './helpers'

// Every room in the registry is measured here, so a new one needs no test of its own for its budget.
for (const id of Object.keys(ROOMS) as EnvironmentId[]) {
  test(`the ${id} fits the scene budget from every station`, async ({ page }) => {
    test.setTimeout(60_000) // a room with five stations takes most of the usual 30 seconds on a build machine
    await openFixture(page, 'rooms.html')
    await page.waitForFunction(() => window.rooms)
    const session = await page.context().newCDPSession(page)
    const { drawCalls, triangles, textureMegabytes, scriptMs, heapMegabytes } = budgets.scene
    const cost = await page.evaluate((room) => window.rooms.measure(room), id)
    await session.send('HeapProfiler.collectGarbage')
    const heap = (await session.send('Runtime.getHeapUsage')).usedSize / 1024 ** 2
    console.log(`${id}: ${JSON.stringify({ ...cost, heapMegabytes: heap })}`)
    expect.soft(cost.drawCalls, 'draw calls').toBeLessThanOrEqual(drawCalls)
    expect.soft(cost.triangles, 'triangles').toBeLessThanOrEqual(triangles)
    expect.soft(cost.textureMegabytes, 'texture memory in MB').toBeLessThanOrEqual(textureMegabytes)
    expect.soft(cost.scriptMs, 'script time per frame in ms').toBeLessThanOrEqual(scriptMs)
    expect.soft(heap, 'script memory in MB').toBeLessThanOrEqual(heapMegabytes)
  })
}

test('a room whose scripts take too long goes over the budget', async ({ page }) => {
  test.setTimeout(60_000)
  await openFixture(page, 'rooms.html')
  await page.waitForFunction(() => window.rooms)
  const { scriptMs } = await page.evaluate(() => window.rooms.measure('study-nook', 2.5))
  expect(scriptMs).toBeGreaterThan(budgets.scene.scriptMs)
})
