import type { Page } from '@playwright/test'
import { DEV_URL, disableWebGL, expect, test, ON_A_BUSY_MACHINE } from './helpers'

const LESSON = `${DEV_URL}/#course=sample-fractions&lesson=one-part`
const title = (page: Page) => page.locator('.lesson h2')

async function withLearner(page: Page, ageBand = '3-5') {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(async (ageBand) => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    await store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand })
    store.close()
  }, ageBand)
}

/** A device with a voice of its own and one that runs on a server. Records what is said by which. */
const withVoices = (page: Page) =>
  page.addInitScript(() => {
    const said: { text: string; voice: string; rate: number }[] = []
    Object.assign(window, { said })
    const voice = (name: string, localService: boolean) => ({
      name,
      localService,
      lang: 'en-US',
      default: !localService,
    })
    const synthesis = {
      getVoices: () => [voice('Server', false), voice('Device', true)],
      cancel: () => said.push({ text: '(stop)', voice: 'Device', rate: 1 }),
      speak(words: { text: string; voice: { name: string }; rate: number; onstart(): void }) {
        said.push({ text: words.text, voice: words.voice.name, rate: words.rate })
        words.onstart()
      },
      addEventListener() {},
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
const said = (page: Page) =>
  page.evaluate(() => (window as unknown as { said: { text: string; voice: string; rate: number }[] }).said)

const recorded = (page: Page) =>
  page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const events = await store.events((await store.activeProfile()).id)
    store.close()
    return events as { verb: string; attempt?: number; object?: string; readAloud?: boolean }[]
  })

const savedPreferences = (page: Page) =>
  page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const preferences = await store.preferences((await store.activeProfile()).id)
    store.close()
    return preferences
  })

const savedChecks = (page: Page) =>
  page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const [bookmark] = await store.bookmarks((await store.activeProfile()).id)
    store.close()
    return bookmark?.state.checks
  })

test('the sample lesson plays from start to finish by keyboard alone', async ({ page }) => {
  await withLearner(page)
  await page.goto(LESSON)
  const { keyboard } = page
  const tabTo = async (name: string | RegExp) => {
    const target = page.getByRole('button', { name, exact: true })
    for (let i = 0; i < 40; i++) {
      if (await target.evaluate((element) => element === document.activeElement)) return
      await keyboard.press('Tab')
    }
    throw new Error(`Tab never reached ${name}`)
  }
  const press = async (name: string) => {
    await tabTo(name)
    await keyboard.press('Enter')
  }
  await expect(title(page)).toHaveText('Share it fairly')
  await press('Next')
  await expect(title(page)).toHaveText('Look')
  await expect(title(page)).toBeFocused()
  await press('Next')
  await expect(page.locator('.lesson-formula .katex')).toBeVisible()
  await press('Next')
  await expect(page.getByText('One of four equal parts is called one fourth.')).toBeVisible()
  await press('Next')
  await expect(title(page)).toHaveText('Worked example')
  for (let i = 0; i < 3; i++) await press('Show the next step')
  await expect(page.locator('.lesson-work li')).toHaveCount(3)
  await press('Next')
  await press('More parts')
  await expect(page.getByText('5 equal parts. 1 shaded: 1/5 of the bar.')).toBeVisible()
  await press('Shade more')
  await expect(page.getByText('5 equal parts. 2 shaded: 2/5 of the bar.')).toBeVisible()
  await press('Next')
  await expect(title(page)).toHaveText('Look around')
  await press('Next')
  await expect(title(page)).toHaveText('Quick check')
  await keyboard.press('Tab')
  await keyboard.press('Space')
  const right = page.locator('input[value="a"]')
  for (let i = 0; i < 3 && !(await right.isChecked()); i++) await keyboard.press('ArrowDown')
  await press('Check my answer')
  await expect(page.locator('.lesson .note')).toBeFocused()
  await expect(page.locator('.lesson .note')).toContainText('Right.')
  await press('Finish')
  await expect(title(page)).toHaveText('Lesson done')
  await expect(page.getByRole('link', { name: 'Next: Build a whole from strips' })).toBeVisible()
  await expect
    .poll(async () => (await recorded(page)).map(({ verb }) => verb), ON_A_BUSY_MACHINE)
    .toEqual(['started', 'answered', 'completed'])
})

