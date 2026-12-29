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
/** The open tabs. A page is opened in `new`. */
let windows: string[]
let held: Promise<unknown> | undefined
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
  vi.stubGlobal('clients', { claim: async () => {}, matchAll: async () => windows.map((id) => ({ id })) })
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
        resultingClientId: mode === 'navigate' ? 'new' : '',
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
  windows = ['new']
  held = undefined
  stale = new Map()
  update.mockClear()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('navigator', {
    locks: {
      // The callback can come second or third, as in browsers.
      async request(_name: string, ...rest: unknown[]) {
        const work = rest.pop() as (lock: object | null) => Promise<unknown>
        if (held && (rest[0] as { ifAvailable?: boolean })?.ifAvailable) return work(null)
        while (held) await held.catch(() => {})
        const job = (held = work({}))
        return job.finally(() => (held = undefined))
      },
    },
  })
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

it.each(['a newer version', 'the version before it'])(
  'keeps %s complete when its update starts during the cleanup',
  async (content) => {
    await withSavedCourse()
    // Another tab keeps the files of version 1 on the device.
    windows = ['old', 'new']
    const current = publish(second())
    const worker2 = await start(current)
    await worker2.install()
    await worker2.activate()
    const newer = publish(content === 'a newer version' ? files({ [LESSON]: 'lesson 3' }) : files())
    const next = await start(newer)
    const worker = await start(current) // the browser had stopped it in between
    windows = []
    let update: Promise<void> | undefined
    const { keys } = cache
    cache.keys = async () => {
      vi.stubGlobal('VERSION', newer.version)
      update ??= next.install()
      await new Promise((resolve) => setTimeout(resolve, 20))
      return keys()
    }
    await worker.get('', { mode: 'navigate' }) // cleans up
    await update
    offline()
    expect(await text(next.get('', { mode: 'navigate' }))).toBe('page 1')
    expect(await text(next.get(LESSON))).toBe(content === 'a newer version' ? 'lesson 3' : 'lesson 1')
  },
)

it('does not clean up while an update is being installed', async () => {
  await withSavedCourse()
  windows = ['old', 'new']
  const current = publish(second())
  const updated = await start(current)
  await updated.install()
  await updated.activate()
  windows = ['new']
  const kept = cache.kept.size
  held = new Promise(() => {}) // the update has the lock
  await updated.get('', { mode: 'navigate' })
  expect(cache.kept.size).toBe(kept)
  held = undefined
  await updated.get('', { mode: 'navigate' })
  expect(cache.kept.size).toBeLessThan(kept)
})

it('keeps the scripts of the old version while another tab is open', async () => {
  await withSavedCourse()
  windows = ['old']
  const next = await start(publish(second()))
  await next.install()
  windows = ['old', 'new']
  await next.activate()
  // Another tab opens, and is not listed while it loads.
  windows = ['old']
  await next.get('', { mode: 'navigate' })
  expect(await text(next.get('assets/app-1.js'))).toBe('app 1')
  windows = ['new']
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

it('keeps a study model for the other saved course when one is removed', async () => {
  const beat = '{"model":"heart"}'
  const manifest = publish({
    'index.html': 'page 1',
    'content/models/heart.json': '{}',
    'content/models/media/heart/low.glbz': 'light',
    'content/courses/a/labs/beat.json': beat,
    'content/courses/b/labs/beat.json': `${beat} `,
  })
  vi.stubGlobal('document', { baseURI: SCOPE })
  const { SavedCourses } = await import('../src/app/offline')
  const saved = await SavedCourses.open()
  await saved.save('a')
  expect(await saved.check('b')).toMatchObject({ saved: false, some: false })
  await saved.save('b')
  await saved.remove('a')
  expect(await saved.check('a')).toMatchObject({ saved: false, some: false })
  expect(await saved.check('b')).toMatchObject({ saved: true, missing: 0 })
  await saved.remove('b')
  expect([...cache.kept.keys()].join()).not.toContain('heart')
  expect(manifest.courses.a).toContain('content/models/heart.json')
})
