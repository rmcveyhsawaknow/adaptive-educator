import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildFields, buildIndex, isShipped, readContentFolder } from '../../scripts/content-files'
import { validateContent } from '../../src/schema/validate'

const COURSE = 'courses/sample-fractions'
const EXAMPLE = `${COURSE}/examples/two-crews.json`

const days = { technician: 'Checks the lines and writes down what is worn.' }
const jobs = [{ code: '49-9051', title: 'Electrical Power-Line Installers', level: 'technician' }]
const field = (id: string) => ({
  id,
  title: id,
  summary: `About ${id}.`,
  group: 'science',
  icon: 'bolt',
  jobs,
  days,
  industries: ['energy'],
  courses: ['sample-fractions'],
})
const record = {
  id: 'line-workers-change',
  name: 'Line workers',
  about: { occupation: '49-9051' },
  measure: 'change-percent',
  value: 6.5,
  place: 'us',
  when: { from: 2025, to: 2035 },
  kind: 'projection',
  sources: ['numbers'],
}
const FILES: Record<string, object> = {
  'fields/electricity.json': field('electricity'),
  'fields/physics.json': field('physics'),
  'industries/energy.json': {
    id: 'energy',
    title: 'Energy',
    summary: 'Makes electricity and brings it to people.',
    group: 'build',
    icon: 'bolt',
    jobs,
    days,
    naics: ['22'],
  },
  'need/sample.json': {
    id: 'sample',
    title: 'Sample numbers',
    sources: [
      {
        id: 'numbers',
        title: 'Numbers',
        publisher: 'Office',
        url: 'https://example.org/numbers',
        accessed: '2026-12-28',
        use: 'reference',
      },
      {
        id: 'other',
        title: 'Other',
        publisher: 'Office',
        url: 'https://example.org/other',
        accessed: '2026-12-28',
        use: 'reference',
      },
    ],
    records: [
      record,
      {
        ...record,
        id: 'line-workers-education',
        measure: 'education',
        value: 'certificate',
        kind: 'count',
        when: { year: 2025 },
      },
    ],
    drivers: [
      {
        id: 'old-lines',
        title: 'Old lines are replaced',
        body: 'Many lines are older than they were built for.',
        direction: 'rising',
        place: 'us',
        until: 2050,
        industries: ['energy'],
        sources: ['other'],
      },
    ],
  },
  [EXAMPLE]: {
    id: 'two-crews',
    title: 'Which crew has repaired the larger part of its line?',
    industry: 'energy',
    skills: ['math.fractions.unit-fractions'],
    scenario: 'Two crews repair lines after a storm.',
    input: {
      ask: 'How many equal parts is the line cut into?',
      options: [2, 3, 4].map((parts) => ({
        label: `${parts} parts`,
        result: 12 / parts,
        familiar: 6,
        says: `One of ${parts} parts is done.`,
      })),
    },
    outcome: { name: 'Miles repaired', unit: 'mi', better: 'more' },
    method: { name: 'Fractions', about: 'Compare the size of one part.' },
    familiar: { name: 'A guess', about: 'Say that it is about half.' },
    leavesOut: ['Real lines are not cut into equal parts.'],
    numbers: 'made-up',
  },
}

// Test edits reach into arbitrary JSON, so the document is untyped here.
type Edit = (document: any) => void

const base = new Map(
  [...readContentFolder('content')].filter(
    ([file]) => file.startsWith(COURSE) || /^(subjects|skills)\/math\.json$/.test(file),
  ),
)
base.set('subjects/math.json', readFileSync('content/subjects/math.json', 'utf8'))

function check(edits: Record<string, Edit | null> = {}) {
  const documents: Record<string, unknown> = structuredClone(FILES)
  for (const file of Object.keys(edits)) if (base.has(file)) documents[file] = JSON.parse(base.get(file)!)
  const files = new Map(base)
  for (const [file, document] of Object.entries(documents)) {
    const edit = edits[file]
    if (edit === null) continue
    edit?.(document)
    files.set(file, JSON.stringify(document))
  }
  const { library, problems } = validateContent(files)
  return { library, problems: problems.map(({ file, path, message }) => `${file} ${path}: ${message}`) }
}
const needAfter = (edit: Edit) =>
  check({ 'need/sample.json': ({ records }) => edit(records[0]) }).problems.map((line) => line.slice(17))