test('a quick check gives feedback, then explains and offers another way', async ({ page }) => {
  await withLearner(page)
  await page.goto(LESSON)
  await expect(title(page)).toHaveText('Share it fairly')
  for (let i = 0; i < 7; i++) await page.getByRole('button', { name: 'Next', exact: true }).click()
  const pick = (value: string) => page.locator(`input[value="${value}"]`).check({ force: true })
  const check = page.getByRole('button', { name: 'Check my answer' })
  await expect(check).toBeDisabled()
  await pick('b')
  await check.click()
  await expect(page.locator('.lesson .note')).toContainText('That is 8 wholes.')
  await page.getByRole('button', { name: 'Hint' }).click()
  await expect(page.locator('.lesson-hints li')).toBeFocused()
  await expect(page.locator('input[value="b"]')).toBeChecked()
  await pick('c')
  await check.click()
  await expect(page.getByText('There are 8 equal slices in the whole')).toBeVisible()
  await expect(check).toBeHidden()
  await page.getByRole('button', { name: 'Worked example' }).click()
  await expect(title(page)).toHaveText('Worked example')
  await expect(page.getByRole('progressbar')).toBeInViewport()
  await expect
    .poll(async () => (await recorded(page)).flatMap(({ attempt }) => attempt ?? []), ON_A_BUSY_MACHINE)
    .toEqual([1, 2])
})

test('a lesson carries on at the same step after a reload, also in flat view', async ({ page }) => {
  await withLearner(page)
  await page.goto(LESSON)
  await expect(title(page)).toHaveText('Share it fairly')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(title(page)).toHaveText('In numbers')
  await page.getByRole('button', { name: 'Flat view' }).click()
  await expect(page.locator('.flat-view')).toBeVisible()
  await expect(title(page)).toHaveText('In numbers')
  await expect.poll(() => savedPreferences(page)).toMatchObject({ flatView: true })
  await page.reload()
  await expect(title(page)).toHaveText('In numbers')
  await expect(page.locator('.flat-view')).toBeVisible()
})

test('the board of the room shows the open step', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  // A busy machine makes the scene sharper or coarser while it runs. Here all but the best quality look the same,
  // and the scene starts from the lowest.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 })
    Object.defineProperty(window, 'devicePixelRatio', { get: () => 1 })
  })
  await withLearner(page)
  await page.goto(LESSON)
  await expect(page.locator('[data-scene=ready]')).toBeVisible(ON_A_BUSY_MACHINE)
  const scene = page.locator('.scene-box canvas')
  // Nothing moves by itself, so two pictures only differ by what is on the board. One picture can take more than
  // a second on a busy machine.
  const pictures = expect.configure({ timeout: 20_000 })
  let last = ''
  await pictures
    .poll(async () => {
      const [before, now] = [last, (await scene.screenshot()).toString('base64')]
      last = now
      return now === before
    })
    .toBe(true)
  await page.getByRole('button', { name: 'Next' }).click()
  await pictures.poll(async () => (await scene.screenshot()).toString('base64') === last).toBe(false)
  // Back at the first step, the board is as it was.
  await page.locator('.lesson-actions').getByRole('button', { name: 'Back', exact: true }).click()
  await pictures.poll(async () => (await scene.screenshot()).toString('base64') === last).toBe(true)
})

test('reads aloud only with a voice on the device, at the chosen speed', async ({ page }) => {
  await withVoices(page)
  await withLearner(page)
  await page.goto(LESSON)
  await page.getByRole('button', { name: 'Read aloud' }).click()
  expect((await said(page)).at(-1)).toMatchObject({ voice: 'Device', rate: 1 })
  expect((await said(page)).at(-1)!.text).toContain('same amount')
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Next' }).click()
  await page.getByLabel('Slower').check({ force: true })
  await page.getByRole('button', { name: 'Play from the start' }).click()
  expect((await said(page)).at(-1)).toMatchObject({ rate: 0.75 })
})

test('reads by itself for the youngest learners', async ({ page }) => {
  await withVoices(page)
  await withLearner(page, 'k-2')
  await page.goto(LESSON)
  await expect(title(page)).toHaveText('Share it fairly')
  await page.getByRole('button', { name: 'Next' }).click()
  const texts = (await said(page)).map(({ text }) => text).filter((text) => text !== '(stop)')
  expect(texts).toHaveLength(2)
  expect(texts[1]).toContain('A bar split into four equal parts.')
})

