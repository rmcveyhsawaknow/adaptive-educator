import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { DEV_URL, expect, test } from './helpers'

// Seeded learners. The plan is made from the drafts that only the development server shows.
const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const DAY = 86_400_000

interface Seed {
  ageBand?: string
  grade?: number
  records?: object
  mastery?: object[]
}

/** Makes a learner with engine records, as if they had been learning for a while. */
async function seed(page: Page, { ageBand = '6-8', grade = 3, records = {}, mastery = [] }: Seed = {}) {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(
    async ({ ageBand, grade, records, mastery }) => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      sessionStorage.clear() // a tab keeps its learner
      const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'star', ageBand })
      await store.saveEngine(id, { mastery, records: { start: { grade }, ...records } })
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
    const [records, events] = [await store.records(id), await store.events(id)]
    store.close()
    return { records, events }
  })
const skill = (id: string, above: number, information = 40) => ({
  skill: id,
  ability: above,
  uncertainty: 0.3,
  startAbility: above,
  startUncertainty: 0.3,
  halfLife: 30,
  attempts: 12,
  lastSeen: Date.now(),
  updated: Date.now(),
  successDays: 3,
  lastSuccess: Date.now(),
  information,
  weighted: information * above,
})
const open = (page: Page, hash: string) => page.goto(`${DEV_URL}/${hash}`)
const makePlan = async (page: Page) => {
  await open(page, '#plan')
  await page.getByRole('button', { name: /^(Make my plan|Skip the questions)$/ }).click()
}
const items = (page: Page) => page.locator('.plan-item')

test('without a learner, both screens lead to setup', async ({ page }) => {
  for (const [hash, title] of [
    ['#plan', 'Today'],
    ['#strengths', 'Strengths'],
  ]) {
    await open(page, hash!)
    await expect(heading(page)).toHaveText(title!)
    await expect(page.getByRole('link', { name: 'Set up' })).toHaveAttribute('href', '#onboarding')
  }
})

test('before placement, Today offers to make a plan and Strengths says what is missing', async ({
  page,
}) => {
  await seed(page)
  await open(page, '#strengths')
  await expect(page.getByRole('heading', { name: 'Nothing to show yet' })).toBeVisible()
  await expect(page.getByText(/^No work done yet in: .*Math/)).toBeVisible()
  await makePlan(page)
  await expect(items(page).first()).toBeVisible()
  await expect(items(page).first()).toContainText(/\d+ min/)
  // Every open item says why it is there.
  const { records } = await saved(page)
  for (const { reason, day } of records.plan.items)
    if (day === records.plan.day)
      await expect(items(page).filter({ hasText: reason }).first()).toBeVisible()
  // A check comes first until there is a result.
  await page.locator('.next-step a').click()
  await expect(page).toHaveURL(/placement=ela/)
})

test('what is finished shows as done, and a finished day is an end', async ({ page }) => {
  await seed(page)
  await makePlan(page)
  await expect(items(page).first()).toBeVisible()
  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const { id } = await store.activeProfile()
    const { plan } = await store.records(id)
    const items = plan.items.map((item: { day: number }) => ({ ...item, done: item.day === plan.day }))
    await store.saveEngine(id, { records: { plan: { ...plan, items } } })
    store.close()
  })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'That is today’s plan done' })).toBeVisible()
  await expect(items(page).first()).toContainText('Done')
  await page.getByRole('link', { name: 'Stop here' }).click()
  await expect(heading(page)).toHaveText('Who is learning?')
})

