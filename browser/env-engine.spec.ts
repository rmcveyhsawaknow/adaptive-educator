import { expect, test, type Page } from '@playwright/test'
import type {} from './fixtures/engine'

test.beforeEach(async ({ page }) => {
  await page.goto('/browser/fixtures/engine.html')
  await page.waitForFunction(() => window.engine)
})

async function heapAfterCollection(page: Page): Promise<number> {
  const session = await page.context().newCDPSession(page)
  await session.send('HeapProfiler.collectGarbage')
  const { usedSize } = await session.send('Runtime.getHeapUsage')
  await session.detach()
  return usedSize
}

test('draws the sample scene and reports loading from 0 to 1', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { stage, events, recorded, countColors } = window.engine
    const entered = await stage.goTo(recorded('a'))
    const progress = events.flatMap((event) => (event.type === 'loading' ? [event.progress] : []))
    return { entered, progress, colors: countColors() }
  })
  expect(result.entered).toBe(true)
  expect(result.progress[0]).toBe(0)
  expect(result.progress.at(-1)).toBe(1)
  expect(result.progress).toEqual([...result.progress].sort((a, b) => a - b))
  expect(result.colors).toBeGreaterThan(20)
})

test('runs each scene through its lifecycle in order', async ({ page }) => {
  const calls = await page.evaluate(async () => {
    const { stage, calls, recorded } = window.engine
    await stage.goTo(recorded('a'))
    stage.pause()
    stage.resume()
    await stage.goTo(recorded('b'))
    stage.dispose()
    return calls
  })
  expect(calls).toEqual([
    ...['a:enter', 'a:resume', 'a:pause', 'a:resume', 'a:pause', 'a:dispose'],
    ...['b:enter', 'b:resume', 'b:pause', 'b:dispose'],
  ])
})

test('the latest destination wins when the learner moves on during loading', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { stage, calls, recorded } = window.engine
    let open = () => {}
    const slow = stage.goTo(recorded('slow', new Promise<void>((resolve) => (open = resolve))))
    const fast = await stage.goTo(recorded('fast'))
    open()
    return { slow: await slow, fast, calls, assets: stage.stats.assets }
  })
  expect(result).toEqual({
    slow: false,
    fast: true,
    calls: ['fast:enter', 'fast:resume', 'slow:dispose'],
    assets: 1,
  })
})

test('a scene that fails to load leaves the current one running', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { stage, calls, recorded, countColors } = window.engine
    await stage.goTo(recorded('a'))
    const error = await stage
      .goTo(() => {
        throw new Error('no such place')
      })
      .catch((reason: Error) => reason.message)
    return { error, calls, colors: countColors() }
  })
  expect(result.error).toBe('no such place')
  expect(result.calls).toEqual(['a:enter', 'a:resume'])
  expect(result.colors).toBeGreaterThan(20)
})

test('switching scenes 50 times does not grow memory', async ({ page }) => {
  test.setTimeout(120_000)
  const visit = (times: number) =>
    page.evaluate(async (count) => {
      const { stage, loadSampleNook } = window.engine
      stage.pause()
      stage.setQuality('high') // shadow maps are included
      for (let i = 0; i < count; i++) {
        await stage.goTo(loadSampleNook)
        stage.step(16)
      }
      return stage.stats
    }, times)

  const before = await visit(5)
  const heapBefore = await heapAfterCollection(page)
  const after = await visit(50)
  const heapAfter = await heapAfterCollection(page)

  expect(before.geometries).toBeGreaterThan(20)
  expect(after).toEqual(before)
  // One sample scene is roughly 0.2 MB of objects, so keeping even a tenth of the 50 would show up here.
  expect(heapAfter - heapBefore).toBeLessThan(1_000_000)
})

test('recovers from a lost graphics context', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }) // no camera sway, so the frames can be compared
  const result = await page.evaluate(async () => {
    const { stage, events, calls, recorded, countColors } = window.engine
    const canvas = document.querySelector('canvas')!
    await stage.goTo(recorded('a'))
    const before = countColors()
    const extension = canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!
    const next = (type: string) =>
      new Promise((resolve) => canvas.addEventListener(type, resolve, { once: true }))

    const lost = next('webglcontextlost')
    extension.loseContext()
    await lost
    stage.step(16) // must not throw while there is nothing to draw on
    const restored = next('webglcontextrestored')
    await new Promise((resolve) => setTimeout(resolve)) // a context cannot be restored inside its lost event
    extension.restoreContext()
    await restored

    const after = countColors()
    const contextEvents = events.map((event) => event.type).filter((type) => type.startsWith('context'))
    const recoveryCalls = [...calls]
    const moved = await stage.goTo(recorded('b'))
    return { before, after, contextEvents, recoveryCalls, moved, colorsInNext: countColors() }
  })
  expect(result.contextEvents).toEqual(['context-lost', 'context-restored'])
  expect(result.recoveryCalls).toEqual(['a:enter', 'a:resume', 'a:pause', 'a:contextRestored', 'a:resume'])
  expect(result.before).toBeGreaterThan(20)
  expect(result.after).toBe(result.before)
  expect(result.moved).toBe(true)
  expect(result.colorsInNext).toBeGreaterThan(20)
})

test('changing quality changes the drawing buffer and keeps drawing', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { stage, loadSampleNook, countColors } = window.engine
    const canvas = document.querySelector('canvas')!
    await stage.goTo(loadSampleNook)
    stage.setQuality('high')
    const high = { width: canvas.width, colors: countColors() }
    stage.setQuality('low')
    const low = { width: canvas.width, colors: countColors() }
    return { high, low, css: canvas.clientWidth, ratio: devicePixelRatio }
  })
  expect(result.low.width).toBe(result.css)
  expect(result.high.width).toBe(Math.floor(result.css * Math.min(result.ratio, 2)))
  expect(result.high.colors).toBeGreaterThan(20)
  expect(result.low.colors).toBeGreaterThan(20)
})

test('holds 30 frames per second on a phone with a slowed processor', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'The budget is for phones')
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const { medianMs, tier } = await page.evaluate(async () => {
    const { stage, loadSampleNook } = window.engine
    await stage.goTo(loadSampleNook)
    const nextFrame = () => new Promise<number>(requestAnimationFrame)
    // Give the quality governor time to settle, then measure.
    const start = performance.now()
    let last = start
    while (last - start < 5000) last = await nextFrame()
    const times: number[] = []
    for (let i = 0; i < 90; i++) {
      const now = await nextFrame()
      times.push(now - last)
      last = now
    }
    return { medianMs: times.sort((a, b) => a - b)[45], tier: stage.quality.tier }
  })
  info.annotations.push({ type: 'frame time', description: `${medianMs.toFixed(1)} ms at ${tier} quality` })
  expect(medianMs).toBeLessThanOrEqual(1000 / 30 + 1)
})