test('reads the label of a place aloud, and never together with the lesson', async ({ page }) => {
  await withVoices(page)
  await withLearner(page)
  await page.goto(`${DEV_URL}/#course=ancient-egypt&lesson=visit-giza`)
  const words = page.getByRole('region', { name: 'Tour of the places' })
  await words.getByRole('button', { name: 'Start the tour' }).click()
  await words.getByRole('button', { name: 'Read this label aloud' }).click()
  const label = await words.getByRole('heading').textContent()
  expect((await said(page)).at(-1)!.text).toMatch(new RegExp(`^${label}\\. .{20}`))
  const lesson = page.locator('.screen').getByRole('button', { name: 'Read aloud' }).first()
  await lesson.click()
  await expect(words.getByRole('button', { name: 'Read this label aloud' })).toBeVisible()
  expect((await said(page)).at(-1)!.text).toContain('Why is the diary of Merer such good evidence?')
  // The next label stops only the voice of the label before it.
  const count = (await said(page)).length
  await words.getByRole('button', { name: 'Next' }).click()
  expect(await said(page)).toHaveLength(count)
  await words.getByRole('button', { name: 'Read this label aloud' }).click()
  await words.getByRole('button', { name: 'Next' }).click()
  expect((await said(page)).at(-1)!.text).toBe('(stop)')
  // Leaving the place ends it.
  await words.getByRole('button', { name: 'Read this label aloud' }).click()
  await page.goto(`${DEV_URL}/#home`)
  await expect(words).toHaveCount(0)
  expect((await said(page)).at(-1)!.text).toBe('(stop)')
})

test('has no listen button without a voice on the device', async ({ page }) => {
  await page.addInitScript(() => {
    speechSynthesis.getVoices = () => []
  })
  await page.goto(LESSON)
  await expect(title(page)).toHaveText('Share it fairly')
  await expect(page.getByRole('button', { name: 'Read aloud' })).toHaveCount(0)
})

test('a worked example is read only as far as it is shown', async ({ page }) => {
  await withVoices(page)
  await withLearner(page, 'k-2')
  await page.goto(LESSON)
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(title(page)).toHaveText('Worked example')
  expect((await said(page)).at(-1)!.text).toBe(
    'A ribbon is cut into 6 equal pieces. What fraction of the ribbon is one piece?',
  )
  await page.getByRole('button', { name: 'Stop reading' }).click()
  expect((await said(page)).at(-1)!.text).toBe('(stop)')
  await page.getByRole('button', { name: 'Show the next step' }).click()
  expect((await said(page)).at(-1)!.text).toBe('Count the equal pieces in the whole ribbon: 6.')
})

test('reading stops at the next question, and the next lesson reads by itself', async ({ page }) => {
  await withVoices(page)
  await withLearner(page, 'k-2')
  await page.goto(`${DEV_URL}/#course=sample-fractions&assessment=unit-check`)
  await page.getByRole('button', { name: 'Start' }).click()
  // A check reads its questions by itself too.
  await expect
    .poll(async () => (await said(page)).at(-1)!.text)
    .toContain('A bar is split into 6 equal parts.')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('heading', { name: /^Question 2/ })).toBeVisible()
  const [stopped, next] = (await said(page)).slice(-2).map(({ text }) => text)
  expect(stopped).toBe('(stop)')
  expect(next).not.toContain('A bar is split into 6 equal parts.')
  await page.getByRole('button', { name: 'Stop reading' }).click()
  expect((await said(page)).at(-1)!.text).toBe('(stop)')
  await page.evaluate(() => {
    location.hash = '#course=sample-fractions&lesson=one-part'
  })
  await expect(title(page)).toHaveText('Share it fairly')
  await expect.poll(async () => (await said(page)).at(-1)!.text).toContain('Four friends share')
})

test('the page does not move under the learner on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 700 })
  await page.goto(LESSON)
  await expect(title(page)).toHaveText('Share it fairly')
  for (let i = 0; i < 7; i++) {
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    expect(await page.evaluate(() => scrollY)).toBe(0)
  }
  await expect(page.getByRole('progressbar')).toBeInViewport()
})

