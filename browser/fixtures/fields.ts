import type { Page } from '@playwright/test'
import type { FieldList } from '../../src/schema/content-index.ts'
import { needRecords, type Field, type Industry } from '../../src/schema/fields.ts'

const days = {
  technician: 'Checks lines and mends them after a storm.',
  professional: 'Works out how thick a cable has to be.',
}
const jobs: Field['jobs'] = [
  { code: '49-9051', title: 'Line workers', level: 'technician' },
  { code: '17-2071', title: 'Electrical engineers', level: 'professional' },
]
const field = (
  id: string,
  title: string,
  group: Field['group'],
  icon: Field['icon'],
  industries: string[],
): Omit<Field, 'courses' | 'pathways'> => ({
  id,
  title,
  summary: `What people do in ${title.toLowerCase()}.`,
  group,
  icon,
  jobs,
  days,
  industries,
})
const industry = (
  id: string,
  title: string,
  group: Industry['group'],
  icon: Industry['icon'],
): Industry => ({
  id,
  title,
  summary: `What people make in ${title.toLowerCase()}.`,
  group,
  icon,
  jobs,
  days,
  naics: ['22'],
})

/** Made up, so that the tests do not change with the content. Not in the order of the page. */
export const FIELDS: FieldList = {
  fields: [
    field('civil-engineering', 'Civil engineering', 'build', 'path', ['construction', 'energy']),
    field('physics', 'Physics', 'science', 'bolt', ['energy']),
    field('building-trades', 'Building trades', 'build', 'tool', ['construction']),
    field('chemistry', 'Chemistry', 'science', 'flask', ['energy']),
  ],
  industries: [
    industry('energy', 'Energy', 'build', 'sun'),
    industry('construction', 'Construction', 'build', 'tool'),
  ],
  need: [
    ...needRecords({
      id: 'sample',
      title: 'Sample',
      sources: [],
      tables: [
        {
          id: 'jobs',
          about: 'occupation',
          place: 'us',
          from: 2025,
          to: 2035,
          payYear: 2025,
          sources: ['sample/office'],
          rows: [
            {
              code: '49-9051',
              name: 'Line workers',
              employed: 120000,
              projected: 130800,
              changePercent: 9,
              openings: 10700,
              pay: 92560,
              education: 'high-school',
            },
            {
              code: '17-2071',
              name: 'Electrical engineers',
              employed: 180000,
              projected: 194400,
              changePercent: 8,
              openings: 11000,
            },
          ],
        },
      ],
      records: [
        {
          id: 'all',
          name: 'All jobs',
          about: { group: 'all-work' },
          measure: 'change-percent',
          value: 3.1,
          place: 'us',
          when: { from: 2025, to: 2035 },
          kind: 'projection',
          sources: ['sample/totals'],
        },
        {
          id: 'energy-world',
          name: 'Energy workers',
          about: { industry: 'energy' },
          measure: 'employed',
          value: 78_200_000,
          place: 'world',
          when: { year: 2025 },
          kind: 'industry-study',
          sources: ['sample/study'],
        },
      ],
    }),
  ],
  drivers: [
    {
      id: 'old-lines',
      title: 'Old lines are replaced',
      body: 'Many lines are older than they were built for.',
      direction: 'rising',
      place: 'us',
      until: 2050,
      fields: ['building-trades', 'physics'],
      industries: ['energy'],
      sources: ['sample/study'],
    },
  ],
  sources: Object.fromEntries(
    ['office', 'totals', 'study'].map((id) => [
      `sample/${id}`,
      {
        id,
        title: `The ${id} page`,
        publisher: 'Sample Office',
        url: `https://example.org/${id}`,
        accessed: '2026-12-28',
        use: 'reference' as const,
      },
    ]),
  ),
}

/** Puts courses and a path of the app into the made-up fields, and an example into one course. */
export async function serveFields(page: Page, fields: FieldList = FIELDS) {
  await page.route('**/content/index.json', async (route) => {
    const index = await (await route.fetch()).json()
    const card = (list: { id: string; fields?: string[] }[], id: string) =>
      list.find((one) => one.id === id)!
    for (const each of [...index.courses, ...index.pathways]) delete each.fields
    if (fields.fields.length > 0) {
      card(index.courses, 'sample-fractions').fields = ['building-trades']
      Object.assign(card(index.courses, 'energy-moves'), {
        fields: ['physics'],
        examples: [{ id: 'keep-the-lights-on', title: 'Can we keep the lights on?', industry: 'energy' }],
      })
      card(index.pathways, 'welding').fields = ['building-trades']
    }
    await route.fulfill({ json: index })
  })
  await page.route('**/content/fields.json', (route) => route.fulfill({ json: fields }))
}
