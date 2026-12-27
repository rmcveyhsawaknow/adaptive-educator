// The service worker. It answers from the files kept on the device, so the app works without a connection.
// scripts/offline.ts bundles it into the build as sw.js. A new version is downloaded in full beside the old one
// and waits until the learner presses Update, so the files of two versions never mix.
import {
  cacheName,
  fileKey,
  filesOf,
  hashOf,
  keepFiles,
  keyOf,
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
  respondWith(response: Promise<Response>): void
}
interface WorkerScope {
  registration: { scope: string }
  clients: { claim(): Promise<void> }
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
const manifestKey = keyOf(scope, MANIFEST, VERSION)

let loaded: Promise<OfflineManifest | undefined> | undefined
/** Undefined when the browser has cleared the cache. Everything then comes from the network again. */
function readManifest() {
  loaded ??= openCache()
    .then((cache) => cache.match(manifestKey))
    .then((response) => response?.json() as Promise<OfflineManifest> | undefined)
  loaded.catch(() => (loaded = undefined))
  return loaded
}

async function install() {
  const cache = await openCache()
  const response = await fetch(scope + MANIFEST, { cache: 'no-cache' })
  const manifest = (await response.clone().json()) as OfflineManifest
  // The site is being updated right now. The browser tries again on a later visit.
  if (manifest.version !== VERSION) throw new Error('The files belong to another version.')
  await keepFiles(cache, scope, manifest, manifest.core)
  // Anything else that was on the device is fetched again where it changed, so it still works offline.
  const kept = new Set(
    (await cache.keys()).map(({ url }) => url.slice(scope.length).replace(/\?v=.*$/, '')),
  )
  const more = Object.keys(manifest.files).filter((file) => kept.has(file))
  for (const course of Object.keys(manifest.courses))
    if (await cache.match(markOf(scope, course))) more.push(...filesOf(manifest, course))
  await keepFiles(cache, scope, manifest, more).catch((error: unknown) => {
    // The app itself is complete, so a course that failed must not hold back the update.
    console.warn('Some saved courses are not complete.', error)
  })
  await cache.put(manifestKey, response)
}

/** Removes the files of older versions. */
async function activate() {
  const [cache, manifest] = await Promise.all([openCache(), readManifest()])
  if (manifest) {
    const wanted = new Set([
      manifestKey,
      ...Object.keys(manifest.files).map((file) => fileKey(scope, manifest, file)),
      ...Object.keys(manifest.courses).map((course) => markOf(scope, course)),
    ])
    for (const request of await cache.keys()) if (!wanted.has(request.url)) await cache.delete(request)
  }
  await worker.clients.claim()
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
  const manifest = await readManifest().catch(() => undefined)
  if (!manifest) return fetch(request)
  const cache = await openCache()
  if (file === MANIFEST) return (await cache.match(manifestKey)) ?? fetch(request)
  if (!Object.hasOwn(manifest.files, file)) return fetch(request)
  const key = fileKey(scope, manifest, file)
  const range = request.headers.get('range')
  const kept = await cache.match(key)
  if (kept) return range ? piece(kept, range) : kept
  const response = await fetch(request)
  if (response.status === 200) {
    const copy = response.clone()
    event.waitUntil(
      (async () => {
        // After an update of the site, this can be a newer file than this version of the app expects.
        if ((await hashOf(await copy.clone().arrayBuffer())) === manifest.files[file][0])
          await cache.put(key, copy)
      })().catch(() => {}), // a full disk must not break the page
    )
  }
  return response
}

worker.addEventListener('install', (event) => event.waitUntil(install()))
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
