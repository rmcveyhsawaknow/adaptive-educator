// Takes the pictures of the app for the wiki: npm run wiki:pictures -- [name ...]
// It starts a development server, because only that shows courses in draft, and saves docs/wiki/images/<name>.webp.
// The learner in the pictures is made up.
import { mkdirSync } from 'node:fs'
import { chromium, type Page } from '@playwright/test'
import sharp from 'sharp'
import { createServer } from 'vite'

const FOLDER = 'docs/wiki/images'
const AT_ONCE = 3

const press = (name: string) => (page: Page) => page.getByRole('button', { name, exact: true }).click()
const cutOpen = (page: Page) =>
  page
    .locator('button', { hasText: /^Cut open$/ })
    .first()
    .click()

interface Shot {
  hash: string
  /** What to do once the screen is there. */
  then?: (page: Page) => Promise<unknown>
}
const SHOTS: Record<string, Shot> = {
  'app-today': { hash: '#plan', then: press('Make my plan') },
  'app-strengths': { hash: '#strengths' },
  'app-pathway': { hash: '#pathway=welding' },
  'course-fractions': { hash: '#course=fractions&lesson=make-parts-match' },
  'course-energy-moves': { hash: '#course=energy-moves&lab=inside-an-engine', then: cutOpen },
  'course-from-cells-to-bodies': {
    hash: '#course=from-cells-to-bodies&lab=inside-the-heart',
    then: cutOpen,
  },
  'course-first-weld': { hash: '#course=first-weld&lab=ready-to-weld' },
  'course-wire-a-light': { hash: '#course=wire-a-light&lab=wire-an-outlet' },
  'course-measure-and-build': { hash: '#course=measure-and-build&lab=build-a-box' },
  'course-electric-circuits': { hash: '#course=electric-circuits&lab=one-path-or-two' },
  'course-ancient-egypt': { hash: '#course=ancient-egypt&lesson=what-things-say' },
  'course-ancient-egypt-giza': { hash: '#course=ancient-egypt&lesson=visit-giza' },
  'course-find-your-way': { hash: '#course=find-your-way&lab=turn-the-globe' },
}

/** Skills with a level above, at or below the grade, so that the strengths have something to show. */
const LEVELS: [skill: string, above: number][] = [
  ['math.fractions.equivalence', 1.2],
  ['math.fractions.add-unlike', 1],
  ['math.measurement.area', 1.4],
  ['math.geometry.angle-relationships', 1.5],
  ['math.geometry.scale-drawings', 1.6],
  ['practical.measuring.tape-sixteenth', 1.7],
  ['practical.measuring.square-level', 1.6],
  ['practical.drawings.schematic', 1.5],
  ['practical.tools.troubleshoot', 1.5],
  ['science.electricity.simple-circuit', 1.3],
  ['science.electricity.series-parallel', 1.3],
  ['ela.informational.main-idea', 0.2],
]

async function makeLearner(page: Page, url: string): Promise<void> {
  await page.goto(`${url}browser/fixtures/empty.html`)
  await page.evaluate(async (levels) => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'star', ageBand: '6-8' })
    const now = Date.now()
    const mastery = levels.map(([skill, above]) => ({
      skill,
      ability: above,
      uncertainty: 0.3,
      startAbility: above,
      startUncertainty: 0.3,
      halfLife: 30,
      attempts: 12,
      lastSeen: now,
      updated: now,
      successDays: 3,
      lastSuccess: now,
      information: 40,
      weighted: 40 * above,
    }))
    await store.saveEngine(id, { mastery, records: { start: { grade: 6 } } })
    store.close()
  }, LEVELS)
}

const wanted = process.argv.slice(2)
const unknown = wanted.filter((name) => !SHOTS[name])
if (unknown.length > 0) throw new Error(`No such picture: ${unknown.join(', ')}`)
const queue = Object.entries(SHOTS).filter(([name]) => wanted.length === 0 || wanted.includes(name))

mkdirSync(FOLDER, { recursive: true })
const server = await createServer({ server: { port: 0 }, logLevel: 'error' })
await server.listen()
const url = server.resolvedUrls!.local[0]!
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })

async function work(): Promise<void> {
  for (let next = queue.shift(); next; next = queue.shift()) {
    const [name, { hash, then }] = next
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1.5,
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    await makeLearner(page, url)
    await page.goto(`${url}${hash}`)
    if (/&(lesson|lab)=/.test(hash)) await page.locator('[data-scene=ready]').waitFor({ timeout: 60_000 })
    await then?.(page)
    // Fonts, pictures and the camera settle. Nothing in the page says when that is done.
    await page.waitForTimeout(4000)
    const picture = await page.screenshot({ timeout: 60_000 })
    await sharp(picture).webp({ quality: 80 }).toFile(`${FOLDER}/${name}.webp`)
    console.log(name)
    await context.close()
  }
}
try {
  await Promise.all(Array.from({ length: AT_ONCE }, work))
} finally {
  await browser.close()
  await server.close()
}
