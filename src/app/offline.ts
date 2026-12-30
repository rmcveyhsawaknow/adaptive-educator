// Keeps the app and saved courses on the device, so they work without a connection. See docs/offline.md.
import {
  cacheName,
  fileKey,
  filesOf,
  keepFiles,
  MANIFEST,
  manifestKeyOf,
  markOf,
  type OfflineManifest,
} from '../offline/files.ts'

const scope = () => new URL('./', document.baseURI).href.replace(/[?#].*$/, '')

/** The portable edition is on the device already. */
export const isPortable = import.meta.env.MODE === 'portable'

/**
 * The next release, for testing before it is published (docs/release.md). It shares its address with the live site,
 * so it keeps its own progress. Nothing of it stays on the device, so a tester always sees the newest one.
 */
export const isPreview = import.meta.env.MODE === 'preview'

/** Browsers allow it on https and localhost only. The development server has no list of files. */
export const canWorkOffline = () =>
  import.meta.env.PROD && !isPortable && !isPreview && 'serviceWorker' in navigator && 'caches' in window

/** The portable edition as one file, which only the published site has. Undefined elsewhere and offline. */
export async function portableDownload(): Promise<{ href: string; bytes: number } | undefined> {
  const href = './adaptive-educator-portable.zip'
  const response = await fetch(href, { method: 'HEAD' }).catch(() => undefined)
  const bytes = Number(response?.headers.get('content-length'))
  return response?.ok && bytes > 0 ? { href, bytes } : undefined
}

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
    const offer = () => {
      if (!registration.waiting || !serviceWorker.controller) return
      onReady(() => {
        // Asked now, because an even newer version may have taken its place.
        updating = !!registration.waiting
        registration.waiting?.postMessage('update')
      })
    }
    const watch = () => {
      const worker = registration.installing
      worker?.addEventListener('statechange', () => worker.state === 'installed' && offer())
    }
    offer()
    watch()
    registration.addEventListener('updatefound', watch)
    // Browsers check for a new version by themselves, but some wait up to a day.
    if (registration.active) registration.update().catch(() => {}) // offline
  } catch (error) {
    // Blocked by the browser or the school. The app works as before, with a connection.
    console.warn('The app will not work offline.', error)
  }
}

export interface OfflineCourse {
  /** The learner saved it. Files can still be missing, for example after an update without enough space. */
  saved: boolean
  /** What is still to download, in bytes, with parts of the app itself that are missing. */
  missing: number
  /** Some of its own files are here. Opening a lesson is enough for that. */
  some: boolean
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
    const { core, files, courses } = this.#manifest
    // One question for the whole list is much quicker than one for each file.
    const kept = new Set((await this.#cache.keys()).map(({ url }) => url))
    const isKept = (file: string) => kept.has(fileKey(this.#scope, this.#manifest, file))
    const own = (courses[course] ?? []).filter((file) => file.startsWith(`content/courses/${course}/`))
    const all = new Set([...core, ...filesOf(this.#manifest, course)])
    return {
      saved: kept.has(markOf(this.#scope, course)),
      missing: [...all].reduce((sum, file) => sum + (isKept(file) ? 0 : files[file][1]), 0),
      // A study model can be here because of another course.
      some: own.some(isKept),
    }
  }

  /** Downloads everything the course needs. `onKept` gets the bytes of each file that was downloaded. */
  async save(course: string, onKept?: (bytes: number) => void): Promise<void> {
    // Asks the browser not to clear this site when the device runs low on space. It may say no.
    void navigator.storage?.persist?.().catch(() => false)
    const files = [...this.#manifest.core, ...filesOf(this.#manifest, course)]
    await keepFiles(this.#cache, this.#scope, this.#manifest, files, onKept)
    const list = new Response(JSON.stringify(this.#manifest))
    await this.#cache.put(manifestKeyOf(this.#scope, this.#manifest.version), list)
    await this.#cache.put(markOf(this.#scope, course), new Response(''))
  }

  /** Removes the files of the course. What the learner did there is not touched. */
  async remove(course: string): Promise<void> {
    await this.#cache.delete(markOf(this.#scope, course))
    const { courses } = this.#manifest
    const kept = new Set((await this.#cache.keys()).map(({ url }) => url))
    // Courses can share a study model.
    const needed = new Set(
      Object.keys(courses)
        .filter((other) => kept.has(markOf(this.#scope, other)))
        .flatMap((other) => courses[other]),
    )
    for (const file of courses[course] ?? [])
      if (!needed.has(file)) await this.#cache.delete(fileKey(this.#scope, this.#manifest, file))
  }
}
