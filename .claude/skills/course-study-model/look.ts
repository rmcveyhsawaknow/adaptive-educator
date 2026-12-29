// Pictures for looking at a study model closely. They go to test-results/look/, which git ignores.
//   node .claude/skills/course-study-model/look.ts <model>                 every view and step on each tier, and turned round
//   node .claude/skills/course-study-model/look.ts <model> --course <course> --lab <lab>   the lab in 3D and in 2D
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { chromium } from '@playwright/test'
import sharp from 'sharp'
import { createServer } from 'vite'
import { viewsOf } from '../../../src/env/study/model.ts'
import type { StudyModel } from '../../../src/schema/content.ts'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { course: { type: 'string' }, lab: { type: 'string' } },
})
const [id] = positionals
if (!id || !values.course !== !values.lab)
  throw new Error('Use: look.ts <model> [--course <course> --lab <lab>]')
const model = JSON.parse(readFileSync(`content/models/${id}.json`, 'utf8')) as StudyModel
const folder = 'test-results/look'
mkdirSync(folder, { recursive: true })

const server = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1' } })
await server.listen()
const base = server.resolvedUrls!.local[0]!
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })

/** Puts pictures of one size side by side, with a name above each. */
async function sheet(
  file: string,
  columns: number,
  size: number,
  cells: { name: string; image: Buffer }[],
) {
  const [wide, high] = [size, size + 28]
  const layers = await Promise.all(
    cells.map(async ({ name, image }, i) => {
      const label = `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="28"><text x="6" y="20" font-family="sans-serif" font-size="17">${name}</text></svg>`
      const [left, top] = [(i % columns) * wide, Math.floor(i / columns) * high]
      const picture = await sharp(image)
        .resize(size, size, { fit: 'contain', background: '#fff' })
        .toBuffer()
      return [
        { input: Buffer.from(label), left, top },
        { input: picture, left, top: top + 28 },
      ]
    }),
  )
  await sharp({
    create: {
      width: wide * columns,
      height: high * Math.ceil(cells.length / columns),
      channels: 3,
      background: '#fff',
    },
  })
    .composite(layers.flat())
    .png()
    .toFile(`${folder}/${file}`)
  console.log(`${folder}/${file}`)
}

try {
  if (values.course) {
    for (const mode of ['3d', '2d']) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
      if (mode === '2d')
        await page.addInitScript(() => {
          HTMLCanvasElement.prototype.getContext = () => null
        })
      await page.goto(`${base}#course=${values.course}&lab=${values.lab}`)
      await page
        .locator(mode === '2d' ? '[data-scene=flat]' : '[data-scene=ready]')
        .waitFor({ timeout: 90_000 })
      await page.getByRole('button', { name: 'Start', exact: true }).press('Enter')
      await page.waitForTimeout(4000)
      const file = `${folder}/${values.lab}-${mode}.png`
      writeFileSync(file, await page.screenshot({ fullPage: true }))
      console.log(file)
      await page.close()
    }
  } else {
    const views = viewsOf(model).map(({ value }) => value)
    const steps = ['at rest', ...(model.steps ?? []).map(({ name }) => name)]
    const page = await browser.newPage()
    const open = async (query: string) => {
      await page.goto(`${base}art/study/stills.html?${query}`)
      await page.waitForFunction(() => 'openModel' in window)
      await page.evaluate(async (id) => void (window.drawModel = await window.openModel(id)), id)
    }
    const draw = async (view: string, step: number, turn = 0) => {
      const url = await page.evaluate(([view, step, turn]) => window.drawModel!(view, step, turn), [
        view,
        step,
        turn,
      ] as const)
      return Buffer.from(url.split(',')[1]!, 'base64')
    }
    for (const tier of ['low', 'medium', 'high']) {
      await open(`size=560&tier=${tier}`)
      const all: { name: string; image: Buffer }[] = []
      for (const [step, name] of steps.entries())
        for (const view of views)
          all.push({ name: `${step} ${name}: ${view}`, image: await draw(view, step) })
      await sheet(`${id}-${tier}.png`, views.length, 560, all)
    }
    const turned: { name: string; image: Buffer }[] = []
    for (const tier of ['low', 'high']) {
      await open(`size=720&tier=${tier}`)
      for (const view of ['complete', 'cutaway'])
        for (const turn of [0, 90, 180, 270])
          turned.push({ name: `${tier}, ${view}, turned ${turn}`, image: await draw(view, 0, turn) })
    }
    await sheet(`${id}-turned.png`, 4, 480, turned)
  }
} finally {
  await browser.close()
  await server.close()
}
