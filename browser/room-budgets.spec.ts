import budgets from '../scripts/asset-budgets.json' with { type: 'json' }
import type {} from './fixtures/rooms'
import { expect, openFixture, test } from './helpers'

// Every room in the registry is measured here, so a new one needs no test of its own for its budget.
test('every room fits the scene budget from every station, on a slowed processor', async ({ page }) => {
  await openFixture(page, 'rooms.html')
  await page.waitForFunction(() => window.rooms)
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const { drawCalls, triangles, textureMegabytes, scriptMs, heapMegabytes } = budgets.scene
  for (const id of await page.evaluate(() => window.rooms.ids)) {
    const cost = await page.evaluate((room) => window.rooms.measure(room), id)
    await session.send('HeapProfiler.collectGarbage')
    const heap = (await session.send('Runtime.getHeapUsage')).usedSize / 1024 ** 2
    console.log(`${id}: ${JSON.stringify({ ...cost, heapMegabytes: heap })}`)
    expect.soft(cost.drawCalls, `${id}: draw calls`).toBeLessThanOrEqual(drawCalls)
    expect.soft(cost.triangles, `${id}: triangles`).toBeLessThanOrEqual(triangles)
    expect.soft(cost.textureMegabytes, `${id}: texture memory in MB`).toBeLessThanOrEqual(textureMegabytes)
    expect.soft(cost.scriptMs, `${id}: script time per frame in ms`).toBeLessThanOrEqual(scriptMs)
    expect.soft(heap, `${id}: script memory in MB`).toBeLessThanOrEqual(heapMegabytes)
  }
})
