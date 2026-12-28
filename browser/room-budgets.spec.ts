import { readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import budgets from '../scripts/asset-budgets.json' with { type: 'json' }
import type { EnvironmentId } from '../src/engine/environment'
import { TIERS, type QualityTier } from '../src/env/core/quality'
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

/** What the file of a model on the high tier takes to draw. */
function weightOf(model: string) {
  const file = gunzipSync(readFileSync(`content/models/media/${model}/high.glbz`))
  const { meshes, accessors } = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12))) as {
    meshes: { primitives: { indices: number }[] }[]
    accessors: { count: number }[]
  }
  const pieces = meshes.flatMap(({ primitives }) => primitives)
  return {
    model,
    drawCalls: pieces.length,
    indices: pieces.reduce((sum, { indices }) => sum + accessors[indices].count, 0),
  }
}

// Every model keeps to limits of its own (`npm run check:assets`). Here the two that are the hardest to draw stand in a
// room, the one with the most pieces and the one with the most triangles. A model costs the same in every room, so they
// are measured on every tier in one room, and each other room with one of them.
const weights = readdirSync('content/models/media').map(weightOf)
const most = (key: 'drawCalls' | 'indices') => weights.reduce((a, b) => (b[key] > a[key] ? b : a)).model
const [first, ...others] = new Set([most('drawCalls'), most('indices')])
const PLACES: [EnvironmentId, string, readonly QualityTier[]][] = [
  ...[first, ...others].map((model) => ['workshop', model, TIERS] as [EnvironmentId, string, typeof TIERS]),
  ...(Object.keys(ROOMS) as EnvironmentId[])
    .filter((room) => room !== 'workshop')
    .map((room) => [room, first, ['medium']] as [EnvironmentId, string, QualityTier[]]),
]
for (const [room, model, tiers] of PLACES)
  test(`the ${room} with the model ${model} fits the budget on ${tiers.join(', ')}`, async ({ page }) => {
    test.setTimeout(120_000)
    for (const tier of tiers) {
      await openFixture(page, 'rooms.html')
      await page.waitForFunction(() => window.rooms)
      const cost = await page.evaluate(
        ([room, model, tier]) => window.rooms.measure(room, 0, { model, tier }),
        [room, model, tier] as const,
      )
      console.log(`${room}, ${model} ${tier}: ${JSON.stringify(cost)}`)
      // The faces of the cut and the close-up draw the model again, and so do its shadows on the high tier.
      const times = tier === 'high' ? 3 : 2
      const { scene, study } = budgets
      const limit = study[tier]
      expect
        .soft(cost.drawCalls, `draw calls, ${tier}`)
        .toBeLessThanOrEqual(scene.drawCalls + times * limit.drawCalls)
      expect
        .soft(cost.triangles, `triangles, ${tier}`)
        .toBeLessThanOrEqual(scene.triangles + times * limit.triangles)
      expect.soft(cost.scriptMs, `script time in ms, ${tier}`).toBeLessThanOrEqual(scene.scriptMs)
    }
  })

test('a room whose scripts take too long goes over the budget', async ({ page }) => {
  test.setTimeout(60_000)
  await openFixture(page, 'rooms.html')
  await page.waitForFunction(() => window.rooms)
  const { scriptMs } = await page.evaluate(() => window.rooms.measure('study-nook', 2.5))
  expect(scriptMs).toBeGreaterThan(budgets.scene.scriptMs)
})
