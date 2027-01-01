import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { DEV_URL, expect, test } from './helpers'

const read = { source: 'https://education.example.gov/facts', checked: '2020-01-31' }
const none = { status: 'none', ...read }
/** A made-up state file, so that the test does not change with the facts. Vermont has what was not found. */
const facts = (id: string, name: string, over: object = {}) => ({
  id,
  name,
  agency: { name: `${name} Education Agency`, link: 'https://education.example.gov/', ...read },
  standards: {
    math: {
      status: 'found',
      documents: [
        {
          title: 'Math for grades 3 to 5',
          link: 'https://education.example.gov/math',
          grades: [3, 4, 5],
          relation: 'own',
          missing: ['adopted'],
          ...read,
        },
      ],
    },
    ...Object.fromEntries(
      ['ela', 'science', 'social-studies', 'arts', 'computing', 'personal-finance', 'practical'].map((subject) => [
        subject,
        none,
      ]),
    ),
  },
  tests: {
    status: 'found',
    tests: [
      {
        id: 'a',
        name: 'Grade 3 test',
        link: read.source,
        subjects: ['math'],
        grades: [3],
        schoolYear: '2026-27',
        ...read,
      },
      {
        id: 'b',
        name: 'Grade 8 test',
        link: read.source,
        subjects: ['science'],
        grades: [8],
        schoolYear: '2026-27',
        ...read,
      },
    ],
  },
  graduation: {
    status: 'found',
    diplomas: [
      {
        name: 'Standard diploma',
        decidedBy: 'state',
        classOf: 2030,
        unit: 'credits',
        total: 22,
        test: 'none',
        ...read,
      },
    ],
  },
  ...over,
})
const LEFT = {
  ut: {
    math: [
      { grades: [3], total: 10, left: { deepen: 3, 'no-course': 1 } },
      { grades: [6, 7, 8], total: 2, left: { 'state-only': 2 } },
    ],
  },
}
const LIST = {
  tx: facts('tx', 'Texas'),
  ut: facts('ut', 'Utah', {
    standards: {
      ...facts('ut', 'Utah').standards,
      science: { status: 'not-found', looked: [read.source], checked: '2026-12-27' },
    },
    coverage: {
      compared: '2026-12-28',
      subjects: {
        math: [
          {
            grades: [3],
            document: { title: 'Math, 2016', link: 'https://education.example.gov/2016' },
            older: true,
            total: 10,
            covered: 6,
            part: 1,
            missing: ['3.OA.1', '3.OA.2'],
            courses: [{ id: 'fractions', title: 'Fractions' }],
          },
          {
            grades: [6, 7, 8],
            document: { title: 'Math, 2016', link: 'https://education.example.gov/2016' },
            total: 2,
            covered: 0,
            part: 0,
            missing: ['6.A', '7.A'],
            courses: [],
          },
        ],
      },
    },
  }),
  vt: facts('vt', 'Vermont', {
    graduation: { status: 'not-found', looked: [read.source], checked: '2026-12-27' },
  }),
}

const serve = (page: Page, body: object = LIST) =>
  page.route('**/content/states.json', (route) => route.fulfill({ json: body }))
const open = (page: Page) => page.goto(`${DEV_URL}/#settings=states`)
const state = (page: Page) => page.getByLabel('State', { exact: true })
const heading = (page: Page, name: string, level?: number) =>
  page.getByRole('heading', { name, level, exact: true })

test('a parent finds what a state asks for, before anyone is set up', async ({ page }) => {
  await serve(page)
  await page.goto(`${DEV_URL}/#settings`)
  await page.getByRole('link', { name: 'How our courses fit your state' }).click()
  await expect(heading(page, 'State standards', 1)).toBeVisible()
  await expect(state(page)).toHaveValue('')
  await expect(state(page).getByRole('option')).toHaveCount(52)
  await expect(page.getByText('No state has approved or endorsed this app.')).toBeVisible()

  await state(page).focus()
  await page.keyboard.type('Texas')
  await expect(heading(page, 'What Texas tests', 2)).toBeVisible()
  await expect(state(page)).toBeFocused()
  await expect(page.getByRole('status').filter({ hasText: 'Texas: the facts are below.' })).toBeAttached()
  await expect(page.getByText('We have not compared our courses with this state yet.')).toBeVisible()
  await expect(page.getByText('more than a year ago, the oldest on January 31, 2020')).toBeVisible()

  const math = page.getByRole('button', { name: 'Math', exact: true })
  await expect(page.getByText('Written by the state itself.')).toBeHidden()
  await math.press('Enter')
  await expect(math).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByText('Written by the state itself.')).toBeVisible()
  await expect(
    page.getByText('We did not find on the state’s pages: the year it was adopted.'),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: /^Read the state standards/ })).toHaveAttribute(
    'href',
    'https://education.example.gov/math',
  )
})

test('the grades narrow down standards and tests', async ({ page }) => {
  await serve(page)
  await open(page)
  await state(page).selectOption('Texas')
  await expect(heading(page, 'Grade 3 test')).toBeVisible()
  await page.getByRole('button', { name: 'English', exact: true }).click()
  await page.getByLabel('Grades', { exact: true }).selectOption('6-8')
  await expect(page.getByText('Shown for grades 6-8.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'English', exact: true })).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  await expect(page.getByRole('status').filter({ hasText: 'Texas, grades 6-8' })).toBeAttached()
  await expect(heading(page, 'Grade 3 test')).toBeHidden()
  await expect(heading(page, 'Grade 8 test')).toBeVisible()
  await expect(page.getByText('None for these grades')).toBeVisible()
})

test('missing facts and states without facts say so', async ({ page }) => {
  await serve(page)
  await open(page)
  await state(page).selectOption('Vermont')
  await expect(
    page.getByText('We did not find this on the state’s own pages. Ask your school.'),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: /^Where we looked/ })).toBeVisible()
  await expect(page.getByText('Looked for on December 27, 2026.')).toBeVisible()
  await state(page).selectOption('Ohio')
  await expect(page.getByText('We have not read the pages of Ohio yet.')).toBeVisible()
  await expect(page.getByText('Vermont Education Agency')).toBeHidden()
})