test('an item can be swapped, and yesterday’s plan is made new', async ({ page }) => {
  await seed(page)
  await makePlan(page)
  const first = await items(page).first().getByRole('link').textContent()
  const before = (await saved(page)).records.plan
  await items(page).first().getByRole('button', { name: /^Swap/ }).click()
  await expect.poll(async () => (await saved(page)).records.plan.skipped.length).toBeGreaterThan(0)
  const { items: after, day } = (await saved(page)).records.plan
  expect(
    after.filter((item: { day: number }) => item.day === day).map(({ id }: { id: string }) => id),
  ).not.toContain(before.items[0].id)
  expect(first).toBeTruthy()

  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const { id } = await store.activeProfile()
    const { plan } = await store.records(id)
    await store.saveEngine(id, { records: { plan: { ...plan, day: plan.day - 1 } } })
    store.close()
  })
  await page.reload()
  await expect(heading(page)).toHaveText('Today')
  await expect.poll(async () => (await saved(page)).records.plan.day).toBe(day)
})

test('a plan for a course that is not here is made new', async ({ page }) => {
  await seed(page)
  await makePlan(page)
  await expect(items(page).first()).toBeVisible()
  // Which course comes first depends on the drafts there are, so remember the one this learner gets.
  const course = items(page).locator('a[href^="#course="]').first()
  const link = await course.getAttribute('href')
  const { plan } = (await saved(page)).records
  const item = plan.items.find(({ type }: { type: string }) => type !== 'placement')
  for (const items of [[{ ...item, course: 'gone' }], []]) {
    await seed(page, { records: { plan: { ...plan, items } } })
    await open(page, '#plan')
    await expect(course).toHaveAttribute('href', link!)
    expect(JSON.stringify((await saved(page)).records.plan)).not.toContain('gone')
  }
})

test('what is recorded on leaving is saved before the next screen is made', async ({ page }) => {
  await seed(page)
  await open(page, '#course=sample-fractions&lesson=one-part')
  await page.getByRole('button', { name: 'Next' }).click()
  // Looks at the events at the moment Today reads the plan. A moment later would prove nothing.
  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { LearnerStore } = await import(/* @vite-ignore */ path)
    const { records } = LearnerStore.prototype
    LearnerStore.prototype.records = async function (id: string) {
      const events: { verb: string }[] = await this.events(id)
      Object.assign(window, { verbs: events.map(({ verb }) => verb) })
      return records.call(this, id)
    }
    location.hash = '#plan'
  })
  await expect(heading(page)).toHaveText('Today')
  expect(await page.evaluate(() => (window as unknown as { verbs: string[] }).verbs)).toContain('left')
})

test('an adult says how much time there is', async ({ page }) => {
  await seed(page, { ageBand: 'adult', grade: 8 })
  await makePlan(page)
  await page
    .getByRole('group', { name: 'How long do you have?' })
    .getByLabel('45 min')
    .check({ force: true })
  await expect.poll(async () => (await saved(page)).records.plan.minutes).toBe(45)
  await expect(page.getByLabel('45 min')).toBeChecked()
})

test('a finished activity is on Today at once, and in Me for a young learner', async ({ page }) => {
  await seed(page, {
    ageBand: 'k-2',
    grade: 2,
    records: { finished: { 'sample-fractions.one-part': Date.now() - DAY } },
  })
  await open(page, '#strengths')
  await expect(heading(page)).toHaveText('Me')
  await expect(page.getByRole('heading', { name: 'Look what you did!' })).toBeVisible()
  await expect(page.getByText('One part of a whole')).toBeVisible()
  await expect(page.locator('.strength')).toHaveCount(0)
  await page.getByRole('link', { name: 'For grown-ups' }).click()
  await expect(heading(page)).toHaveText('For grown-ups')
  await expect(page.getByRole('heading', { name: 'The basics' })).toBeVisible()
})

const EVIDENCE = [skill('math.fractions.equal-shares', 1.5), skill('math.fractions.unit-fractions', 1.5)]

