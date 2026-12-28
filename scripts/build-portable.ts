// Builds the edition that runs from a folder or USB drive without a server: `npm run build:portable`.
// A page opened from a disk may not load script modules or read other files, so this makes one plain script and
// puts the content into files.js. It takes everything else from the normal build in dist/. See docs/offline.md.
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { extname, join, relative, resolve, sep } from 'node:path'
import { build } from 'vite'

const root = join(import.meta.dirname, '..')
/** The folders can be given as arguments, for tests. */
const from = resolve(root, process.argv[2] ?? 'dist')
const to = resolve(root, process.argv[3] ?? 'dist-portable')
const TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.glbz': 'application/octet-stream',
}

rmSync(to, { recursive: true, force: true })
await build({ root, mode: 'portable', logLevel: 'warn', build: { outDir: to, emptyOutDir: true } })

const page = readFileSync(join(to, 'index.html'), 'utf8')
const [script] = page.match(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/g) ?? []
const src = script?.match(/src="([^"]*)"/)?.[1]
if (!script || !src) throw new Error('The page of the portable build has no script')
writeFileSync(
  join(to, 'index.html'),
  page
    .replace(script, `<script defer src="./files.js"></script>\n    <script defer src="${src}"></script>`)
    // Files on a disk count as another site, and then this attribute blocks them.
    .replaceAll(' crossorigin', '')
    .replace(/\s*<link rel="manifest"[^>]*>/, ''),
)

// Copied with the other public files, but files.js has them.
rmSync(join(to, 'assets/models'), { recursive: true, force: true })

const files: Record<string, string> = {}
for (const entry of readdirSync(from, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const path = join(entry.parentPath, entry.name)
  const name = relative(from, path).split(sep).join('/')
  const type = TYPES[extname(name)]
  if (!/^(content|assets\/models)\//.test(name)) continue
  // The light copy of a study model has every part and view. The others would make the folder too large.
  if (/\/(medium|high)\.glbz$/.test(name)) continue
  if (name.endsWith('.json')) files[name] = readFileSync(path, 'utf8')
  else if (type) files[name] = `data:${type};base64,${readFileSync(path).toString('base64')}`
  else cpSync(path, join(to, name)) // sound plays from the disk
}
writeFileSync(join(to, 'files.js'), `window.portableFiles = ${JSON.stringify(files)}\n`)

// The privacy page has no script, so it only needs its styles.
const privacy = readFileSync(join(from, 'privacy.html'), 'utf8')
for (const [, style] of privacy.matchAll(/<link rel="stylesheet"[^>]*href="([^"]*)"/g))
  cpSync(join(from, style), join(to, style))
const siteOnly = /<p data-site-only>[\s\S]*?<\/p>/g
if (privacy.match(siteOnly)?.length !== 2)
  throw new Error('privacy.html has other paragraphs about the site now')
const about = [
  `<p>
        You opened this edition from a folder, so it asks no website for anything. Pages that someone else puts on
        this computer and opens from a folder may be able to read what this one saves.
      </p>`,
  `<p>
        No website is involved while someone uses this edition. The address where you downloaded it is hosted on
        GitHub Pages, and GitHub keeps a record of the internet address (IP address) of each visitor there.
      </p>`,
]
writeFileSync(
  join(to, 'privacy.html'),
  privacy.replaceAll(' crossorigin', '').replace(siteOnly, () => about.shift()!),
)
for (const name of ['LICENSE', 'LICENSE-CONTENT.md', 'THIRD-PARTY-NOTICES.md'])
  cpSync(join(root, name), join(to, 'licenses', name))
writeFileSync(
  join(to, 'READ ME.txt'),
  'Adaptive Educator, portable edition\r\n\r\nOpen index.html in Chrome, Edge or Firefox. It needs no internet connection.\r\n\r\nYour progress is saved by the browser on this computer, not in this folder. To take it to another computer,\r\nopen Settings, then My data, and save a progress file.\r\n',
)
