// Renders each wireframe sheet to a PNG and fails if any frame's content is cut off.
// Usage, with Playwright available: node docs/design/wireframes/src/render.mjs [sheet-id ...]
import { createReadStream } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const { chromium } = createRequire(import.meta.url)('playwright')
const src = fileURLToPath(new URL('.', import.meta.url))
const only = process.argv.slice(2)
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }

// Browsers refuse module scripts from file: URLs, so serve the folder while rendering.
const server = createServer((request, response) => {
  const name = request.url === '/' ? '/index.html' : request.url
  if (!/^\/[\w-]+\.\w+$/.test(name)) return response.writeHead(404).end()
  createReadStream(join(src, name))
    .on('error', () => response.writeHead(404).end())
    .once('open', () => response.setHeader('Content-Type', types[extname(name)] ?? 'text/plain'))
    .pipe(response)
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 2600, height: 900 }, deviceScaleFactor: 2 })
await page.goto(`http://127.0.0.1:${server.address().port}/`)
await page.waitForSelector('.sheet')

const cutOff = await page.$$eval('.frame', (frames) =>
  frames
    .filter((f) =>
      [f, ...f.querySelectorAll('.body, .tile, .btn')].some(
        (e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1,
      ),
    )
    .map((f) => `${f.closest('.sheet').id}: ${f.previousElementSibling.querySelector('b').textContent}`),
)

for (const sheet of await page.$$('.sheet')) {
  const id = await sheet.getAttribute('id')
  if (only.length && !only.includes(id)) continue
  await sheet.screenshot({ path: join(src, '..', `${id}.png`) })
}
await browser.close()
server.close()
if (cutOff.length) {
  console.error(`Content is cut off in:\n${cutOff.join('\n')}`)
  process.exitCode = 1
}
