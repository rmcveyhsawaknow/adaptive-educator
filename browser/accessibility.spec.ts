import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import lesson from '../content/courses/energy-moves/lessons/follow-the-energy.json' with { type: 'json' }
import { EXAMPLE, serveExample } from './fixtures/example'
import { serveFields } from './fixtures/fields'
import { DEV_URL, expect, test } from './helpers'

// Checks every screen, and every kind of lesson step and question, against WCAG 2.2 AA. What a machine cannot
// check is in docs/quality/accessibility.md. Add new screens here.

const COURSE = '#course=sample-fractions'
const STRIPS = `${COURSE}&lab=fraction-strips`
const CIRCUIT = '#course=electric-circuits&lab=push-and-flow-lab'
const LESSON = `${COURSE}&lesson=one-part`
const HELPER = `${COURSE}&lesson=tell-a-helper`
const ASSESSMENT = `${COURSE}&assessment=unit-check`
/** How many steps of the lesson come before the engine. The first is a question, which can be left open. */
const ENGINE_STEP = lesson.steps.findIndex(({ type }) => type === 'scene')
const press = async (page: Page, name: string, times = 1) => {
  for (let i = 0; i < times; i++) await page.getByRole('button', { name, exact: true }).click()
}
const question = (number: number) => async (page: Page) => {
  await press(page, 'Start')
  await press(page, 'Next', number - 1)
}

const act = (page: Page, id: string) => page.locator(`.env-actions [data-action="${id}"]`).press('Enter')

/** A circuit with the power on and one measurement in the notebook. */
async function measureCurrent(page: Page) {
  await press(page, 'Start')
  await act(page, 'pick-up:small-resistor')
  await act(page, 'receive:board')
  await page.getByRole('slider', { name: 'Voltage' }).fill('2')
  await press(page, 'Check')
  await act(page, 'switch.on:supply')
  await act(page, 'pick-up:amp-meter')
  await act(page, 'measure:small-resistor')
  await expect(page.getByRole('cell', { name: '20.0 mA' })).toBeVisible()
}

async function finishStrips(page: Page) {
  await press(page, 'Start')
  await act(page, 'inspect:whole')
  await act(page, 'inspect:fourths')
  for (const id of ['fourths', 'fourths-2', 'fourths-3', 'fourths-4']) {
    await act(page, `pick-up:${id}`)
    await act(page, 'receive:whole')
  }
  await act(page, 'pick-up:fourths')
  await act(page, 'put-back:fourths')
  await act(page, 'pick-up:whole')
  await act(page, 'measure:fourths')
  await expect(page.getByRole('heading', { name: 'Lab done' })).toBeVisible()
}

