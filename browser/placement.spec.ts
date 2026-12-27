import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { DEV_URL, expect, test } from './helpers'

const question = (page: Page) => page.getByRole('heading', { level: 2 })

async function seed(
  page: Page,
  { ageBand = '6-8', grade = 7, records = {}, mastery = [] as string[] } = {},
) {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(
    async ({ ageBand, grade, records, mastery }) => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      sessionStorage.clear() // a tab keeps its learner
      const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'star', ageBand })
      await store.saveEngine(id, {
        records: { start: { grade }, ...records },
        mastery: mastery.map((skill) => ({
          skill,
          ability: -4,
          uncertainty: 0.3,
          startAbility: -4,
          startUncertainty: 0.3,
          halfLife: 30,
          attempts: 12,
          lastSeen: Date.now(),
          updated: Date.now(),
          successDays: 0,
          lastSuccess: 0,
          information: 40,
          weighted: -160,
        })),
      })
      store.close()
    },
    { ageBand, grade, records, mastery },
  )
}
const saved = (page: Page) =>
  page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const { id } = await store.activeProfile()
    const out = {
      records: await store.records(id),
      mastery: await store.mastery(id),
      events: await store.events(id),
      bookmarks: await store.bookmarks(id),
    }
    store.close()
    return out
  })
const open = (page: Page, hash: string) => page.goto(`${DEV_URL}/${hash}`)

/** Answers with the first choice or a 1, so some answers are right and some are not. */
async function answer(page: Page) {
  const before = await question(page).textContent()
  const radio = page.getByRole('radio').first()
  const box = page.getByRole('textbox')
  const next = page.getByRole('button', { name: 'Next', exact: true })
  if (await radio.isVisible()) await radio.check({ force: true })
  else if (await box.isVisible()) await box.fill('1')
  if (await next.isEnabled()) await next.click()
  else await page.getByRole('button', { name: /not learned|do not know/ }).click()
  await expect(question(page)).not.toHaveText(before!)
}

/** Records what the voice of the device says. */
async function fakeVoice(page: Page) {
  await page.addInitScript(() => {
    const said: string[] = []
    Object.assign(window, { said })
    const synthesis = {
      getVoices: () => [{ name: 'Device', lang: 'en-US', localService: true, default: true }],
      cancel() {},
      speak(words: { text: string; onstart(): void }) {
        said.push(words.text)
        words.onstart()
      },
    }
    Object.defineProperty(window, 'speechSynthesis', { value: synthesis })
    Object.assign(window, {
      SpeechSynthesisUtterance: class {
        text: string
        constructor(text: string) {
          this.text = text
        }
      },
    })
  })
}
const said = (page: Page) => page.evaluate(() => (window as unknown as { said: string[] }).said)

