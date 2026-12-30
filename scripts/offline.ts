// Lists the files of a finished build and adds the service worker, so the app works offline. See docs/offline.md.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { build, type Plugin } from 'vite'
import { MANIFEST, type OfflineManifest } from '../src/offline/files.ts'

/** Older font formats that no browser with service workers asks for, and the texts of the licenses. */
const LEFT_OUT = /\.(ttf|woff)$|^licenses\//

/** Every file by its path with forward slashes, sorted into what is kept when. */
export function listFiles(files: ReadonlyMap<string, Buffer>): OfflineManifest {
  const manifest: OfflineManifest = { version: '', files: {}, core: [], places: [], courses: {} }
  for (const [file, bytes] of [...files].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (LEFT_OUT.test(file) || file === MANIFEST || file === 'sw.js') continue
    const hash = createHash('sha256').update(bytes).digest('hex')
    manifest.files[file] = [hash.slice(0, 16), bytes.length]
    const course = /^content\/courses\/([^/]+)\//.exec(file)?.[1]
    if (course) (manifest.courses[course] ??= []).push(file)
    // Hundreds of small pictures. Each is kept once seen, and those of a saved course with it.
    else if (file.startsWith('lab-pictures/')) continue
    // Study models are large. Each is kept once seen, and the light copy with a saved course that shows it.
    else if (file.startsWith('content/models/')) continue
    else if (/^(assets\/models\/|content\/((wings|journeys)\/|(states|alignment)\.json$))/.test(file))
      manifest.places.push(file)
    else manifest.core.push(file)
  }
  for (const [course, list] of Object.entries(manifest.courses)) {
    const texts = list.filter((file) => file.endsWith('.json')).map((file) => files.get(file)!.toString())
    const models = new Set(
      texts.flatMap((text) => [...text.matchAll(/"model":\s*"([^"]+)"/g)].map(([, id]) => id)),
    )
    for (const model of models)
      list.push(
        ...Object.keys(manifest.files).filter(
          (file) =>
            file === `content/models/${model}.json` ||
            (file.startsWith(`content/models/media/${model}/`) && !/(medium|high)\.glbz$/.test(file)),
        ),
      )
    list.push(...Object.keys(manifest.files).filter((file) => file.startsWith(`lab-pictures/${course}/`)))
    manifest.courses[course] = [...new Set(list)]
  }
  manifest.version = createHash('sha256').update(JSON.stringify(manifest)).digest('hex').slice(0, 16)
  return manifest
}

/** Writes offline.json and sw.js into a finished build. */
export async function addOffline(folder: string): Promise<void> {
  const files = new Map(
    readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))
      .map((path) => [relative(folder, path).split(sep).join('/'), readFileSync(path)]),
  )
  const manifest = listFiles(files)
  const result = await build({
    configFile: false,
    logLevel: 'warn',
    publicDir: false,
    define: { VERSION: JSON.stringify(manifest.version) },
    build: {
      write: false,
      lib: {
        entry: join(import.meta.dirname, '../src/offline/worker.ts'),
        formats: ['iife'],
        name: 'worker',
      },
    },
  })
  const [{ output }] = Array.isArray(result) ? result : [result as { output: never }]
  const [{ code }] = output as { code: string }[]
  writeFileSync(join(folder, MANIFEST), JSON.stringify(manifest))
  writeFileSync(join(folder, 'sw.js'), code)
}

export function offline(): Plugin {
  let folder: string
  return {
    name: 'offline',
    apply: 'build',
    configResolved: ({ root, build }) => void (folder = resolve(root, build.outDir)),
    // Runs last, when public files and content are in the folder too.
    closeBundle: {
      order: 'post',
      sequential: true,
      async handler() {
        // Also called after a build that failed.
        if (existsSync(join(folder, 'index.html'))) await addOffline(folder)
      },
    },
  }
}
