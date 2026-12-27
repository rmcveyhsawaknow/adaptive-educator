// Keeps the app and saved courses on the device, so they work without a connection. See docs/offline.md.
import {
  cacheName,
  fileKey,
  filesOf,
  keepFiles,
  MANIFEST,
  markOf,
  type OfflineManifest,
} from '../offline/files.ts'

const scope = () => new URL('./', document.baseURI).href.replace(/[?#].*$/, '')

/** Browsers allow it on https and localhost only. The development server has no list of files. */
export const canWorkOffline = () =>
  import.meta.env.PROD && 'serviceWorker' in navigator && 'caches' in window

export interface UpdateEvents {
  /** A new version is on the device. It is used once `update` is called, or when every tab has closed. */
  onReady: (update: () => void) => void
  /** Another tab changed to the new version. */
  onReplaced: () => void
}

/** Starts the service worker. Resolves once the browser has accepted it, and never rejects. */
export async function startOffline({ onReady, onReplaced }: UpdateEvents): Promise<void> {
  if (!canWorkOffline()) return
  const { serviceWorker } = navigator
  let updating = false
  // The first worker of all also takes over the page, and then nothing was replaced.
  let hadWorker = !!serviceWorker.controller
  serviceWorker.addEventListener('controllerchange', () => {
    if (updating) location.reload()
    else if (hadWorker) onReplaced()
    hadWorker = true
  })
  try {
    const registration = await serviceWorker.register(`${scope()}sw.js`)
    const offer = (worker: ServiceWorker | null) => {
      if (!worker || !serviceWorker.controller) return
      onReady(() => {
        updating = true
        worker.postMessage('update')
      })
    }
    offer(registration.waiting)
    // Browsers check for a new version by themselves, but some wait up to a day.
    if (registration.active) registration.update().catch(() => {}) // offline
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing
      worker?.addEventListener('statechange', () => worker.state === 'installed' && offer(worker))
    })
  } catch (error) {
    // Blocked by the browser or the school. The app works as before, with a connection.
    console.warn('The app will not work offline.', error)
  }
}

export interface OfflineCourse {
  /** `part` when some files are missing, for example after an update without enough space. */
  state: 'none' | 'part' | 'saved'
  /** What is still to download, in bytes. */
  missing: number
}

/** The courses kept on this device. */
export class SavedCourses {
  readonly #scope = scope()
  readonly #cache: Cache
  readonly #manifest: OfflineManifest

  private constructor(cache: Cache, manifest: OfflineManifest) {
    this.#cache = cache
    this.#manifest = manifest
  }

  static async open(): Promise<SavedCourses> {
    const [cache, response] = await Promise.all([
      caches.open(cacheName(scope())),
      fetch(scope() + MANIFEST),
    ])
    if (!response.ok) throw new Error(`${MANIFEST} answered ${response.status}`)
    return new SavedCourses(cache, (await response.json()) as OfflineManifest)
  }

  async check(course: string): Promise<OfflineCourse> {
    const { files } = this.#manifest
    const kept = await Promise.all(
      filesOf(this.#manifest, course).map(async (file) => ({
        bytes: files[file][1],
        here: !!(await this.#cache.match(fileKey(this.#scope, this.#manifest, file))),
      })),
    )
    const missing = kept.reduce((sum, { bytes, here }) => sum + (here ? 0 : bytes), 0)
    const marked = !!(await this.#cache.match(markOf(this.#scope, course)))
    return { state: !marked ? 'none' : missing > 0 ? 'part' : 'saved', missing }
  }

  /** Downloads everything the course needs. `onKept` gets the bytes of each file as it arrives. */
  async save(course: string, onKept?: (bytes: number) => void): Promise<void> {
    // Asks the browser not to clear this site when the device runs low on space. It may say no.
    void navigator.storage?.persist?.().catch(() => false)
    const { core } = this.#manifest
    const files = [...core, ...filesOf(this.#manifest, course)]
    await keepFiles(this.#cache, this.#scope, this.#manifest, files, onKept)
    await this.#cache.put(markOf(this.#scope, course), new Response(''))
  }

  /** Removes the files of the course. What the learner did there is not touched. */
  async remove(course: string): Promise<void> {
    await this.#cache.delete(markOf(this.#scope, course))
    for (const file of this.#manifest.courses[course] ?? [])
      await this.#cache.delete(fileKey(this.#scope, this.#manifest, file))
  }
}
