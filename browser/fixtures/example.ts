import type { Page } from '@playwright/test'
import type { FieldList } from '../../src/schema/content-index.ts'
import type { Example, Industry } from '../../src/schema/fields.ts'

/** A made-up example, so that the tests do not change with the content. */
export const EXAMPLE: Example = {
  id: 'cut-the-boards',
  title: 'How many equal shelves come out of one board?',
  industry: 'construction',
  skills: ['math.fractions.unit-fractions'],
  scenario: 'A carpenter cuts one long board into equal shelves. Wood that is left over is **waste**.',
  input: {
    ask: 'How many shelves does the carpenter need?',
    options: [
      { label: '2 shelves', result: 1, familiar: 1, says: 'With two shelves, both ways waste the same.' },
      { label: '3 shelves', result: 2, familiar: 12.5, says: 'Thirds are hard to guess by eye.' },
      { label: '4 shelves', result: 3, familiar: 8, says: 'Each cut turns a little wood into dust.' },
    ],
  },
  outcome: { name: 'Wood wasted', unit: 'inches', better: 'less' },
  method: { name: 'Fractions', about: 'Divide the length of the board into equal parts, then cut.' },
  familiar: { name: 'By eye', about: 'Cut where it looks about right, and trim until the shelves match.' },
  leavesOut: ['Boards have knots and cracks to cut around.', 'Some shelves are not the same length.'],
  numbers: 'made-up',
}

const industry: Industry = {
  id: 'construction',
  title: 'Construction',
  summary: 'Builds homes, roads and bridges.',
  group: 'build',
  icon: 'tool',
  jobs: [{ code: '47-2031', title: 'Carpenters', level: 'technician' }],
  days: { technician: 'Measures, cuts and joins wood.' },
  naics: ['23'],
}
const FIELDS: FieldList = { fields: [], industries: [industry], need: [], drivers: [], sources: {} }

/** Adds the example to the sample course. */
export async function serveExample(page: Page, example: Example = EXAMPLE) {
  await page.route('**/content/index.json', async (route) => {
    const response = await route.fetch()
    const index = await response.json()
    const course = index.courses.find(({ id }: { id: string }) => id === 'sample-fractions')
    course.examples = [{ id: EXAMPLE.id, title: EXAMPLE.title, industry: EXAMPLE.industry }]
    await route.fulfill({ json: index })
  })
  await page.route('**/content/fields.json', (route) => route.fulfill({ json: FIELDS }))
  await page.route(`**/content/courses/sample-fractions/examples/${EXAMPLE.id}.json`, (route) =>
    route.fulfill({ json: example }),
  )
}
