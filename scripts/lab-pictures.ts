// Takes the pictures of labs for the Labs page: npm run labs:pictures -- [--missing] [course or course.lab ...]
// Each shows the room as the lab opens, taken from the running app, and is saved as
// public/lab-pictures/<course>/<lab>.webp. Take one again after a change of its lab, its model or its room.
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { chromium } from '@playwright/test'
import sharp from 'sharp'
import { createServer } from 'vite'
import type { ContentIndex } from '../src/schema/content-index.ts'
import { LAB_PICTURES } from './content-files.ts'

const AT_ONCE = 3
const SIZE = { width: 480, height: 300 }

const options = process.argv.slice(2)
const missing = options.includes('--missing')
const wanted = options.filter((option) => !option.startsWith('--'))
const fileOf = (key: string) => join(LAB_PICTURES, `${key.replace('.', '/')}.webp`)

const server = await createServer({ server: { port: 0, hmr: false }, logLevel: 'error' })
await server.listen()
const url = server.resolvedUrls!.local[0]!
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const failed: string[] = []
try {
  const index = (await (await fetch(`${url}content/index.json`)).json()) as ContentIndex
  const labs = index.courses.flatMap(({ id, activities }) =>
    activities.filter(({ type }) => type === 'lab').map((lab) => ({ course: id, ...lab })),
  )
  const keys = new Set(labs.map(({ course, id }) => `${course}.${id}`))
  const isKnown = (name: string) => keys.has(name) || index.courses.some(({ id }) => id === name)
  const unknown = wanted.filter((name) => !isKnown(name))
  if (unknown.length) throw new Error(`No such course or lab: ${unknown.join(', ')}`)
  // A picture of a lab that is gone goes, too.
  if (existsSync(LAB_PICTURES))
    for (const course of readdirSync(LAB_PICTURES))
      for (const file of readdirSync(join(LAB_PICTURES, course)))
        if (!keys.has(`${course}.${file.replace('.webp', '')}`)) rmSync(join(LAB_PICTURES, course, file))
  const queue = labs.filter(({ course, id }) => {
    const key = `${course}.${id}`
    return (
      (!wanted.length || wanted.includes(course) || wanted.includes(key)) &&
      !(missing && existsSync(fileOf(key)))
    )
  })
  let done = 0
  const all = queue.length

  const work = async () => {
    let page = await browser.newPage({ viewport: { width: 1200, height: 580 }, reducedMotion: 'reduce' })
    for (let next = queue.shift(); next; next = queue.shift()) {
      const { course, id, title } = next
      const key = `${course}.${id}`
      try {
        await page.goto(`${url}#course=${course}&lab=${id}`)
        await page.addStyleTag({
          content:
            '.scene-box :not(canvas, :has(canvas)) { visibility: hidden !important } .scene-box * { border-radius: 0 }',
        })
        await page.locator('.lab h2', { hasText: title }).waitFor({ timeout: 60_000 })
        await page.locator('[data-scene=ready]').waitFor({ timeout: 90_000 })
        // The camera and the pictures settle. Nothing in the page says when that is done.
        await page.waitForTimeout(1500)
        const picture = await page.locator('#stage').screenshot({ timeout: 60_000 })
        mkdirSync(dirname(fileOf(key)), { recursive: true })
        await sharp(picture)
          .resize({ ...SIZE, fit: 'cover' })
          .webp({ quality: 72 })
          .toFile(fileOf(key))
        console.log(`${++done} of ${all}: ${key}`)
      } catch (error) {
        failed.push(key)
        console.error(`${key} has no picture: ${String(error).split('\n')[0]}`)
      }
      // A page that has shown many rooms gets slow.
      await page.close()
      page = await browser.newPage({ viewport: { width: 1200, height: 580 }, reducedMotion: 'reduce' })
    }
    await page.close()
  }
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, all) }, work))
} finally {
  await browser.close()
  await server.close()
}
if (failed.length) {
  console.error(`Try these again: npm run labs:pictures -- ${failed.join(' ')}`)
  process.exitCode = 1
}