test('the choice is not in the address, in storage or in a request, and is forgotten', async ({ page }) => {
  await serve(page)
  const requests: string[] = []
  await open(page)
  await expect(state(page)).toBeVisible()
  await page.waitForLoadState('networkidle')
  page.on('request', (request) => requests.push(request.url()))
  await state(page).selectOption('Texas')
  await expect(heading(page, 'Texas', 2)).toBeVisible()
  expect(requests).toEqual([])
  expect(new URL(page.url()).hash).toBe('#settings=states')
  const kept = await page.evaluate(async () => {
    const names = (await indexedDB.databases()).map(({ name }) => name!)
    const rows: unknown[] = [{ ...localStorage }, { ...sessionStorage }, history.state]
    for (const name of names) {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(name)
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
      for (const table of db.objectStoreNames)
        rows.push(
          await new Promise((resolve, reject) => {
            const all = db.transaction(table).objectStore(table).getAll()
            all.onsuccess = () => resolve(all.result)
            all.onerror = () => reject(all.error)
          }),
        )
      db.close()
    }
    return JSON.stringify(rows)
  })
  expect(kept).not.toMatch(/texas|"tx"/i)
  await page.reload()
  await expect(state(page)).toHaveValue('')
})

test('without a connection the page says so and tries again', async ({ page }) => {
  await page.route('**/content/states.json', (route) => route.abort())
  await open(page)
  await state(page).selectOption('Texas')
  await expect(page.getByText('The state facts did not load.').first()).toBeVisible()
  await page.unroute('**/content/states.json')
  await serve(page)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(heading(page, 'What Texas tests')).toBeVisible()
})

test('on paper every subject is open and links are written out', async ({ page }) => {
  await serve(page)
  await open(page)
  await state(page).selectOption('Texas')
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByText('Written by the state itself.')).toBeVisible()
  await expect(state(page)).toBeHidden()
  const written = await page
    .getByRole('link', { name: /^Read the state standards/ })
    .evaluate((link) => getComputedStyle(link, '::after').content)
  expect(written).toContain('education.example.gov/math')
})

test('a compared state shows what is covered, what is missing and by which courses', async ({ page }) => {
  await serve(page)
  const asked: string[] = []
  await page.route('**/content/standards-left.json*', (route) => {
    asked.push(new URL(route.request().url()).pathname)
    return route.fulfill({ json: LEFT })
  })
  await open(page)
  await state(page).selectOption('Utah')
  await expect(heading(page, 'How our courses fit Utah', 2)).toBeVisible()
  await expect(page.getByText('We have not compared our courses with this state yet.')).toBeHidden()
  await expect(page.getByText('We are still comparing our courses')).toBeVisible()
  const math = page
    .locator('.state-opening')
    .filter({ has: page.getByRole('button', { name: 'Math', exact: true }) })
  await expect(math.getByText('Partly').first()).toBeVisible()
  await expect(
    math.getByText('6 of 12 state standards covered, 1 in part, 4 not covered yet, 1 not checked yet.'),
  ).toBeVisible()
  await expect(math.getByText('Not compared yet: grades 4 and 5.')).toBeVisible()
  await expect(math.getByText('Compared with an older version of the state standards.')).toBeVisible()
  await math.getByRole('button').click()
  await expect(math.getByRole('heading', { name: 'Grades 6 to 8' })).toBeVisible()
  await expect(math.getByText('Not covered yet: 3.OA.1, 3.OA.2')).toBeVisible()
  await expect(math.getByText('The state has a newer version of this document.')).toBeVisible()
  await expect(math.getByRole('link', { name: 'Fractions' })).toHaveAttribute('href', '#course=fractions')

  const table = page.getByRole('table')
  if (page.viewportSize()!.width < 900) await expect(table).toBeHidden()
  else {
    const row = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Math' }) })
    await expect(row.getByRole('cell')).toHaveText([
      'No state standards',
      'Partly',
      'Not covered yet',
      'No state standards',
    ])
    const science = table
      .getByRole('row')
      .filter({ has: page.getByRole('rowheader', { name: 'Science', exact: true }) })
    await expect(science.getByRole('cell')).toHaveText(Array(4).fill('Not found'))
  }

  // What is left comes with its own file, and only when it is opened.
  expect(asked).toEqual([])
  const left = page
    .locator('.state-opening')
    .filter({ has: page.getByRole('button', { name: 'What is left', exact: true }) })
  await left.getByRole('button').press('Enter')
  await expect(left.getByText('6 of 12 are left:')).toBeVisible()
  await expect(
    left.getByText('Grade 3: 4 of 10 left. 3 need a course that goes deeper and 1 needs a new course.'),
  ).toBeVisible()
  await expect(left.getByText('do not rank states by these numbers')).toBeVisible()
  expect(asked).toHaveLength(1)
  expect(asked[0]).not.toMatch(/ut|utah/i)

  // The WCAG checks of every screen use the real facts, where nothing may be missing.
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  await page.getByLabel('Grades', { exact: true }).selectOption('6-8')
  await expect(math.getByText('0 of 2 state standards covered, 2 not covered yet.').first()).toBeVisible()
  await expect(page.getByText('We are still comparing our courses')).toBeHidden()
  await expect(table).toBeHidden()
})
