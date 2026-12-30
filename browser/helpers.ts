import { test as base, type Locator, type Page } from '@playwright/test'

/** The production build, with its security policy. Specs open this by default. */
export const BUILD_URL = 'http://localhost:4173'
/** The development server, which also serves the test pages in browser/fixtures/. */
export const DEV_URL = 'http://localhost:5183'

/** For what waits on a drawn room or on the engine: opening one, or counting an answer, can take many seconds. */
export const ON_A_BUSY_MACHINE = { timeout: 20_000 }

/** Fails a test when the page throws or asks another host for anything (docs/privacy.md, P5). */
export const test = base.extend<{ pageGuard: void }>({
  pageGuard: [
    async ({ page }, use) => {
      const problems: string[] = []
      page.on('pageerror', (error) => problems.push(`Uncaught error: ${error.message}`))
      page.on('request', (request) => {
        const url = new URL(request.url())
        if (url.protocol.startsWith('http') && url.hostname !== 'localhost') {
          problems.push(`Request to another host: ${url.href}`)
        }
      })
      await use()
      base.expect(problems).toEqual([])
    },
    { auto: true },
  ],
})
export { expect } from '@playwright/test'

/** Opens a test page from browser/fixtures/. These pages can import from src/ and never ship. */
export function openFixture(page: Page, file: string) {
  return page.goto(`${DEV_URL}/browser/fixtures/${file}`)
}

/** Makes the browser behave like a device without WebGL. Call before opening a page. */
export function disableWebGL(page: Page) {
  return page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: []) {
      return type.startsWith('webgl') ? null : getContext.call(this, type, ...rest)
    } as typeof getContext
  })
}

/** Keeps each WebGL frame readable after it is shown, which countColors needs. Call before opening a page. */
export function keepFrames(page: Page) {
  return page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      options?: object,
    ) {
      return getContext.call(
        this,
        type,
        type.startsWith('webgl') ? { ...options, preserveDrawingBuffer: true } : options,
      )
    } as typeof getContext
  })
}

/**
 * Takes control of time. Call before opening a page, then call the returned function once the page is
 * ready. From then on, animation frames and timers run only when the test calls page.clock.runFor(ms).
 */
export async function controlClock(page: Page) {
  await page.clock.install({ time: 0 })
  return async () => {
    await page.clock.pauseAt(60_000)
    // The first frame after the pause was requested at an unpredictable time. Later ones are not.
    await page.clock.runFor(100)
  }
}

/** The number of clearly different colors in the canvas. A blank or background-only scene has one. */
export function countColors(canvas: Locator): Promise<number> {
  return canvas.evaluate((source: HTMLCanvasElement) => {
    const copy = document.createElement('canvas')
    copy.width = copy.height = 64
    const context = copy.getContext('2d')!
    context.drawImage(source, 0, 0, 64, 64)
    const { data } = context.getImageData(0, 0, 64, 64)
    const colors = new Set<number>()
    for (let i = 0; i < data.length; i += 4) {
      colors.add(((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4))
    }
    return colors.size
  })
}