test('strengths show how sure the app is and where they come from, and can be refused', async ({
  page,
}) => {
  await seed(page, { mastery: EVIDENCE })
  await open(page, '#strengths')
  await expect(page.getByRole('progressbar', { name: 'Math' })).toBeVisible()
  const numbers = page.getByRole('link', { name: /Numbers/ })
  await expect(numbers).toContainText(/(Sure|Fairly sure|Not sure yet)\. From: /)
  await numbers.click()
  await expect(heading(page)).toHaveText('Numbers')
  await expect(page.getByText('Read and build unit fractions')).toBeVisible()
  await page.getByRole('button', { name: 'This does not sound like me' }).click()
  await expect(page.getByRole('heading', { name: 'You said these do not fit' })).toBeVisible()
  await expect(numbers).toHaveCount(0)
  expect((await saved(page)).records.dismissedStrengths).toEqual(['quantitative'])
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(numbers).toBeVisible()
})

for (const ageBand of ['k-2', '3-5', '6-8', 'adult']) {
  test(`both screens pass the accessibility checks and fit a small phone, for ${ageBand}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    // Not good at it yet, so there is something to plan.
    await seed(page, { ageBand, mastery: EVIDENCE.map((record) => ({ ...record, ability: -3 })) })
    await makePlan(page)
    await expect(items(page).or(page.locator('.first-item')).first()).toBeVisible()
    for (const hash of [
      '#plan',
      '#strengths',
      '#strengths=grown-ups',
      '#strengths=quantitative',
      '#strengths=report',
      '#strengths=portfolio',
    ]) {
      await page.goto('about:blank')
      await open(page, hash)
      await expect(page.locator('.screen h1')).not.toHaveText('Opening…')
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect
        .soft(
          violations.map(({ id, nodes }) => [id, nodes[0]?.html]),
          `${ageBand} ${hash}`,
        )
        .toEqual([])
      const wide = await page.locator('.scene-panel').evaluate((box) => box.scrollWidth > box.clientWidth)
      expect.soft(wide, `${ageBand} ${hash} scrolls sideways`).toBe(false)
    }
  })
}

test('the report prints in full, says its limits, and holds only this learner', async ({ page }) => {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    await store.createProfile({ nickname: 'Somebody', avatar: 'fox', ageBand: '6-8' })
    store.close()
  })
  const mastery = EVIDENCE.map((record) => ({ ...record, ability: -3 }))
  await seed(page, { mastery, records: { finished: { 'sample-fractions.one-part': Date.now() - DAY } } })
  await makePlan(page)
  await expect(items(page).first()).toBeVisible()
  const { records } = await saved(page)
  await open(page, '#strengths')
  await page.getByRole('link', { name: 'Make a progress report' }).click()
  await expect(heading(page)).toHaveText('Progress report')
  const text = await page.locator('.screen').innerText()
  expect(text).toContain('For Comet.')
  expect(text).toContain('It is not a grade, a diagnosis or a certificate')
  expect(text).toContain('One part of a whole')
  expect(text).not.toContain('Somebody')
  for (const { reason, day, done } of records.plan.items)
    if (day === records.plan.day && !done) expect(text).toContain(reason)

  await page.emulateMedia({ media: 'print', colorScheme: 'dark' })
  await expect(page.locator('.app-header')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Print' })).toBeHidden()
  const cut = await page
    .locator('.scene-panel')
    .evaluate(
      (box) => box.scrollHeight > box.clientHeight + 1 || getComputedStyle(box).overflowY !== 'visible',
    )
  expect(cut).toBe(false)
  if (process.env.SHOTS) await page.pdf({ path: `${process.env.SHOTS}/report.pdf`, format: 'Letter' })
})

test('every activity in the forecast says why it is there', async ({ page }) => {
  await seed(page)
  await makePlan(page)
  await expect(items(page).first()).toBeVisible()
  const { records } = await saved(page)
  const later = records.plan.items.filter(({ day }: { day: number }) => day > records.plan.day)
  expect(later.length).toBeGreaterThan(0)
  await page.getByText('Later this week').click()
  for (const { reason } of later)
    await expect(page.locator('details').getByText(reason).first()).toBeVisible()
})
