// Takes the pictures of the two study rooms that setup shows: node docs/design/reference/rooms.ts
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

const folder = join(import.meta.dirname, '../../../src/app/screens/onboarding')
const pictures: [file: string, query: string][] = [
  ['classroom', 'room=classroom&band=6-8'],
  ['study', 'room=study-nook'],
]

const server = await createServer({ server: { port: 0 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 480, height: 320 }, deviceScaleFactor: 1 })
for (const [file, query] of pictures) {
  await page.goto(`${server.resolvedUrls!.local[0]}browser/fixtures/room.html?${query}`)
  await page.waitForFunction(() => window.room)
  await page.addStyleTag({
    content: '#stage { position: fixed; inset: 0 } #overlay, #panel { display: none }',
  })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: join(folder, `${file}.jpg`), type: 'jpeg', quality: 80 })
}
await browser.close()
await server.close()