/** Address, and what to press there. */
const SCREENS: Record<string, [string, ((page: Page) => Promise<void>)?]> = {
  home: ['#home'],
  setup: ['#onboarding'],
  placement: ['#placement'],
  today: ['#plan'],
  courses: ['#course'],
  'courses by industry': [
    '#course',
    async (page) => {
      await page.getByRole('radio', { name: 'Industry' }).check()
      await page.locator('.browse-group summary').first().click()
    },
  ],
  labs: ['#labs'],
  'labs of one interest': ['#labs', (page) => page.locator('.place-tile').first().click()],
  'labs by subject': [
    '#labs',
    async (page) => {
      await page.getByRole('radio', { name: 'Subject' }).check()
      await page
        .getByRole('button', { name: /^Show all/ })
        .first()
        .click()
    },
  ],
  'labs after a search': ['#labs', (page) => page.getByLabel('Search labs').fill('fraction')],
  course: [COURSE],
  'industry example': [`${COURSE}&example=${EXAMPLE.id}`],
  strengths: ['#strengths'],
  'strengths for grown-ups': ['#strengths=grown-ups'],
  'progress report': ['#strengths=report'],
  portfolio: ['#strengths=portfolio'],
  paths: ['#pathway'],
  'fields and industries': ['#fields=grown.ups'],
  'fields as a list': ['#fields=grown.ups', (page) => press(page, 'Show as a list')],
  'need for people': ['#fields=grown.ups', (page) => page.getByRole('radio', { name: 'Need' }).check()],
  'one field': ['#fields=building-trades'],
  'one field with its need': [
    '#fields=grown.building-trades',
    async (page) => {
      await page.locator('.need summary').first().click()
    },
  ],
  'one industry': ['#fields=industry.energy'],
  'standards and alignment': ['#standards'],
  settings: ['#settings'],
  'my data': ['#settings=data'],
  offline: ['#settings=offline'],
  accessibility: ['#settings=accessibility'],
  'state standards': [
    '#settings=states',
    async (page) => {
      await page.getByLabel('State', { exact: true }).selectOption('Texas')
      await press(page, 'Math')
      await press(page, 'Foundation High School Program')
    },
  ],
  'a wrong address': ['#nowhere'],
  'a task for a helper': [HELPER, (page) => press(page, 'Next', 2)],
  'the list for a helper': [
    HELPER,
    async (page) => {
      await press(page, 'Next', 2)
      await press(page, 'My helper is here')
    },
  ],
  'what a helper missed': [
    HELPER,
    async (page) => {
      await press(page, 'Next', 2)
      await press(page, 'My helper is here')
      await page.getByRole('checkbox').first().press('Space')
      await press(page, 'That is all I saw')
    },
  ],
  'a large picture': [
    LESSON,
    async (page) => {
      await press(page, 'Next')
      await press(page, 'See it large')
    },
  ],
  lab: [STRIPS],
  'lab step with a hint': [
    STRIPS,
    async (page) => {
      await press(page, 'Start')
      await act(page, 'inspect:whole')
      await act(page, 'inspect:fourths')
      await press(page, 'Hint')
    },
  ],
  'lab with a measurement': [CIRCUIT, measureCurrent],
  'lab stopped at a hazard': [
    CIRCUIT,
    async (page) => {
      await measureCurrent(page)
      await act(page, 'put-back:amp-meter')
      await act(page, 'disconnect:small-resistor')
      await expect(page.getByRole('heading', { name: /^Stop\./ })).toBeVisible()
    },
  ],
  'lab result': [STRIPS, finishStrips],
  'lab with a study model': [
    '#course=from-cells-to-bodies&lab=inside-the-heart',
    async (page) => {
      await press(page, 'Start')
      await act(page, 'inspect:heart')
      await act(page, 'choose.view.cutaway:heart')
    },
  ],
  'lesson with a study model': [
    '#course=energy-moves&lesson=follow-the-energy',
    async (page) => {
      await press(page, 'Next', ENGINE_STEP)
      await expect(page.getByText('A spark sets fire to the fuel')).toBeVisible()
    },
  ],
  ...Object.fromEntries(
    Array.from({ length: 8 }, (_, i) => [
      `lesson step ${i + 1}`,
      [LESSON, (page: Page) => press(page, 'Next', i)],
    ]),
  ),
  'assessment start': [ASSESSMENT],
  ...Object.fromEntries(
    Array.from({ length: 7 }, (_, i) => [`question ${i + 1}`, [ASSESSMENT, question(i + 1)]]),
  ),
  'questions left blank': [
    ASSESSMENT,
    async (page) => {
      await question(7)(page)
      await press(page, 'Finish')
    },
  ],
  'assessment result': [
    ASSESSMENT,
    async (page) => {
      await question(7)(page)
      await press(page, 'Finish')
      await press(page, 'Hand in anyway')
    },
  ],
  'report a problem': ['#settings', (page) => press(page, 'Report a problem')],
}

/** Sets the look directly, because opening every screen again for each one takes too long. */
const look = (page: Page, values: Record<string, string>) =>
  page.evaluate((values) => void Object.assign(document.documentElement.dataset, values), values)

