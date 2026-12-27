import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { DEV_URL, expect, test } from './helpers'

const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const pick = (page: Page, label: string) => page.getByLabel(label, { exact: true }).check({ force: true })
const next = (page: Page) => page.getByRole('button', { name: /^(Next|Go)$/ }).click()

/** Opens setup and answers the first question. */
async function start(page: Page, grade: string) {
  await page.goto(`${DEV_URL}/#onboarding`)
  await pick(page, grade)
  await next(page)
  await expect(page.getByText('Step 2 of')).toBeVisible()
}

/** What is saved about the learner in use. */
const saved = (page: Page) =>
  page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const [learner] = (await store.exportProgress()).learners.slice(-1)
    const all = (await store.listProfiles()).length
    store.close()
    return { all, ...learner }
  })

/** Gives the browser one voice, on the device or not, and keeps what it is asked to say. */
const addVoice = (page: Page, localService: boolean) =>
  page.addInitScript((localService) => {
    const said: string[] = []
    Object.assign(window, { said })
    class Utterance {
      voice: unknown
      lang = ''
      rate = 1
      onend?: () => void
      text: string
      constructor(text: string) {
        this.text = text
      }
    }
    const voice = { name: 'Test', lang: 'en-US', localService, default: true }
    const speechSynthesis = Object.assign(new EventTarget(), {
      getVoices: () => [voice],
      cancel() {},
      speak(words: Utterance) {
        said.push(words.text)
        setTimeout(() => words.onend?.())
      },
    })
    Object.defineProperty(window, 'speechSynthesis', { value: speechSynthesis })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance })
  }, localService)
const said = (page: Page) => page.evaluate(() => (window as unknown as { said: string[] }).said)

test('a second grader finishes without typing, and the choices are saved', async ({ page }) => {
  await start(page, '2')
  await expect(page.locator('html')).toHaveAttribute('data-band', 'k-2')
  await expect(page.getByRole('textbox')).toHaveCount(0)
  await next(page)
  await expect(page.getByRole('alert')).toContainText('Pick a friend to go on.')
  await pick(page, 'Owl')
  await next(page)
  await expect(heading(page)).toHaveText('What do you like?')
  await pick(page, 'Build')
  await pick(page, 'Draw')
  await pick(page, 'Cars')
  await expect(page.getByLabel('Plants')).toBeDisabled()
  await next(page)
  await expect(page.getByText('The kids in class are pretend. No one can see you.')).toBeVisible()
  await pick(page, 'With a class')
  await next(page)
  await expect(heading(page)).toHaveText('Find your start')
  await expect(page.locator('html')).toHaveAttribute('data-band', 'k-2')
  expect(await saved(page)).toMatchObject({
    all: 1,
    profile: {
      nickname: 'Owl',
      avatar: 'owl',
      ageBand: 'k-2',
      goals: [],
      interests: ['build', 'draw', 'machines'],
    },
    preferences: { space: 'shared' },
    records: { start: { grade: 2 } },
  })
})

test('an adult adds goals and experience, and starts at grade 8', async ({ page }) => {
  await start(page, 'I am an adult learner')
  await page.getByLabel('Nickname').fill('  Welder  ')
  await pick(page, 'Robot')
  await next(page)
  await pick(page, 'Prepare for a trade')
  await pick(page, 'Refresh the basics')
  await next(page)
  await pick(page, 'Fix an engine')
  await pick(page, 'Repairs')
  await next(page)
  await next(page) // no space chosen
  await expect(heading(page)).toHaveText('Find your start')
  const { profile, preferences, records } = await saved(page)
  expect(profile).toMatchObject({
    nickname: 'Welder',
    avatar: 'robot',
    ageBand: 'adult',
    goals: ['basics', 'trade'],
    interests: ['does-repairs', 'machines'],
  })
  expect(preferences.space).toBe('private')
  expect(records).toEqual({ start: { grade: 8 } })
})

for (const [choice, room, other] of [
  ['With a class', 'classroom', 'study-nook'],
  ['My own spot', 'study-nook', 'classroom'],
])
  test(`"${choice}" opens lessons in the ${room}`, async ({ page }) => {
    const rooms: string[] = []
    page.on('request', (request) => {
      const file = /\/src\/env\/rooms\/([\w-]+)\.world\.ts/.exec(request.url())
      if (file) rooms.push(file[1]!)
    })
    await start(page, '4')
    await next(page)
    await expect(heading(page)).toHaveText('What sounds fun?')
    await next(page)
    await expect(heading(page)).toHaveText('Where do you want to learn?')
    await page.getByLabel(choice!).check({ force: true })
    await next(page)
    await expect(heading(page)).toHaveText('Find your start')
    rooms.length = 0
    await page.goto(`${DEV_URL}/#course=sample-fractions&lesson=one-part`)
    await expect(page.locator('.scene-layout')).toHaveAttribute('data-scene', 'ready')
    expect(rooms).toContain(room)
    expect(rooms).not.toContain(other)
  })

test('a nickname that is in use gets a free one to press', async ({ page }) => {
  for (const [typed, name] of [
    ['Comet', 'Comet'],
    ['comet', 'comet 2'],
  ]) {
    await start(page, '7')
    await page.getByLabel('Nickname').fill(typed!)
    await next(page)
    if (name !== typed) {
      await expect(page.getByText('comet is already on this device.')).toBeVisible()
      await page.getByRole('button', { name: `Use ${name}` }).click()
      await next(page)
    }
    for (const title of [
      'What brings you here?',
      'What would you like to try?',
      'Where do you like to study?',
    ]) {
      await expect(heading(page)).toHaveText(title)
      await next(page)
    }
    await expect(heading(page)).toHaveText('Find your start')
    expect((await saved(page)).profile.nickname).toBe(name)
  }
  expect((await saved(page)).all).toBe(2)
})