test('a lesson finished in one tab stays finished in the other', async ({ page, context }) => {
  await withLearner(page)
  const other = await context.newPage()
  // Two rooms drawn in software at once take ten times as long, and this is not about 3D.
  await Promise.all([page, other].map(disableWebGL))
  await page.goto(LESSON)
  await expect(title(page)).toHaveText('Share it fairly')
  await other.goto(LESSON)
  await expect(title(other)).toHaveText('Share it fairly')
  for (let i = 0; i < 7; i++) await other.getByRole('button', { name: 'Next', exact: true }).click()
  await other.getByRole('button', { name: 'Finish' }).click()
  await expect(title(other)).toHaveText('Lesson done')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(title(page)).toHaveText('Look')
  await other.goto(`${DEV_URL}/#course`)
  await other.goto(LESSON)
  await expect(title(other)).toHaveText('Share it fairly')
})

test('a learner who is stuck gets an easier question, a hint, an example and a way back', async ({
  page,
}) => {
  // The sample has one check. Give it a second one, and a published lesson on the prerequisite.
  await page.route('**/lessons/one-part.json', async (route) => {
    const lesson = await (await route.fetch()).json()
    const check = lesson.steps.at(-1)
    const rename = (item: { id: string }) => ({ ...item, id: `${item.id}-again` })
    const again = { ...check, id: 'again', item: rename(check.item), others: check.others.map(rename) }
    await route.fulfill({ json: { ...lesson, steps: [...lesson.steps, again] } })
  })
  await page.route('**/content/index.json', async (route) => {
    const index = await (await route.fetch()).json()
    const [course] = index.courses
    course.status = 'published'
    course.skills.push('math.fractions.equal-shares')
    course.activities.push({
      type: 'lesson',
      id: 'equal',
      title: 'Equal parts',
      minutes: 5,
      skills: ['math.fractions.equal-shares'],
    })
    await route.fulfill({ json: index })
  })
  await withLearner(page)
  await page.goto(LESSON)
  await expect(title(page)).toHaveText('Share it fairly')
  const next = page.getByRole('button', { name: 'Next', exact: true })
  const miss = async () => {
    await page.locator('input[value="b"]').check({ force: true })
    await page.getByRole('button', { name: 'Check my answer' }).click()
  }
  for (let i = 0; i < 7; i++) await next.click()
  await expect(page.locator('.item-prompt')).toContainText('A pizza')
  await miss()
  await miss()
  await next.click()
  await expect(page.locator('.item-prompt')).toContainText('A sandwich')
  await expect(page.locator('.lesson-hints li')).toHaveCount(1)
  await miss()
  await expect(page.locator('.lesson-ways button').first()).toHaveText('Worked example')
  await expect(page.getByRole('button', { name: 'Check my answer' })).toBeVisible()
  await miss()
  await expect(page.getByRole('link', { name: 'Go back a step: Equal parts' })).toBeVisible()
  // The place is saved in the background. Wait for it, as a reload this soon would come first.
  await expect
    .poll(() => savedChecks(page))
    .toMatchObject({ again: { review: 'math.fractions.equal-shares' } })
  await page.reload()
  await expect(page.locator('.item-prompt')).toContainText('A sandwich')
  await expect(page.getByRole('link', { name: 'Go back a step: Equal parts' })).toBeVisible()
})

test('a typed answer that shows a common mistake gets the feedback for it', async ({ page }) => {
  await page.route('**/lessons/one-part.json', async (route) => {
    const lesson = await (await route.fetch()).json()
    const check = lesson.steps.find((step: { type: string }) => step.type === 'check')
    const { options: _, ...item } = check.item
    const feedback = 'You turned it around. The number of equal parts goes on the bottom.'
    delete check.others // questions it could show instead
    check.item = { ...item, type: 'numeric', answer: '1/8', mistakes: [{ answer: 8, feedback }] }
    await route.fulfill({
      json: { ...lesson, steps: [check, ...lesson.steps.filter((s: object) => s !== check)] },
    })
  })
  await page.goto(LESSON)
  await page.getByRole('textbox').fill('8/1')
  await page.getByRole('button', { name: 'Check' }).click()
  await expect(page.locator('.note:focus')).toContainText(
    'Not yet. Have another look. You turned it around.',
  )
})

