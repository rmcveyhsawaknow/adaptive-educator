import { beforeEach, expect, it, vi } from 'vitest'
import { listFiles } from '../scripts/offline'
import { cacheName, CHANGED_STATUS, markOf, type OfflineManifest } from '../src/offline/files'

const SCOPE = 'https://example.org/app/'
const LESSON = 'content/courses/parts/lessons/one.json'

/** Cache storage with just what the worker uses. `space` is how many more files fit. */
class FakeCache {
  readonly kept = new Map<string, Response>()
  space = Infinity
  async match(url: string, { ignoreSearch = false } = {}) {
    const key = ignoreSearch ? [...this.kept.keys()].find((key) => key.split('?')[0] === url) : url
    return this.kept.get(key!)?.clone()
  }
  async put(url: string, response: Response) {
    if (this.space-- <= 0) throw new DOMException('Full', 'QuotaExceededError')
    this.kept.set(url, response)
  }
  keys = async () => [...this.kept.keys()].map((url) => ({ url }))
  delete = async (key: string | { url: string }) =>
    this.kept.delete(typeof key === 'string' ? key : key.url)
}

let cache: FakeCache
let site: Map<string, Buffer>
/** Files whose download breaks off. */
let broken: Set<string>
let windows: number
/** What the browser's own cache hands out unless it is told to ask the site. */
let stale: Map<string, string>
const update = vi.fn(async () => {})

function publish(files: Record<string, string>): OfflineManifest {
  site = new Map(Object.entries(files).map(([file, text]) => [file, Buffer.from(text)]))
  const manifest = listFiles(site)
  site.set('offline.json', Buffer.from(JSON.stringify(manifest)))
  return manifest
}

/** Starts a worker of this version, as the browser does. */
async function start({ version }: OfflineManifest) {
  const listeners = new Map<string, (event: object) => void>()
  vi.stubGlobal('VERSION', version)
  vi.stubGlobal('registration', { scope: SCOPE, installing: null, waiting: null, update })
  vi.stubGlobal('clients', { claim: async () => {}, matchAll: async () => Array(windows).fill({}) })
  vi.stubGlobal('addEventListener', (type: string, listener: () => void) => listeners.set(type, listener))
  vi.resetModules()
  await import('../src/offline/worker')
  const send = async (type: string, more: object = {}) => {
    const work: Promise<unknown>[] = []
    listeners.get(type)!({ ...more, waitUntil: (job: Promise<unknown>) => work.push(job) })
    await Promise.all(work)
  }
  return {
    install: () => send('install'),
    activate: () => send('activate'),
    async get(file: string, { mode = 'cors', headers = {} } = {}) {
      let answer: Promise<Response>
      const request = { url: SCOPE + file, method: 'GET', mode, headers: new Headers(headers) }
      const later: Promise<unknown>[] = []
      listeners.get('fetch')!({
        request,
        respondWith: (response: Promise<Response>) => (answer = response),
        waitUntil: (job: Promise<unknown>) => later.push(job),
      })
      const response = await answer!
      await Promise.all(later)
      return response
    },
  }
}

const files = (over: Record<string, string> = {}) => ({
  'index.html': 'page 1',
  'assets/app-1.js': 'app 1',
  [LESSON]: 'lesson 1',
  'content/courses/parts/media/say.mp3': '0123456789',
  ...over,
})
const second = () => {
  const { 'assets/app-1.js': _, ...rest } = files({ 'index.html': 'page 2', [LESSON]: 'lesson 2' })
  return { ...rest, 'assets/app-2.js': 'app 2' }
}
const offline = () => broken.add('*')

beforeEach(() => {
  cache = new FakeCache()
  broken = new Set()
  windows = 1
  stale = new Map()
  update.mockClear()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('caches', {
    open: async (name: string) => {
      expect(name).toBe(cacheName(SCOPE))
      return cache
    },
  })
  vi.stubGlobal('fetch', async (from: string | { url: string }, { cache = 'default' } = {}) => {
    const file = (typeof from === 'string' ? from : from.url).slice(SCOPE.length) || 'index.html'
    if (broken.has('*') || broken.has(file)) throw new TypeError('No connection')
    if (cache === 'default' && stale.has(file)) return new Response(stale.get(file))
    const bytes = site.get(file)
    return bytes ? new Response(new Uint8Array(bytes)) : new Response(null, { status: 404 })
  })
})

