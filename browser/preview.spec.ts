import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { preview, type PreviewServer } from 'vite'
import { expect, test } from './helpers'

let folder: string
let server: PreviewServer
let address: string

test.skip(({ viewport }) => viewport!.width < 800, 'Runs at the desktop size only')

test.beforeAll(async () => {
  folder = mkdtempSync(join(tmpdir(), 'release-preview-'))
  execFileSync(
    'npx',
    ['vite', 'build', '--mode', 'preview', '--logLevel', 'error', '--bypass-lock', '--outDir', folder],
    { env: { ...process.env, VITE_REVISION: 'abc12345' }, stdio: 'pipe' },
  )
  server = await preview({ configFile: false, build: { outDir: folder }, preview: { port: 0 } })
  address = server.resolvedUrls!.local[0]
})
test.afterAll(async () => {
  await server?.close()
  rmSync(folder, { recursive: true, force: true })
})

test('the preview of a release says so and keeps its own progress', async ({ page }) => {
  await page.goto(address)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Learn in a way that fits you')
  const notice = page.locator('.app-notices')
  await expect(notice).toContainText('preview of the next release (abc12345)')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')
  // The live site is on the same address, so its progress would be in the database "adaptive-educator".
  const names = await page.evaluate(async () => (await indexedDB.databases()).map(({ name }) => name))
  expect(names).toEqual(['adaptive-educator-preview'])
  // Without a service worker a tester never sees the preview before this one.
  expect(existsSync(join(folder, 'sw.js'))).toBe(false)
  await notice.getByRole('button', { name: 'Hide' }).click()
  await expect(notice).toBeEmpty()
})