for (const [name, [address, act]] of Object.entries(SCREENS))
  test(`${name} passes WCAG 2.2 AA checks, also zoomed in`, async ({ page }, { project }) => {
    test.skip(project.name === 'phone', 'It sets its own sizes, so one run is enough')
    await page.emulateMedia({ reducedMotion: 'reduce' }) // colors that fade would be measured halfway
    await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
    await page.evaluate(async () => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand: '3-5' })
      await store.setPreferences(id, { flatView: true })
      store.close()
    })
    if (address.includes('&example=')) await serveExample(page)
    if (address.startsWith('#fields')) await serveFields(page)
    await page.goto(`${DEV_URL}/${address}`)
    await expect(page.locator('h1')).not.toHaveText(/^(Opening…)?$/)
    await act?.(page)
    await expect(page.locator('.loading, [data-scene=loading]')).toHaveCount(0)
    // The areas to press on a picture have no size until it is there.
    // Pictures outside the screen load only when somebody scrolls to them.
    await page.waitForFunction(() =>
      [...document.images].every(
        (image) =>
          image.complete ||
          (image.loading === 'lazy' &&
            (image.getBoundingClientRect().top > window.innerHeight ||
              image.getBoundingClientRect().bottom < 0)),
      ),
    )

    for (const theme of ['light', 'dark'])
      for (const contrast of ['normal', 'more']) {
        await look(page, { theme, contrast })
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze()
        const found = violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => `${id}: ${target}`))
        expect(found, `${theme}, ${contrast} contrast`).toEqual([])
      }

    // Zoomed to 400% (WCAG 1.4.10), with the largest text and wide spacing (1.4.12).
    await page.setViewportSize({ width: 320, height: 256 })
    await look(page, { band: 'k-2' })
    await page.addStyleTag({
      content: `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }
        p { margin-block-end: 2em !important }`,
    })
    const wide = await page.evaluate(() =>
      [...document.querySelectorAll('html, .scene-panel, dialog')]
        .filter((box) => box.scrollWidth > box.clientWidth)
        .map((box) => `${box.tagName}.${box.className} is ${box.scrollWidth - box.clientWidth}px too wide`),
    )
    expect(wide).toEqual([])
  })

test('every button has a name while the room is still opening', async ({ page }) => {
  await page.route('**/env/place-view.ts*', () => {}) // never answers, like a very slow network
  await page.goto(`${DEV_URL}/${STRIPS}`)
  await expect(page.locator('[data-scene=loading]')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
  const { violations } = await new AxeBuilder({ page }).withRules(['button-name']).analyze()
  expect(violations).toEqual([])
})

test('the start and the settings lead to the accessibility page', async ({ page }) => {
  for (const from of ['#home', '#settings']) {
    await page.goto(`/${from}`)
    await page.getByRole('link', { name: 'Accessibility' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Accessibility')
  }
})

test('a formula has words for a name, not its code', async ({ page }) => {
  await page.goto(`${DEV_URL}/${ASSESSMENT}`)
  await press(page, 'Start')
  for (const name of ['1 over 6', '6 over 1', '1 over 5'])
    await expect(page.getByRole('radio', { name, exact: true })).toBeAttached()
})

test('high contrast mode keeps the shapes that carry meaning', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto(`${DEV_URL}/${LESSON}`)
  await press(page, 'Next', 5)
  // The colors of the device, and not ours or none.
  const system = (name: string) =>
    page.evaluate((name) => {
      const probe = document.body.appendChild(document.createElement('i'))
      probe.style.cssText = `forced-color-adjust: none; background: ${name}`
      const color = getComputedStyle(probe).backgroundColor
      probe.remove()
      return color
    }, name)
  const highlight = await system('Highlight')
  await expect(page.locator('.fraction-bar > .shaded').first()).toHaveCSS('background-color', highlight)
  await expect(page.getByRole('progressbar').locator('.fill')).toHaveCSS('background-color', highlight)
  // Otherwise the browser puts a solid box behind each number, on top of the line between them.
  await press(page, 'Next', 2)
  await expect(page.locator('.math').first()).toHaveCSS('forced-color-adjust', 'none')
})
