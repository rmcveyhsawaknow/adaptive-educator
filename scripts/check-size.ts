// Fails when the production build is heavier than scripts/build-budgets.json allows. Run it after a build with
// `npm run check:size`. The reasons for each limit are in docs/quality/performance.md.
import { readdirSync, readFileSync } from 'node:fs'
import { basename, extname, join, posix, relative, sep } from 'node:path'
import { gzipSync } from 'node:zlib'
import budgets from './build-budgets.json' with { type: 'json' }

export type Budgets = typeof budgets
export interface Line {
  what: string
  kilobytes: number
  limit: number
}

/** The built files by path, with "/" between folders. */
export type Build = ReadonlyMap<string, Buffer>

const KINDS: Record<string, 'font' | 'image' | 'audio'> = {
  '.woff2': 'font',
  '.png': 'image',
  '.jpg': 'image',
  '.webp': 'image',
  '.avif': 'image',
  '.svg': 'image',
  '.mp3': 'audio',
  '.ogg': 'audio',
  '.m4a': 'audio',
}

const isThree = (file: string) => /^three-/.test(basename(file))
/** KaTeX, which draws formulas. */
const isMath = (file: string) => /^katex-.*\.js$/.test(basename(file))

/** What GitHub Pages sends for a text file, which it compresses with gzip. */
const compressed = (build: Build, file: string) => gzipSync(build.get(file)!).length / 1024

/** The files a page or script loads at once. Files behind `import()` are left out. */
export function loadedWith(build: Build, file: string): string[] {
  const text = build.get(file)!.toString()
  const found =
    extname(file) === '.html'
      ? [...text.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+\.(?:js|css))"/g)]
      : [...text.matchAll(/\b(?:import|export)\s*(?:[\w$*{}\s,]+?from\s*)?["']([^"']+\.js)["']/g)]
  return found.map(([, path]) => posix.join(posix.dirname(file), path)).filter((path) => build.has(path))
}

function closure(build: Build, file: string, seen = new Set<string>()): Set<string> {
  if (seen.has(file)) return seen
  seen.add(file)
  if (['.html', '.js'].includes(extname(file))) {
    for (const next of loadedWith(build, file)) closure(build, next, seen)
  }
  return seen
}

export function measureBuild(build: Build, limits: Budgets): { lines: Line[]; problems: string[] } {
  const lines: Line[] = []
  const problems: string[] = []
  const add = (what: string, kilobytes: number, limit: number) => lines.push({ what, kilobytes, limit })
  const sum = (files: Iterable<string>) =>
    [...files].reduce((total, file) => total + compressed(build, file), 0)

  const first = closure(build, 'index.html')
  for (const file of first) if (isThree(file)) problems.push(`three.js is part of the first load (${file})`)
  for (const file of first) if (isMath(file)) problems.push(`KaTeX is part of the first load (${file})`)
  add('first load', sum(first), limits.firstLoad)

  for (const [file, bytes] of build) {
    const kind = KINDS[extname(file).toLowerCase()]
    if (kind) add(file, bytes.length / 1024, limits[kind])
    else if (extname(file) === '.html' && file !== 'index.html')
      add(file, sum(closure(build, file)), limits.firstLoad)
    else if (['.js', '.css'].includes(extname(file)) && !first.has(file)) {
      if (isThree(file)) add(file, compressed(build, file), limits.three)
      else if (isMath(file)) add(file, compressed(build, file), limits.math)
      // A part is what opening one route or room downloads, on top of what is already there.
      else
        add(file, sum([...closure(build, file)].filter((f) => !first.has(f) && !isThree(f))), limits.part)
    }
  }
  for (const { what, kilobytes, limit } of lines) {
    if (kilobytes > limit)
      problems.push(`${what} is ${kilobytes.toFixed(1)} KB, and the limit is ${limit} KB`)
  }
  return { lines, problems }
}

if (import.meta.main) {
  const dist = join(import.meta.dirname, '../dist')
  const build: Build = new Map(
    readdirSync(dist, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))
      .map((path) => [relative(dist, path).split(sep).join('/'), readFileSync(path)]),
  )
  const { lines, problems } = measureBuild(build, budgets)
  console.table(
    Object.fromEntries(
      lines.map(({ what, kilobytes, limit }) => [what, { KB: Number(kilobytes.toFixed(1)), limit }]),
    ),
  )
  if (problems.length > 0) {
    console.error(`${problems.join('\n')}\n\nSee docs/quality/performance.md.`)
    process.exit(1)
  }
  console.log('The build is within its size budgets.')
}