for (const flat of [false, true])
  test(`a picture opens large and closes by keyboard${flat ? ', in flat view' : ''}`, async ({ page }) => {
    if (flat) await disableWebGL(page)
    await page.goto(LESSON)
    await expect(title(page)).toHaveText('Share it fairly')
    await page.getByRole('button', { name: 'Next' }).click()
    const button = page.getByRole('button', { name: 'See it large' })
    const small = (await page.locator('.lesson img').boundingBox())!
    await button.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Large picture' })
    await expect(dialog.getByRole('img')).toBeInViewport()
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 })
    const large = (await dialog.getByRole('img').boundingBox())!
    expect(large.width).toBeGreaterThan(small.width)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(button).toBeFocused()
    await expect(title(page)).toHaveText('Look')
    await page.locator('.lesson img').click()
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(button).toBeFocused()
  })

/** Shape of the picture, and the screen. The last two are a phone on its side and a laptop at 400% zoom. */
for (const [width, height, screen] of [
  [610, 175, undefined],
  [340, 244, undefined],
  [610, 175, { width: 800, height: 360 }],
  [340, 244, { width: 320, height: 256 }],
] as const)
  test(`a ${width} by ${height} picture is large ${screen ? `at ${screen.width} by ${screen.height}` : 'on this screen'}`, async ({
    page,
  }) => {
    if (screen) await page.setViewportSize(screen)
    await page.route('**/media/four-parts.svg', (route) =>
      route.fulfill({
        contentType: 'image/svg+xml',
        body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><path d="M0 0h999v999H0z"/></svg>`,
      }),
    )
    await page.goto(LESSON)
    await page.getByRole('button', { name: 'Next' }).click()
    const small = (await page.locator('.lesson img').boundingBox())!
    await page.getByRole('button', { name: 'See it large' }).click()
    const dialog = page.getByRole('dialog', { name: 'Large picture' })
    const size = async () => (await dialog.getByRole('img').boundingBox())!
    await expect.poll(async () => (await size()).height).toBeGreaterThanOrEqual(239)
    const large = await size()
    expect(large.width).toBeGreaterThan(small.width)
    expect(large.width / large.height).toBeCloseTo(width / height, 1)
    // Only the picture scrolls sideways, and it does so by keyboard too.
    expect(await dialog.evaluate((box) => box.scrollWidth <= box.clientWidth)).toBe(true)
    const frame = dialog.getByRole('group', { name: 'Picture, scrolls sideways' })
    if (large.width <= (await dialog.boundingBox())!.width) return expect(frame).toHaveCount(0)
    await frame.focus()
    // The browser can drop a key press while the dialog is still moving in.
    await expect
      .poll(async () => {
        await page.keyboard.press('ArrowRight')
        return frame.evaluate((box) => box.scrollLeft)
      })
      .toBeGreaterThan(0)
  })

for (const [ageBand, how] of [
  ['k-2', 'by itself'],
  ['6-8', 'with the button'],
] as const)
  test(`a lab step counts as heard when it was read aloud ${how}`, async ({ page }) => {
    await withVoices(page)
    await withLearner(page, ageBand)
    await page.goto(`${DEV_URL}/#course=sample-fractions&lab=fraction-strips`)
    await expect(page.locator('[data-scene=ready]')).toBeVisible(ON_A_BUSY_MACHINE)
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    const look = (id: string) => page.locator(`.env-actions [data-action="inspect:${id}"]`).press('Enter')
    const lab = page.locator('.lab')
    await look('whole')
    await expect(lab.locator('h2')).toHaveText('Look at a one-fourth strip.')
    if (ageBand === '6-8') await lab.getByRole('button', { name: 'Read aloud' }).click()
    await expect(lab.getByRole('button', { name: 'Stop reading' })).toBeVisible()
    await look('fourths')
    await expect
      .poll(async () =>
        (await recorded(page)).filter(({ verb }) => verb === 'performed').map(({ readAloud }) => readAloud),
      )
      .toEqual([ageBand === 'k-2', true])
  })

const spoken = async (page: Page) => (await said(page)).filter(({ text }) => text !== '(stop)')

/** A learner whose reading is far below the grade of the check. */
async function withWeakReader(page: Page) {
  await withLearner(page)
  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const { id } = await store.activeProfile()
    const file = await (await fetch('/content/skills/ela.json')).json()
    const skill = file.skills.find(
      ({ aptitudes }: { aptitudes: { verbal?: number } }) => aptitudes.verbal! >= 0.6,
    ).id
    const now = Date.now()
    const time = { lastSeen: now, updated: now, lastSuccess: 0, successDays: 0, halfLife: 7 }
    const low = { ability: -5, uncertainty: 0.4, startAbility: -5, startUncertainty: 1 }
    await store.saveEngine(id, {
      mastery: [{ skill, ...low, ...time, attempts: 12, information: 6, weighted: 6 }],
    })
    store.close()
  })
}
const toCheck = async (page: Page) => {
  await page.goto(LESSON)
  await expect(title(page)).toBeVisible()
  const offer = page.getByRole('group', { name: 'Reading aloud' })
  for (let i = 0; i < 12 && !(await page.getByRole('button', { name: 'Check my answer' }).isVisible()); i++)
    await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Check my answer' })).toBeVisible()
  return offer
}

/** The place on the open step is on the device. */
const saved = async (page: Page) => {
  const step = await page.evaluate(() => {
    const words = document.querySelector('.lesson')!.textContent!.match(/Step (\d+) of/)!
    return Number(words[1])
  })
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const path = '/src/app/storage/store.ts'
        const { openStore } = await import(/* @vite-ignore */ path)
        const store = await openStore()
        const { id } = await store.activeProfile()
        const [{ state, course, activity }] = await store.bookmarks(id)
        store.close()
        const lesson = await (await fetch(`/content/courses/${course}/lessons/${activity}.json`)).json()
        return lesson.steps.findIndex((one: { id: string }) => one.id === state.step) + 1
      }),
    )
    .toBe(step)
}

