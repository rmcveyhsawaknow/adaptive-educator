// What the service worker and the app agree on: which files there are, and how they are kept on the device.
// Learner data is not here. It is in IndexedDB, which nothing in this folder touches.

/** Written into the build as offline.json by scripts/offline.ts. Paths are relative to the app's folder. */
export interface OfflineManifest {
  version: string
  /** The start of each file's SHA-256, and its size in bytes. */
  files: Record<string, [hash: string, bytes: number]>
  /** What every screen needs. Kept from the first visit. */
  core: string[]
  /** Models, museum wings, journeys and the facts about each state. Kept once seen, and with the first saved course. */
  places: string[]
  /** The files of each course, by its id. */
  courses: Record<string, string[]>
}

export const MANIFEST = 'offline.json'

/** The folder is part of the name, because other apps can live on the same site and share its caches. */
export const cacheName = (scope: string) => `adaptive-educator ${scope}`

/** The hash is part of the address, so an old copy is never taken for a new one. */
export const keyOf = (scope: string, file: string, version: string) => `${scope}${file}?v=${version}`

export const manifestKeyOf = (scope: string, version: string) => keyOf(scope, MANIFEST, version)

/** The list of a version that is still being downloaded, so its files are not taken for old ones. */
export const pendingKeyOf = (scope: string) => `${scope}pending-version`

/** Kept in the cache for each course the learner saved, so an update knows to fetch it again. */
export const markOf = (scope: string, course: string) => `${scope}saved-course/${course}`

export function fileKey(scope: string, { files }: OfflineManifest, file: string): string {
  return keyOf(scope, file, files[file][0])
}

export const filesOf = ({ places, courses }: OfflineManifest, course: string): string[] => [
  ...places,
  ...(courses[course] ?? []),
]

export async function hashOf(bytes: ArrayBuffer): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return Array.from(digest.subarray(0, 8), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** The site has another version of a file than this version of the app expects. */
export class ChangedFileError extends Error {}

/** Set by the worker on its answer when the site has a newer file than this version of the app expects. */
export const CHANGED_STATUS = 409

/** Keeps a file as plain bytes. A stored redirect could not open a page, and the bytes are unpacked already. */
export async function keep(cache: Cache, key: string, response: Response, bytes: ArrayBuffer) {
  const headers = new Headers(response.headers)
  headers.delete('content-encoding')
  headers.set('content-length', String(bytes.byteLength))
  await cache.put(key, new Response(bytes, { headers }))
}

export const isFull = (error: unknown) =>
  error instanceof DOMException && error.name === 'QuotaExceededError'

/**
 * Downloads files that are not kept yet, a few at a time. Rejects at the first one that fails.
 * `onKept` gets the size of each file that had to be downloaded.
 */
export async function keepFiles(
  cache: Cache,
  scope: string,
  manifest: OfflineManifest,
  files: Iterable<string>,
  onKept: (bytes: number) => void = () => {},
): Promise<void> {
  const waiting = [...new Set(files)]
  const work = async () => {
    for (let file = waiting.shift(); file !== undefined; file = waiting.shift()) {
      const [hash, size] = manifest.files[file]
      const key = keyOf(scope, file, hash)
      if (!(await cache.match(key))) {
        const response = await fetch(scope + file, { cache: 'no-cache' })
        // The worker of an older page answers this way instead of handing out a newer file.
        if (response.status === CHANGED_STATUS) throw new ChangedFileError(file)
        if (!response.ok) throw new Error(`${file} answered ${response.status}`)
        const bytes = await response.arrayBuffer()
        if ((await hashOf(bytes)) !== hash) throw new ChangedFileError(file)
        await keep(cache, key, response, bytes)
        onKept(size)
      }
    }
  }
  try {
    await Promise.all(Array.from({ length: 6 }, work))
  } finally {
    waiting.length = 0 // after a failure, the others stop too
  }
}