describe('fields, industries, need and examples', () => {
  it('validates the sample files', () => {
    expect(check().problems).toEqual([])
  })

  it('finds a broken link', () => {
    expect(
      check({
        'fields/physics.json': (it) => Object.assign(it, { courses: ['alchemy'], pathways: ['gold'] }),
      }).problems,
    ).toEqual([
      'fields/physics.json pathways[0]: There is no pathways/gold.json',
      'fields/physics.json courses[0]: There is no course "alchemy"',
    ])
    expect(
      check({
        'fields/physics.json': (it) => it.industries.push('mining'),
        [EXAMPLE]: (it) => (it.industry = 'mining'),
        'need/sample.json': ({ drivers, records }) => {
          drivers[0].industries = ['mining']
          records[0].about = { field: 'alchemy' }
        },
      }).problems,
    ).toEqual([
      'fields/physics.json industries[1]: There is no industries/mining.json',
      `${EXAMPLE} industry: There is no industries/mining.json`,
      'need/sample.json records[0].about.field: There is no fields/alchemy.json',
      'need/sample.json drivers[0].industries[0]: There is no industries/mining.json',
    ])
  })

  it('takes the fields of a course from a file of its own, or from the lists', () => {
    const own = { id: 'sample-fractions', fields: ['physics', 'electricity'] }
    const read = (link: Record<string, object>) => {
      const files = new Map(base)
      for (const [file, document] of Object.entries({ ...FILES, ...link }))
        files.set(file, JSON.stringify(document))
      const { library, problems } = validateContent(files)
      const card = buildIndex(library, true).courses.find(({ id }) => id === 'sample-fractions')!
      return { fields: card.fields, problems }
    }
    const { courses: _, ...unlisted } = field('physics')
    const unlinked = {
      'fields/electricity.json': { ...unlisted, id: 'electricity' },
      'fields/physics.json': unlisted,
    }
    const both = { fields: ['electricity', 'physics'], problems: [] }
    expect(read({})).toEqual(both)
    expect(read(unlinked)).toEqual({ problems: [] })
    expect(read({ ...unlinked, 'fields/courses/sample-fractions.json': own })).toEqual(both)
    expect(read({ 'fields/courses/sample-fractions.json': own })).toEqual(both)
    expect(
      read({ 'fields/courses/alchemy.json': { id: 'alchemy', fields: ['gold'] } }).problems.map(
        ({ path, message }) => `${path}: ${message}`,
      ),
    ).toEqual(['id: There is no course "alchemy"', 'fields[0]: There is no fields/gold.json'])
  })

  it('needs two fields for an industry', () => {
    expect(check({ 'fields/electricity.json': null }).problems).toEqual([
      'industries/energy.json : At least two fields have to name it in their industries',
    ])
  })

  it('refuses a number without a source, or with one that is not there', () => {
    expect(needAfter((it) => delete it.sources)).toEqual(['records[0].sources: This field is required'])
    expect(needAfter((it) => (it.sources = []))).toHaveLength(1)
    expect(needAfter((it) => (it.sources = ['gone']))).toEqual([
      'records[0].sources[0]: "gone" is not listed in the sources',
    ])
  })

  it('refuses numbers that would be read wrong', () => {
    expect(needAfter((it) => (it.when = { year: 2025 }))).toEqual([
      'records[0].when: This measure needs a period',
    ])
    expect(needAfter((it) => (it.when = { from: 2035, to: 2025 }))).toHaveLength(1)
    expect(
      needAfter((it) => Object.assign(it, { measure: 'employed', value: 368.9, when: { year: 2025 } })),
    ).toEqual(['records[0].value: People are counted in whole numbers'])
    expect(needAfter((it) => (it.about = { occupation: '49-9051', naics: '22' }))).toEqual([
      'records[0].about: Name exactly one thing',
    ])
    expect(needAfter((it) => Object.assign(it, { measure: 'education' }))).toHaveLength(1)
  })

  it('wants a day for each level that has a job', () => {
    expect(
      check({ 'industries/energy.json': (it) => (it.days.researcher = 'Tests a new line.') }).problems,
    ).toHaveLength(1)
  })

  it('checks an example against its course', () => {
    expect(
      check({
        [EXAMPLE]: (it) => {
          it.numbers = 'measured'
        },
      }).problems,
    ).toEqual([`${EXAMPLE} sources: Measured numbers need a source`])
    expect(
      check({ [EXAMPLE]: (it) => (it.skills = ['math.fractions.divide']) }).problems.length,
    ).toBeGreaterThan(0)
  })

  it('checks the people of a course and gives them to its page', () => {
    const baker = { industry: 'energy', who: 'A line worker', does: 'Counts the poles in tens.' }
    const course = `${COURSE}/course.json`
    const withPeople = (...people: object[]) => check({ [course]: (it) => (it.people = people) })
    const { library, problems } = withPeople(baker)
    expect(problems).toEqual([])
    expect(buildIndex(library, true).courses[0]!.people).toEqual([baker])
    expect(withPeople({ ...baker, industry: 'nowhere' }).problems).toEqual([
      `${course} people[0].industry: There is no industries/nowhere.json`,
    ])
    expect(withPeople(baker, baker).problems).toHaveLength(1)
    expect(withPeople({ ...baker, does: `${'x'.repeat(140)}.` }).problems).toHaveLength(1)
    expect(withPeople({ ...baker, does: 'Counts the poles' }).problems).toHaveLength(1)
    expect(withPeople().problems).toHaveLength(1)
  })

  describe('tables', () => {
    const table = {
      id: 'projections',
      about: 'occupation',
      place: 'us',
      from: 2025,
      to: 2035,
      payYear: 2025,
      sources: ['numbers'],
      rows: [
        {
          code: '49-9051',
          name: 'Line workers',
          employed: 120000,
          projected: 127800,
          changePercent: 6.5,
          openings: 10700,
          pay: 92560,
          education: 'high-school',
        },
        { code: '17-2051', name: 'Civil engineers', openings: 0 },
      ],
    }
    const withTable = (edit: Edit = () => {}) =>
      check({
        'need/sample.json': (need) => {
          need.tables = [structuredClone(table)]
          need.records.push({
            ...record,
            id: 'twice-17-2051-openings',
            measure: 'openings',
            value: 1,
          })
          edit(need.tables[0])
        },
      })

    it('turns each number of a row into a record', () => {
      const { library, problems } = withTable()
      expect(problems).toEqual([])
      const all = buildFields(library).need.filter(({ id }) => id.startsWith('projections'))
      expect(all.map(({ measure, value, when, kind }) => [measure, value, when, kind])).toEqual([
        ['employed', 120000, { year: 2025 }, 'count'],
        ['employed', 127800, { year: 2035 }, 'projection'],
        ['change-percent', 6.5, { from: 2025, to: 2035 }, 'projection'],
        ['openings', 10700, { from: 2025, to: 2035 }, 'projection'],
        ['pay', 92560, { year: 2025 }, 'count'],
        ['education', 'high-school', { year: 2025 }, 'count'],
        ['openings', 0, { from: 2025, to: 2035 }, 'projection'],
      ])
      expect(new Set(all.map(({ id }) => id)).size).toBe(all.length)
      expect(all[0]).toMatchObject({ about: { occupation: '49-9051' }, sources: ['sample/numbers'] })
    })

    it('takes a fall, a capped pay and a source for one row', () => {
      const { library, problems } = withTable((it) => {
        it.rows[1] = {
          code: '17-2051',
          name: 'Civil engineers',
          changePercent: -4.2,
          pay: 239200,
          payExactness: 'at-least',
          sources: ['other'],
        }
      })
      expect(problems).toEqual([])
      const all = buildFields(library).need.filter(({ id }) => id.startsWith('projections-17'))
      expect(all).toMatchObject([
        { value: -4.2, sources: ['sample/other'] },
        { value: 239200, exactness: 'at-least' },
      ])
      expect(all[0]).not.toHaveProperty('exactness')
    })

    it.each<[string, Edit]>([
      ['a source that is missing', (it) => delete it.sources],
      ['a source that is not listed', (it) => (it.sources = ['gone'])],
      ['a wrong code', (it) => (it.rows[0].code = '22')],
      ['a code listed twice', (it) => (it.rows[1].code = '49-9051')],
      ['a row without a number', (it) => delete it.rows[1].openings],
      ['pay without its year', (it) => delete it.payYear],
      ['people in thousands', (it) => (it.rows[1].openings = 107)],
      ['a source of a row that is not listed', (it) => (it.rows[1].sources = ['gone'])],
      ['a number that is there already', (it) => (it.id = 'twice')],
      ['a period that ends before it starts', (it) => (it.to = 2020)],
      ['a change that does not fit the counts', (it) => (it.rows[0].changePercent = 65)],
    ])('refuses %s', (_, edit) => {
      expect(withTable(edit).problems).toHaveLength(1)
    })
  })

  it('goes into the app with the sources of each number', () => {
    const { library } = check()
    const { need, drivers, fields, sources } = buildFields(library)
    expect(need[0]!.sources).toEqual(['sample/numbers'])
    expect(drivers[0]!.sources).toEqual(['sample/other'])
    expect(sources['sample/other']!.publisher).toBe('Office')
    expect(fields).toHaveLength(2)
    expect(fields[0]).not.toHaveProperty('courses')
    const index = buildIndex(library, true)
    expect(index.courses[0]).toMatchObject({
      fields: ['electricity', 'physics'],
      examples: [{ id: 'two-crews', industry: 'energy' }],
    })
    expect(isShipped(EXAMPLE, index, library)).toBe(true)
    // They go out inside fields.json.
    expect(isShipped('need/sample.json', index, library)).toBe(false)
  })
})
