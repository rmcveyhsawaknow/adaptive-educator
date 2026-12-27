// Draws the pictures used by docs/design/art-direction.md: node docs/design/reference/render.ts
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { COLOR, SAFETY } from '../../../src/env/look/palette.ts'

const folder = join(import.meta.dirname, 'images')
const WIDE = { width: 960, height: 600 }
const PHONE = { width: 360, height: 480 }
const pictures: [file: string, query: string, size: typeof WIDE][] = [
  ...['nook', 'classroom', 'welding', 'woodshop', 'sciencelab', 'museum', 'tape'].map(
    (name): [string, string, typeof WIDE] => [name, `scene=${name}`, WIDE],
  ),
  ['classroom-shadows', 'scene=classroom&shadows', WIDE],
  ['phone-nook', 'scene=nook', PHONE],
  ['phone-welding', 'scene=welding', PHONE],
  ['phone-museum', 'scene=museum', PHONE],
]

const server = await createServer({ server: { port: 0 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
for (const [file, query, viewport] of pictures) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2 })
  await page.goto(`${server.resolvedUrls!.local[0]}docs/design/reference/?${query}`)
  await page.waitForSelector('body[data-cost]')
  await page.screenshot({ path: join(folder, `${file}.jpg`), type: 'jpeg', quality: 86 })
  console.log(file, await page.getAttribute('body', 'data-cost'))
  await page.close()
}
await browser.close()
await server.close()

const swatches = [...Object.entries(COLOR), ...Object.entries(SAFETY)].map(([name, value], i) => {
  const hex = `#${value.toString(16).padStart(6, '0')}`
  const [x, y] = [(i % 7) * 130 + 10, Math.floor(i / 7) * 96 + 10]
  return `<rect x="${x}" y="${y}" width="120" height="50" rx="6" fill="${hex}" stroke="#8886"/><text x="${x}" y="${y + 66}">${name}</text><text x="${x}" y="${y + 80}" fill="#5d6470">${hex}</text>`
})
const height = Math.ceil(swatches.length / 7) * 96 + 10
writeFileSync(
  join(folder, 'palette.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 ${height}" font-family="sans-serif" font-size="13" fill="#22262e"><rect width="920" height="${height}" fill="#fff"/>${swatches.join('')}</svg>\n`,
)
