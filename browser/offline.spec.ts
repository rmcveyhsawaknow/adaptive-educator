import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import type { Page } from '@playwright/test'
import { addOffline } from '../scripts/offline'
import { disableWebGL, expect, test } from './helpers'

const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
}
const LESSON = 'content/courses/sample-fractions/lessons/one-part.json'

test.use({ serviceWorkers: 'allow' })

let folder: string
let site: string
let server: Server | undefined
/** Every path the server was asked for. */
let asked: string[] = []

// The files are the same at every screen size, so one is enough.
test.skip(({ viewport }) => viewport!.width < 800, 'Runs at the desktop size only')

test.beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), 'offline-'))
  // With the sample course, which is a draft.
  execFileSync(
    'npx',
    [
      'vite',
      'build',
      '--logLevel',
      'error',
      '--emptyOutDir',
      '--bypass-lock',
      '--outDir',
      join(folder, 'v1'),
    ],
    {
      env: { ...process.env, DRAFTS: '1' },
    },
  )
})
test.afterAll(() => rmSync(folder, { recursive: true }))

/** Serves the app from a sub-folder, as GitHub Pages does. */
test.beforeEach(async () => {
  asked = []
  rmSync(join(folder, 'site'), { recursive: true, force: true })
  cpSync(join(folder, 'v1'), join(folder, 'site'), { recursive: true })
  server = createServer(({ url }, response) => {
    const path = new URL(url!, 'http://localhost').pathname.replace(/^\/school\/app\//, '')
    asked.push(path)
    const file = join(folder, 'site', path || 'index.html')
    if (!existsSync(file) || !statSync(file).isFile()) return void response.writeHead(404).end()
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
    response.end(readFileSync(file))
  })
  await new Promise<void>((resolve) => server!.listen(0, resolve))
  site = `http://localhost:${(server.address() as AddressInfo).port}/school/app/`
})
const unplug = async () => {
  server!.closeAllConnections()
  await new Promise((resolve) => server!.close(resolve))
}
test.afterEach(async () => void (server?.listening && (await unplug())))

const title = (page: Page) => page.getByRole('heading', { level: 1 })
const workerReady = (page: Page) =>
  page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller)
      await new Promise((resolve) => navigator.serviceWorker.addEventListener('controllerchange', resolve))
  })

/** A new release: the lesson and the page changed. */
async function release() {
  const site = join(folder, 'site')
  const lesson = JSON.parse(readFileSync(join(site, LESSON), 'utf8'))
  writeFileSync(join(site, LESSON), JSON.stringify({ ...lesson, title: 'One part, second edition' }))
  const page = readFileSync(join(site, 'index.html'), 'utf8')
  writeFileSync(
    join(site, 'index.html'),
    page.replace('<html lang="en">', '<html lang="en" class="second">'),
  )
  await addOffline(site)
}

async function saveCourse(page: Page) {
  await page.goto(`${site}#settings=offline`)
  await page.getByRole('button', { name: /^Save Sample/ }).click()
  await expect(page.getByText('works without a connection now')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Remove Sample/ })).toBeFocused()
}

test('after one visit the app and a saved course work with the network off', async ({ page }) => {
  // Draws the 3D room without a graphics chip, which took 21 to 25 seconds of the usual 30 on GitHub.
  test.slow()
  await page.goto(site)
  await workerReady(page)
  await saveCourse(page)
  await unplug()

  await page.goto('about:blank')
  await page.goto(site)
  await expect(title(page)).toHaveText('Learn in a way that fits you')
  await page.goto(`${site}#course=sample-fractions&lesson=one-part`)
  await expect(title(page)).toHaveText('One part of a whole')
  for (let i = 0; i < 7; i++) await page.getByRole('button', { name: 'Next', exact: true }).click()
  await page.getByRole('button', { name: 'Finish' }).click()
  await expect(page.getByRole('heading', { name: 'Lesson done' })).toBeVisible()
  await page.goto(`${site}#course=sample-fractions&assessment=unit-check`)
  await expect(title(page)).toHaveText('Equal parts check')
  await page.goto(`${site}privacy.html`)
  await expect(title(page)).toHaveText('Your privacy')
})