test('a weak reader is asked whether to hear a check, and can ask for it always', async ({ page }) => {
  await disableWebGL(page)
  await withVoices(page)
  await withWeakReader(page)
  const offer = await toCheck(page)
  await expect(offer).toContainText('Would you like to hear this question?')
  expect(await spoken(page)).toEqual([])
  await offer.getByRole('button', { name: 'Always' }).press('Enter')
  await expect(offer).toHaveCount(0)
  await expect(title(page)).toBeFocused()
  expect(await spoken(page)).toHaveLength(1)
  await expect(page.getByText('Questions are read to you from now on.')).toBeVisible()
  await page.goto(`${DEV_URL}/#settings`)
  await expect(page.getByRole('radio', { name: 'On', exact: true }).first()).toBeVisible()
})

test('a no to hearing a check counts for the lesson, and other learners are not asked', async ({
  page,
}) => {
  await disableWebGL(page)
  await withVoices(page)
  await withWeakReader(page)
  const offer = await toCheck(page)
  await offer.getByRole('button', { name: 'No' }).click()
  await expect(offer).toHaveCount(0)
  await page.locator('.lesson-actions').getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Check my answer' })).toBeVisible()
  await expect(offer).toHaveCount(0)
  await saved(page)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Check my answer' })).toBeVisible()
  await expect(offer).toHaveCount(0)
  expect(await spoken(page)).toEqual([])
})

test('a check that was heard stays heard, and is not offered again', async ({ page }) => {
  await disableWebGL(page)
  await withVoices(page)
  await withWeakReader(page)
  const offer = await toCheck(page)
  await offer.getByRole('button', { name: 'Yes' }).click()
  await expect.poll(async () => (await spoken(page)).length).toBe(1)
  await expect(title(page)).toBeFocused()
  await page.locator('.lesson-actions').getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Check my answer' })).toBeVisible()
  await expect(offer).toHaveCount(0)
})

test('an assessment opens while the engine is still loading', async ({ page }) => {
  await disableWebGL(page)
  await withWeakReader(page)
  await page.route('**/content/skills/**', () => {}) // never answers
  await page.goto(`${DEV_URL}/#course=sample-fractions&assessment=unit-check`)
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
})

