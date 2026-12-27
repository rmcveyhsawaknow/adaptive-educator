import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, test } from './helpers'

let folder: string
let index: string

test.skip(({ viewport }) => viewport!.width < 800, 'Runs at the desktop size only')

test.beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), 'portable-'))
  const run = (command: string, ...options: string[]) =>
    execFileSync(command, options, { env: { ...process.env, DRAFTS: '1' }, stdio: 'pipe' })
  run('npx', 'vite', 'build', '--logLevel', 'error', '--bypass-lock', '--outDir', join(folder, 'site'))
  run('node', 'scripts/build-portable.ts', join(folder, 'site'), join(folder, 'made'))
  // Moved, with a space in the path, as on a drive.
  cpSync(join(folder, 'made'), join(folder, 'My drive'), { recursive: true })
  index = pathToFileURL(join(folder, 'My drive/index.html')).href
})
test.afterAll(() => rmSync(folder, { recursive: true }))

test('the portable edition opens from a folder, with 3D, pictures and formulas', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()))
  await page.goto(index)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Learn in a way that fits you')
  await expect(page.locator('.scene-layout')).toHaveAttribute('data-scene', 'ready')

  await page.goto(`${index}#course=sample-fractions&lesson=one-part`)
  const next = page.getByRole('button', { name: 'Next', exact: true })
  await next.click()
  const picture = page.locator('.lesson img')
  await expect
    .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0)
  await next.click()
  await expect(page.locator('.lesson .katex').first()).toBeVisible()

  await page.goto(`${index}#settings`)
  await expect(
    page.getByRole('link', { name: 'My data' }).or(page.getByRole('link', { name: 'Start' })),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Use it offline' })).toBeHidden()
  await page.getByRole('link', { name: 'Privacy' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your privacy')
  await expect(page.getByText('You opened this edition from a folder')).toBeVisible()
  await expect(page.getByText('This site is hosted on GitHub Pages')).toBeHidden()
  for (const name of ['three.txt', 'katex.txt', 'andika.txt', 'LICENSE', 'THIRD-PARTY-NOTICES.md'])
    expect(existsSync(join(folder, 'My drive/licenses', name)), name).toBe(true)
  expect(problems).toEqual([])
})