// The first test shows that 3D works offline too. The others leave it out, because a machine without a graphics
// chip spends most of its time drawing the room.
test('a course that was not saved says so offline, and can be removed after saving', async ({ page }) => {
  await disableWebGL(page)
  await page.goto(site)
  await workerReady(page)
  await saveCourse(page)
  await page.getByRole('button', { name: /^Remove Sample/ }).click()
  const sample = page
    .getByRole('listitem')
    .filter({ has: page.getByRole('button', { name: /^Save Sample/ }) })
  await expect(sample.getByText(/^Not saved\. To download: /)).toBeVisible()
  await unplug()
  await page.getByRole('button', { name: /^Save Sample/ }).click()
  await expect(page.getByText('The course was not saved. Check your connection')).toBeVisible()
  await page.goto(`${site}#course=sample-fractions&lesson=one-part`)
  await expect(title(page)).toHaveText('This page did not open')
})

test('an update waits for the learner, keeps their progress and brings the saved course along', async ({
  page,
  context,
}) => {
  await disableWebGL(page)
  await page.goto(site)
  await workerReady(page)
  await saveCourse(page)
  // The store keeps this the way it keeps every learner.
  await page.evaluate(async () => {
    const open = indexedDB.open('adaptive-educator')
    const database = await new Promise<IDBDatabase>(
      (resolve) => (open.onsuccess = () => resolve(open.result)),
    )
    const profile = {
      id: 'comet',
      nickname: 'Comet',
      avatar: 'fox',
      ageBand: '3-5',
      goals: [],
      interests: [],
      created: 1,
    }
    const change = database.transaction('profiles', 'readwrite')
    change.objectStore('profiles').put(profile)
    await new Promise((resolve) => (change.oncomplete = resolve))
    database.close()
  })
  await release()
  asked = []
  await page.goto('about:blank')
  await page.goto(site)
  const other = await context.newPage()
  await disableWebGL(other)
  await other.goto(site)
  await expect(page.getByText('A new version of the app is ready.')).toBeVisible()
  // Until then, everything on screen is the old version.
  await expect(page.locator('html')).not.toHaveClass('second')
  expect(asked.filter((path) => path.endsWith('.js') && path !== 'sw.js')).toEqual([])

  await page.getByRole('button', { name: 'Update now' }).click()
  // The new version takes over and the page opens again, which takes seconds on a busy machine.
  await expect(page.locator('html')).toHaveClass('second', { timeout: 20_000 })
  await expect(other.getByText('The app was updated in another tab.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Comet' })).toBeVisible()
  await unplug()
  await page.goto(`${site}#settings=offline`)
  await expect(page.getByText('Saved on this device.')).toBeVisible()
  await page.goto(`${site}#course=sample-fractions&lesson=one-part`)
  await expect(title(page)).toHaveText('One part, second edition')
  // The old files stay while the other tab may ask for them.
  const versions = () =>
    page.evaluate(async () => {
      const [name] = await caches.keys()
      const keys = await (await caches.open(name)).keys()
      return keys.filter(({ url }) => url.includes('/index.html?')).length
    })
  expect(await versions()).toBe(2)
  // Also when the app opens again beside it.
  await page.goto('about:blank')
  await page.goto(site)
  await expect(page.getByRole('button', { name: 'Comet' })).toBeVisible()
  expect(await versions()).toBe(2)
  await other.close()
  await page.goto('about:blank')
  await page.goto(site)
  await expect.poll(versions).toBe(1)
})

test('a release that is only half published does not become an update', async ({ page }) => {
  await disableWebGL(page)
  await page.goto(site)
  await workerReady(page)
  await release()
  writeFileSync(join(folder, 'site', 'offline.json'), readFileSync(join(folder, 'v1', 'offline.json')))
  await page.goto('about:blank')
  await page.goto(site)
  await expect(title(page)).toHaveText('Learn in a way that fits you')
  await expect.poll(() => asked.filter((path) => path === 'offline.json').length).toBeGreaterThan(1)
  await expect(page.getByText('A new version of the app is ready.')).toBeHidden()
  await expect(page.locator('html')).not.toHaveClass('second')
})