test('answers survive a reload and the back button, and later steps wait for the first', async ({
  page,
}) => {
  await page.goto(`${DEV_URL}/#onboarding=space`)
  await expect(heading(page)).toHaveText('What grade are you in?')
  await next(page)
  await expect(page.getByRole('alert')).toContainText('Pick a grade to go on.')
  await pick(page, '7')
  await next(page)
  await page.getByLabel('Nickname').fill('Quartz')
  await next(page)
  await pick(page, 'Learn for myself')
  await page.reload()
  await expect(page.getByLabel('Learn for myself')).toBeChecked()
  await page.goBack()
  await expect(page.getByLabel('Nickname')).toHaveValue('Quartz')
  await page.goto('about:blank')
  await page.goto(`${DEV_URL}/#onboarding=nothing`)
  await expect(heading(page)).toHaveText('There is nothing at this address')
})

test('a failed save keeps the answers, and trying again makes one learner', async ({ page }) => {
  await start(page, '1')
  await pick(page, 'Fox')
  await next(page)
  await next(page)
  await expect(heading(page)).toHaveText('Where do you want to learn?')
  // The profile is saved, and then the preferences are not.
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name !== 'preferences') return put.apply(this, args)
      IDBObjectStore.prototype.put = put
      throw new DOMException('full', 'QuotaExceededError')
    }
  })
  await next(page)
  await expect(page.getByRole('alert')).toContainText('We could not save this.')
  await next(page)
  await expect(heading(page)).toHaveText('Find your start')
  expect(await saved(page)).toMatchObject({ all: 1, profile: { nickname: 'Fox' } })
})

test('giving up restores the look of the learner in use', async ({ page }) => {
  await start(page, '2')
  await page.getByRole('link', { name: 'Adaptive Educator' }).click()
  await expect(heading(page)).toHaveText('Learn in a way that fits you')
  await expect(page.locator('html')).toHaveAttribute('data-band', '6-8')
})

test('steps are read aloud to young learners, and to others when they ask', async ({ page }) => {
  await addVoice(page, true)
  await start(page, 'K')
  await expect.poll(() => said(page)).toContain('Pick a friend')
  await pick(page, 'Frog')
  await expect.poll(async () => (await said(page)).at(-1)).toBe('Frog')

  await page.goto('about:blank')
  await page.evaluate(() => 0)
  await start(page, '9')
  await expect(page.getByRole('button', { name: 'Listen' })).toBeVisible()
  expect(await said(page)).toEqual([])
  await page.getByRole('button', { name: 'Listen' }).click()
  await expect.poll(() => said(page)).toContain('Choose a nickname')
})

test('a voice that runs on a server is never used', async ({ page }) => {
  await addVoice(page, false)
  await start(page, 'K')
  await expect(page.getByText('A grown-up can read with you.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Listen' })).toBeHidden()
  await pick(page, 'Frog')
  await next(page)
  expect(await said(page)).toEqual([])
})

// Words per minute: a usual second grader in the fall, a slow fourth grader, and an unhurried adult. Children who
// read more slowly than that have the steps read to them.
for (const [grade, speed] of [
  ['2', 50],
  ['4', 80],
  ['I am an adult learner', 150],
] as const)
  test(`setup takes under three minutes when every word is read: ${grade}`, async ({ page }) => {
    await page.goto(`${DEV_URL}/#onboarding`)
    let words = 0
    let presses = 0
    const press = async (action: Promise<unknown>) => {
      await action
      presses++
    }
    for (;;) {
      await expect(heading(page)).not.toHaveText('Opening…')
      const title = await heading(page).textContent()
      if (title === 'Find your start') break
      // The grade question shows numbers that are scanned, not read one by one.
      const text = (await page.locator('.screen').innerText()).split(/\s+/)
      words += text.filter((word) => /[a-z]{2}|^[aI]$/i.test(word)).length
      if (title === 'What grade are you in?') await press(pick(page, grade))
      else {
        const tiles = page.locator('.tile:not(:has(:checked)) input:enabled')
        const several = (await tiles.first().getAttribute('type')) === 'checkbox'
        for (let i = 0; i < (several ? 3 : 1); i++) await press(tiles.first().check({ force: true }))
      }
      await press(next(page))
      await expect(heading(page)).not.toHaveText(title!)
    }
    const seconds = (words / speed) * 60 + presses * 3
    console.log(`grade ${grade}: ${words} words, ${presses} presses, about ${Math.round(seconds)} seconds`)
    expect(seconds).toBeLessThan(180)
  })

test('every step passes the accessibility checks and fits a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const grade of ['K', 'I am an adult learner']) {
    await page.goto('about:blank')
    await page.goto(`${DEV_URL}/#onboarding`)
    await expect(heading(page)).toHaveText('What grade are you in?')
    await pick(page, grade)
    for (;;) {
      await expect(heading(page)).not.toHaveText('Opening…')
      const title = await heading(page).textContent()
      if (title === 'Find your start') break
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect
        .soft(
          violations.map(({ id, nodes }) => [id, nodes[0]?.html]),
          `${grade}: ${title}`,
        )
        .toEqual([])
      const wide = await page.locator('.scene-panel').evaluate((box) => box.scrollWidth > box.clientWidth)
      expect.soft(wide, `${grade}: ${title} scrolls sideways`).toBe(false)
      if (title === 'Pick a friend') await pick(page, 'Bear')
      await next(page)
      await expect(heading(page)).not.toHaveText(title!)
    }
  }
})