test('a new learner takes a check, and the plan starts from its result', async ({ page }) => {
  await seed(page)
  await open(page, '#plan')
  await page.getByRole('link', { name: 'Find my start' }).click()
  // Reading comes first.
  await expect(page.getByRole('link', { name: /^Start: English/ })).toBeVisible()
  await page.getByRole('link', { name: 'Math', exact: true }).click()
  await expect(question(page)).toHaveText('Math check')
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(question(page)).toHaveText('Question 1')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '15 questions at most')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  while (/^Question/.test((await question(page).textContent())!)) await answer(page)
  await expect(question(page)).toHaveText('Your start in math')
  await expect(page.getByRole('heading', { name: 'Next up' })).toBeVisible()
  await expect(page.getByText('Look over my answers')).toBeHidden()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  const { records, mastery, bookmarks } = await saved(page)
  expect(records.placement.results.math.items).toBeGreaterThanOrEqual(8)
  expect(mastery.length).toBeGreaterThan(50)
  expect(bookmarks).toEqual([])
  await page.getByRole('button', { name: 'See my plan' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Today')
  await expect(page.locator('.plan-item').first()).toBeVisible()
  await open(page, '#placement')
  await expect(page.getByText('Done. You can take it again.')).toBeVisible()
})

test('a check can be paused, left and carried on', async ({ page }) => {
  await seed(page)
  await open(page, '#placement=science')
  await page.getByRole('button', { name: 'Start' }).click()
  await answer(page)
  await answer(page)
  const prompt = await page.locator('.item-prompt').textContent()
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(question(page)).toHaveText('Nice focus. Take a breath.')
  await page.getByRole('button', { name: 'Keep going' }).click()
  await expect(page.locator('.item-prompt')).toHaveText(prompt!)
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: 'Finish later' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Today')

  await open(page, '#placement')
  await page.reload()
  await page.getByRole('link', { name: 'Carry on: Science' }).click()
  await page.getByRole('button', { name: 'Carry on at question 3' }).click()
  await expect(page.locator('.item-prompt')).toHaveText(prompt!)
  const { records, events } = await saved(page)
  expect(records.placement.results).toEqual({})
  expect(events.filter(({ verb }: { verb: string }) => verb === 'started')).toHaveLength(1)
})

test('a check can be skipped, and the plan starts at the grade', async ({ page }) => {
  await seed(page)
  await open(page, '#placement')
  await page.getByRole('button', { name: 'Skip and start at grade 7' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Today')
  await expect(page.locator('.plan-item').first()).toBeVisible()
  await expect(page.getByRole('link', { name: /^Find your start in English/ }).first()).toBeVisible()
  expect((await saved(page)).mastery).toEqual([])

  await open(page, '#placement=arts')
  await expect(page.getByText('You will start with grade 7 lessons')).toBeVisible()
  await page.getByRole('button', { name: 'See my plan' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Today')
})

test('young learners hear every question and get a break after five', async ({ page }) => {
  await fakeVoice(page)
  await seed(page, { ageBand: 'k-2', grade: 1 })
  await open(page, '#placement=math')
  await page.getByRole('button', { name: 'Start' }).click()
  for (let i = 0; i < 5; i++) {
    await expect(question(page)).toHaveText(`Question ${i + 1}`)
    await expect.poll(async () => (await said(page)).length).toBe(i + 1)
    await answer(page)
  }
  await expect(question(page)).toHaveText('Nice focus. Take a breath.')
  await page.getByRole('button', { name: 'Keep going' }).click()
  await expect(question(page)).toHaveText('Question 6')
  const { events } = await saved(page)
  const answers = events.filter(({ verb }: { verb: string }) => verb === 'answered')
  expect(answers.map(({ readAloud }: { readAloud: boolean }) => readAloud)).toEqual(Array(5).fill(true))
})

test('reading is not read aloud when reading is what is measured', async ({ page }) => {
  await fakeVoice(page)
  await seed(page, { ageBand: '9-12', grade: 10 })
  await open(page, '#placement=ela')
  await expect(page.getByRole('radio', { name: 'Yes' })).toBeChecked()
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByText('Read this one by yourself.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Read aloud' })).toBeHidden()
  expect(await said(page)).toEqual([])
})

test('a check that text got in the way of is offered again, read aloud', async ({ page }) => {
  await fakeVoice(page)
  // Reads far below the level of the questions.
  await seed(page, { mastery: ['ela.literature.theme', 'ela.literature.infer'] })
  await open(page, '#placement=math')
  await page.getByRole('radio', { name: 'No, I read them myself' }).check({ force: true })
  await page.getByRole('button', { name: 'Start' }).click()
  while (/^Question/.test((await question(page).textContent())!)) await answer(page)
  await expect(question(page)).toHaveText('We could not tell yet')
  expect((await saved(page)).records.placement.results).toEqual({})
  await page.getByRole('button', { name: 'Try again, read to me' }).click()
  await expect(page.getByRole('radio', { name: 'Yes' })).toBeChecked()
})

test('a check stops when no picture loads, and keeps its place', async ({ page }) => {
  await seed(page)
  await page.route('**/content/banks/media/*', (route) => route.fulfill({ status: 404 }))
  await open(page, '#placement=practical')
  await page.getByRole('button', { name: 'Start' }).click()
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Next question' }).click()
  await expect(question(page)).toHaveText('The pictures do not load.')
  await page.getByRole('button', { name: 'Finish later' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Today')
  expect((await saved(page)).records.placement?.results ?? {}).toEqual({})
})

test('a question whose picture is missing is replaced and does not count', async ({ page }) => {
  await seed(page)
  let missing = 1
  await page.route('**/content/banks/media/*', (route) =>
    missing-- > 0 ? route.fulfill({ status: 404 }) : route.continue(),
  )
  await open(page, '#placement=practical')
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(question(page)).toHaveText('That question did not load.')
  await page.getByRole('button', { name: 'Next question' }).click()
  await expect(question(page)).toHaveText('Question 1')
  await expect(page.locator('.item img')).toBeVisible()
  await answer(page)
  const { events } = await saved(page)
  expect(events.filter(({ verb }: { verb: string }) => verb === 'answered')).toHaveLength(1)
})