test('a family can say no to a task for a helper, and the lesson is finished without it', async ({
  page,
}) => {
  await disableWebGL(page)
  await withLearner(page)
  await page.route('**/lessons/tell-a-helper.json', async (route) => {
    const response = await route.fetch()
    const lesson = await response.json()
    Object.assign(lesson.steps.at(-1), { grownUp: 'home', optional: true })
    await route.fulfill({ response, json: lesson })
  })
  await page.route('**/content/index.json', async (route) => {
    const response = await route.fetch()
    const index = await response.json()
    for (const { activities } of index.courses)
      for (const activity of activities) if (activity.id === 'tell-a-helper') activity.optional = true
    await route.fulfill({ response, json: index })
  })
  const course = `${DEV_URL}/#course=sample-fractions`
  await page.goto(course)
  await expect(page.getByText('The course can be finished without it.')).toBeVisible()
  await expect(page.getByText('The course is not finished before that.')).toHaveCount(0)
  await page.getByRole('link', { name: /Tell someone about fourths.*leave it out/ }).click()
  const press = (name: string) => page.getByRole('button', { name, exact: true }).press('Enter')
  await press('Next')
  await press('Next')
  await expect(page.getByText('a grown-up who takes care of you at home')).toBeVisible()
  await press('Leave it out')
  await expect(title(page)).toHaveText('Lesson done')
  await expect(page.getByText('You left this task out, and that is fine.')).toBeVisible()
  await expect(page.getByText('You told someone')).toHaveCount(0)
  await expect
    .poll(async () => (await recorded(page)).map(({ verb }) => verb), ON_A_BUSY_MACHINE)
    .toEqual(['started', 'completed'])
  await page.goto(course)
  await expect(page.getByRole('link', { name: /Tell someone about fourths/ })).toBeVisible()
  await expect(page.getByText('The course can be finished without it.')).toHaveCount(0)
})

test('a helper checks a task from a list, and the lesson stays open until then', async ({ page }) => {
  await disableWebGL(page)
  await withLearner(page)
  const course = `${DEV_URL}/#course=sample-fractions`
  await page.goto(`${course}&lesson=tell-a-helper`)
  const press = (name: string) => page.getByRole('button', { name, exact: true }).press('Enter')
  const finish = page.getByRole('button', { name: 'Finish', exact: true })
  await press('Next')
  await press('Next')
  await expect(title(page)).toHaveText('Tell your helper')
  await expect(page.getByText('a teacher or someone in your class')).toBeVisible()
  await expect(finish).toHaveCount(0)

  // Nobody is there now
  await press('Keep it for later')
  await expect(page.getByText('The course is not finished before that.')).toBeVisible()
  await page.getByRole('link', { name: /Tell someone about fourths.*You need a helper/ }).click()
  await expect(title(page)).toHaveText('Tell your helper')

  // Nothing ticked is no try. The helper ticks with the keyboard. One point that must be there is missing
  await press('My helper is here')
  await expect(page.getByRole('heading', { name: 'For the helper' })).toBeFocused()
  await expect(page.getByRole('button', { name: 'That is all I saw' })).toBeDisabled()
  const tick = (name: RegExp) => page.getByRole('checkbox', { name }).press('Space')
  await tick(/what the whole is/)
  await tick(/one fourth/)
  await tick(/Answered/)
  await press('That is all I saw')
  await expect(page.locator('.lesson-helper .note')).toBeFocused()
  await expect(page.locator('.lesson-missing li')).toHaveCount(1)
  await press('See again: A clear talk')
  await expect(title(page)).toHaveText('A clear talk')
  await press('Next')

  await press('My helper is here')
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0)
  await tick(/what the whole is/)
  await tick(/parts are equal/)
  await tick(/one fourth/)
  await press('That is all I saw')
  await expect(title(page)).toHaveText('Lesson done')
  await expect(page.getByText('Done. Your helper saw 3 of 4.')).toBeVisible()
  await expect
    .poll(async () => (await recorded(page)).map(({ verb }) => verb), ON_A_BUSY_MACHINE)
    .toEqual(['started', 'left', 'answered', 'answered', 'completed'])
  await page.goto(course)
  await expect(page.getByRole('link', { name: /Tell someone about fourths/ })).toBeVisible()
  await expect(page.getByText('The course is not finished before that.')).toHaveCount(0)
})