/** Version 1 in use, with the course saved. */
async function withSavedCourse() {
  const worker = await start(publish(files()))
  await worker.install()
  await worker.activate()
  await worker.get(LESSON)
  await worker.get('content/courses/parts/media/say.mp3')
  await cache.put(markOf(SCOPE, 'parts'), new Response(''))
  return worker
}
const text = async (response: Promise<Response>) => (await response).text()

it('opens the app and what was seen without a connection', async () => {
  const worker = await withSavedCourse()
  offline()
  expect(await text(worker.get('', { mode: 'navigate' }))).toBe('page 1')
  expect(await text(worker.get(LESSON))).toBe('lesson 1')
})

it('does not install when the connection drops, so a saved course stays complete', async () => {
  const old = await withSavedCourse()
  const next = await start(publish(second()))
  broken.add(LESSON)
  await expect(next.install()).rejects.toThrow('No connection')
  offline()
  expect(await text(old.get(LESSON))).toBe('lesson 1')
  broken.clear()
  await next.install()
  await next.activate()
  offline()
  expect(await text(next.get(LESSON))).toBe('lesson 2')
  expect([...cache.kept.keys()].filter((key) => key.includes('index.html'))).toHaveLength(1)
})

it('updates the app on a full device', async () => {
  await withSavedCourse()
  const next = await start(publish(second()))
  cache.space = 4 // the page, the script and the list, which is there twice while it installs
  await next.install()
  await next.activate()
  offline()
  expect(await text(next.get('', { mode: 'navigate' }))).toBe('page 2')
})

it('asks for an update instead of handing out a newer file', async () => {
  const old = await start(publish(files()))
  await old.install()
  publish(second())
  expect((await old.get(LESSON)).status).toBe(CHANGED_STATUS)
  expect(update).toHaveBeenCalled()
})

it('opens the newer page when its own is gone, and never answers with nothing', async () => {
  const old = await start(publish(files()))
  await old.install()
  await old.get('', { mode: 'navigate' })
  publish(second())
  cache.kept.clear()
  expect(await text(old.get('', { mode: 'navigate' }))).toBe('page 2')
})

it('does not take an old copy of the browser for a newer file of the site', async () => {
  const worker = await start(publish(files()))
  await worker.install()
  stale.set(LESSON, 'lesson 0')
  expect(await text(worker.get(LESSON))).toBe('lesson 1')
  expect(update).not.toHaveBeenCalled()
})

it('goes on with an update that broke off', async () => {
  const old = await withSavedCourse()
  const { version } = publish(second())
  const next = await start({ version } as OfflineManifest)
  broken.add(LESSON)
  await expect(next.install()).rejects.toThrow()
  await old.get('', { mode: 'navigate' }) // cleans up
  expect([...cache.kept.keys()].filter((key) => key.includes('app-2.js'))).toHaveLength(1)
  broken.clear()
  await next.install()
  await next.activate()
  expect([...cache.kept.keys()].filter((key) => /app-1|pending/.test(key))).toEqual([])
})

it('keeps the scripts of the old version while another tab is open', async () => {
  await withSavedCourse()
  windows = 2
  const next = await start(publish(second()))
  await next.install()
  await next.activate()
  expect(await text(next.get('assets/app-1.js'))).toBe('app 1')
  windows = 1
  await next.get('', { mode: 'navigate' })
  expect((await next.get('assets/app-1.js')).status).toBe(404)
})

it('brings the app back after its files were removed', async () => {
  const worker = await withSavedCourse()
  cache.kept.clear()
  await worker.get('', { mode: 'navigate' })
  offline()
  expect(await text(worker.get('assets/app-1.js'))).toBe('app 1')
  cache.kept.clear()
  broken.clear()
  const restarted = await start(publish(files()))
  await restarted.get('', { mode: 'navigate' })
  offline()
  expect(await text(restarted.get('', { mode: 'navigate' }))).toBe('page 1')
})

it('answers a request for a piece of a sound', async () => {
  const worker = await withSavedCourse()
  const get = (range: string) => worker.get('content/courses/parts/media/say.mp3', { headers: { range } })
  const middle = await get('bytes=2-4')
  expect([middle.status, middle.headers.get('content-range'), await middle.text()]).toEqual([
    206,
    'bytes 2-4/10',
    '234',
  ])
  expect(await text(get('bytes=7-'))).toBe('789')
  expect((await get('bytes=10-')).status).toBe(416)
})
