import type { Page } from '@playwright/test'
import type {} from './fixtures/engine'
import { expect, keepFrames, openFixture, test } from './helpers'

test.beforeEach(async ({ page }, info) => {
  await keepFrames(page)
  await openFixture(page, info.title.includes('30 frames') ? 'engine.html' : 'engine.html#small')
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
    const { stage, events, recorded, countColors, loopDraws } = window.engine
    const entered = await stage.goTo(recorded('a'))
    const animated = await loopDraws(3)
    const progress = events.flatMap((event) => (event.type === 'loading' ? [event.progress] : []))
    return { entered, animated, progress, colors: countColors() }
  })
  expect(result.entered).toBe(true)
  expect(result.animated).toBe(true)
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

test('a scene that throws while leaving is still freed', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { stage, recorded, loopDraws } = window.engine
    const fail = () => {
      throw new Error('broken hook')
    }
    await stage.goTo(async (context) => ({ ...(await recorded('a')(context)), pause: fail, dispose: fail }))
    const moved = await stage.goTo(() => stageless())
    async function stageless() {
      return recorded('b')({
        assets: { load: async (_key, load) => load(), release() {} },
        quality: stage.quality,
        signal: new AbortController().signal,
      })
    }
    return { moved, assets: stage.stats.assets, animated: await loopDraws(2) }
  })
  expect(result).toEqual({ moved: true, assets: 0, animated: true })
})

test('a scene that throws on entering is freed and the stage still works', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { stage, calls, recorded, loopDraws } = window.engine
    const broken = stage.goTo(async (context) => ({
      ...(await recorded('broken')(context)),
      enter() {
        throw new Error('broken enter')
      },
    }))
    const error = await broken.catch((reason: Error) => reason.message)
    const assets = stage.stats.assets
    const moved = await stage.goTo(recorded('next'))
    return { error, assets, moved, calls, animated: await loopDraws(2) }
  })
  expect(result).toEqual({
    error: 'broken enter',
    assets: 0,
    moved: true,
    calls: ['broken:dispose', 'next:enter', 'next:resume'],
    animated: true,
  })
})

test('a paused stage does not animate, but still shows new places, sizes and quality', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { stage, frames, recorded, countColors } = window.engine
    const twoFrames = () =>
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(null))))
    const canvas = document.querySelector('canvas')!
    stage.pause()
    await stage.goTo(recorded('a'))
    const entered = countColors()
    await twoFrames()
    const settled = frames.count
    await twoFrames()
    const drawnWhilePaused = frames.count - settled
    stage.setQuality(stage.quality.tier === 'low' ? 'high' : 'low')
    const quality = countColors()
    canvas.style.width = '50vw'
    await twoFrames()
    return { entered, drawnWhilePaused, quality, resized: countColors(), width: canvas.width }
  })
  expect(result.drawnWhilePaused).toBe(0)
  for (const colors of [result.entered, result.quality, result.resized]) expect(colors).toBeGreaterThan(20)
})

test('a scene can load more after entering, and can end the stage from its own update', async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const { stage, events, loadSampleNook } = window.engine
    let more = () => Promise.resolve()
    let leave = false
    stage.pause()
    await stage.goTo(async (context) => {
      const environment = await loadSampleNook(context)
      more = async () => void (await context.assets.load('late', () => ({ dispose() {} })))
      return { ...environment, update: () => leave && stage.dispose() }
    })
    await more()
    const last = events.at(-1)!.type
    leave = true
    stage.step(16)
    return { last, geometries: stage.stats.geometries }
  })
  expect(result).toEqual({ last: 'entered', geometries: 0 })
})

test('switching scenes 50 times does not grow memory', async ({ page }) => {
  test.setTimeout(120_000)
  await page.emulateMedia({ reducedMotion: 'reduce' }) // a still camera, so every frame has the same draw calls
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
    const { stage, events, calls, recorded, countColors, loopDraws } = window.engine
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
    const animated = await loopDraws(3)
    const contextEvents = events.map((event) => event.type).filter((type) => type.startsWith('context'))
    const recoveryCalls = [...calls]
    const moved = await stage.goTo(recorded('b'))
    return { before, after, animated, contextEvents, recoveryCalls, moved, colorsInNext: countColors() }
  })
  expect(result.contextEvents).toEqual(['context-lost', 'context-restored'])
  expect(result.recoveryCalls).toEqual(['a:enter', 'a:resume', 'a:pause', 'a:contextRestored', 'a:resume'])
  expect(result.before).toBeGreaterThan(20)
  expect(result.after).toBe(result.before)
  expect(result.animated).toBe(true)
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
  test.skip(
    !!process.env.CI,
    'Shared CI machines are too uneven to time. Performance budgets are issue #67',
  )
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const { medianMs, tier } = await page.evaluate(async () => {
    const { stage, frames, recorded } = window.engine
    await stage.goTo(recorded('a'))
    await new Promise((resolve) => setTimeout(resolve, 5000)) // the quality governor settles
    const start = frames.times.length
    await new Promise((resolve) => setTimeout(resolve, 3000))
    const times = frames.times.slice(start)
    const gaps = times.slice(1).map((time, i) => time - times[i])
    return { medianMs: gaps.sort((a, b) => a - b)[gaps.length >> 1], tier: stage.quality.tier }
  })
  info.annotations.push({ type: 'frame time', description: `${medianMs.toFixed(1)} ms at ${tier} quality` })
  expect(medianMs).toBeLessThanOrEqual(1000 / 30 + 1)
})
