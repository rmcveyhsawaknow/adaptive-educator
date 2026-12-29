// The service worker. It answers from the files kept on the device, so the app works without a connection.
// scripts/offline.ts bundles it into the build as sw.js. A new version is downloaded in full beside the old one
// and waits until the learner presses Update now, or until every tab has closed.
import {
  cacheName,
  CHANGED_STATUS,
  fileKey,
  filesOf,
  hashOf,
  isFull,
  keep,
  keepFiles,
  manifestKeyOf,
  pendingKeyOf,
  MANIFEST,
  markOf,
  type OfflineManifest,
} from './files.ts'

/** The parts of the worker's global scope used here. TypeScript cannot load its types beside those of a page. */
interface ExtendableEvent extends Event {
  waitUntil(work: Promise<unknown>): void
}
interface FetchEvent extends ExtendableEvent {
  request: Request
  /** The window that this request opens a page in. */
  resultingClientId?: string
  respondWith(response: Promise<Response>): void
}
interface WorkerScope {
  registration: {
    scope: string
    installing: object | null
    waiting: object | null
    update(): Promise<unknown>
  }
  clients: {
    claim(): Promise<void>
    matchAll(options: { type: 'window'; includeUncontrolled: boolean }): Promise<readonly { id: string }[]>
  }
  skipWaiting(): Promise<void>
  addEventListener(type: 'install' | 'activate', listener: (event: ExtendableEvent) => void): void
  addEventListener(type: 'fetch', listener: (event: FetchEvent) => void): void
  addEventListener(type: 'message', listener: (event: MessageEvent) => void): void
}

/** Filled in by the build. A new value makes the browser install this worker again. */
declare const VERSION: string
const worker = globalThis as unknown as WorkerScope
const { scope } = worker.registration
const openCache = () => caches.open(cacheName(scope))
const manifestKey = manifestKeyOf(scope, VERSION)

let loaded: Promise<OfflineManifest | undefined> | undefined
/** Undefined when the kept files are gone. */
async function readManifest() {
  loaded ??= openCache()
    .then((cache) => cache.match(manifestKey))
    .then((response) => response?.json() as Promise<OfflineManifest> | undefined)
  const manifest = await loaded.catch(() => undefined)
  if (!manifest) loaded = undefined
  return manifest
}

/** Keeps the app itself, and the list of files once that is complete. */
async function keepApp(isNew = false) {
  const cache = await openCache()
  const response = await fetch(scope + MANIFEST, { cache: 'no-cache' })
  const manifest = (await response.clone().json()) as OfflineManifest
  // The site is being updated right now. The browser tries again on a later visit.
  if (manifest.version !== VERSION) throw new Error('The files belong to another version.')
  if (isNew) await cache.put(pendingKeyOf(scope), response.clone())
  await keepFiles(cache, scope, manifest, manifest.core)
  await cache.put(manifestKey, response)
  return { cache, manifest }
}

/** Held while files are added for a new version and while old ones are removed, so neither meets the other. */
const lock = cacheName(scope)

async function install() {
  const { cache, manifest } = await keepApp(true)
  // Anything else that was on the device is fetched again where it changed, so it still works offline. If the
  // connection drops, this rejects. The old version stays with its complete files, and the browser tries again.
  const kept = new Set(
    (await cache.keys()).map(({ url }) => url.slice(scope.length).replace(/\?v=.*$/, '')),
  )
  const seen = Object.keys(manifest.files).filter((file) => kept.has(file))
  const saved: string[][] = []
  for (const course of Object.keys(manifest.courses))
    if (await cache.match(markOf(scope, course))) saved.push(filesOf(manifest, course))
  for (const files of [...saved, seen])
    try {
      await keepFiles(cache, scope, manifest, files)
    } catch (error) {
      // A full device must not hold back the app forever. The learner sees which course is not complete.
      if (!isFull(error)) throw error
      console.warn('There is no space for all saved courses.', error)
    }
}

let cleaned = false
/** Removes the files of older versions once no other tab can still ask for them. `own` is the window opening now. */
async function clean(own?: string) {
  const [cache, manifest, windows] = await Promise.all([
    openCache(),
    readManifest(),
    worker.clients.matchAll({ type: 'window', includeUncontrolled: true }),
  ])
  if (
    cleaned ||
    !manifest ||
    // The window that opens now may be listed already, or not yet.
    (own ? windows.some(({ id }) => id !== own) : windows.length > 1) ||
    worker.registration.installing ||
    worker.registration.waiting
  )
    return
  cleaned = true
  const pending = (await (await cache.match(pendingKeyOf(scope)))?.json()) as OfflineManifest | undefined
  // An update that broke off goes on from the files it already has.
  const lists = pending && pending.version !== VERSION ? [manifest, pending] : [manifest]
  const wanted = new Set([
    manifestKey,
    ...(lists.length > 1 ? [pendingKeyOf(scope), manifestKeyOf(scope, pending!.version)] : []),
    ...lists.flatMap((list) => Object.keys(list.files).map((file) => fileKey(scope, list, file))),
    ...Object.keys(manifest.courses).map((course) => markOf(scope, course)),
  ])
  for (const request of await cache.keys()) if (!wanted.has(request.url)) await cache.delete(request)
}

/** Cleans up, unless a new version is being installed. The next visit tries again. */
const tidy = (own?: string) =>
  navigator.locks.request(lock, { ifAvailable: true }, async (held) => {
    if (held) await clean(own)
  })

async function activate() {
  await worker.clients.claim()
  await tidy()
}

let repairing: Promise<unknown> | undefined
/** Another app on the same site, or the browser, can remove the kept files. This brings the app's own back. */
function repair() {
  repairing ??= keepApp()
    .catch(() => worker.registration.update()) // the site has moved on to a newer version, or is out of reach
    .catch(() => {})
    .finally(() => (repairing = undefined))
  return repairing
}

/** Sound and video are asked for in pieces, and Safari plays nothing without them. */
async function piece(response: Response, range: string): Promise<Response> {
  const [, first, last] = /^bytes=(\d+)-(\d*)$/.exec(range) ?? []
  if (first === undefined) return response
  const bytes = await response.arrayBuffer()
  const start = Number(first)
  const end = Math.min(last ? Number(last) : Infinity, bytes.byteLength - 1)
  if (start > end)
    return new Response(null, { status: 416, headers: { 'content-range': `bytes */${bytes.byteLength}` } })
  const headers = new Headers(response.headers)
  headers.set('content-range', `bytes ${start}-${end}/${bytes.byteLength}`)
  headers.set('content-length', String(end - start + 1))
  return new Response(bytes.slice(start, end + 1), { status: 206, headers })
}

async function answer(event: FetchEvent, file: string): Promise<Response> {
  const { request } = event
  const url = scope + file
  const manifest = await readManifest()
  if (!manifest) {
    if (request.mode === 'navigate') event.waitUntil(repair())
    return fetch(request)
  }
  const cache = await openCache()
  if (file === MANIFEST) return (await cache.match(manifestKey)) ?? fetch(request)
  if (!Object.hasOwn(manifest.files, file)) {
    // A tab that still runs the version before this one can ask for its scripts.
    const older = await cache.match(url, { ignoreSearch: true })
    return older ?? fetch(request)
  }
  const key = fileKey(scope, manifest, file)
  const range = request.headers.get('range')
  const kept = await cache.match(key)
  if (request.mode === 'navigate') event.waitUntil(kept ? tidy(event.resultingClientId) : repair())
  if (kept) return range ? piece(kept, range) : kept
  let response = await fetch(request)
  if (response.status !== 200) return response
  const hash = manifest.files[file][0]
  let bytes = await response.clone().arrayBuffer()
  if ((await hashOf(bytes)) !== hash) {
    // The browser may have handed out an old copy of its own.
    response = await fetch(url, { cache: 'no-cache' })
    if (response.status !== 200) return response
    bytes = await response.clone().arrayBuffer()
  }
  if ((await hashOf(bytes)) !== hash) {
    // A newer page brings its own newer scripts, and without a page nobody could update.
    if (request.mode === 'navigate') return response
    // The site was updated. Its newer files could break this version, so the learner is asked to update.
    event.waitUntil(worker.registration.update().catch(() => {}))
    return new Response(null, { status: CHANGED_STATUS })
  }
  event.waitUntil(keep(cache, key, response, bytes).catch(() => {})) // a full device must not break the page
  return response
}

worker.addEventListener('install', (event) => event.waitUntil(navigator.locks.request(lock, install)))
worker.addEventListener('activate', (event) => event.waitUntil(activate()))
worker.addEventListener('message', ({ data }) => {
  if (data === 'update') void worker.skipWaiting()
})
worker.addEventListener('fetch', (event) => {
  const { method, url } = event.request
  const address = url.replace(/[?#].*$/, '')
  if (method !== 'GET' || !address.startsWith(scope)) return
  event.respondWith(answer(event, decodeURI(address.slice(scope.length)) || 'index.html'))
})
