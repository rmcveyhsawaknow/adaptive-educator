import { describe, expect, it } from 'vitest'
import { readContentFolder } from '../../scripts/content-files'
import {
  addressesIn,
  checkLink,
  checkLinks,
  gapsOf,
  linkProblems,
  oldFacts,
  statesWithoutFacts,
} from '../../scripts/states'
import { STATE_SUBJECTS, STATES } from '../../src/schema/states'
import { validateContent } from '../../src/schema/validate'

const PAGE = 'https://education.example.gov/page'
const read = { source: PAGE, checked: '2026-12-27' }
const none = { status: 'none', ...read }
const file = 'standards/states/tx.json'

/** A made-up state file that is complete. */
const complete = () => ({
  id: 'tx',
  name: 'Texas',
  agency: { name: 'Education Agency', link: PAGE, ...read },
  standards: {
    ...Object.fromEntries(STATE_SUBJECTS.map((subject) => [subject, none])),
    math: {
      status: 'found',
      documents: [
        {
          title: 'Math standards',
          grades: [0, 1, 2],
          link: PAGE,
          adopted: 2012,
          inUse: 2014,
          codeExample: '111.6(b)',
          relation: 'own',
          ...read,
        },
      ],
    },
    science: { status: 'not-found', looked: [PAGE], checked: '2026-12-27' },
  },
  tests: {
    status: 'found',
    tests: [
      {
        id: 'grade',
        name: 'Grade test',
        link: PAGE,
        subjects: ['math'],
        grades: [3],
        schoolYear: '2026-27',
        ...read,
      },
      {
        id: 'end',
        name: 'Course test',
        link: PAGE,
        subjects: ['ela'],
        courses: ['English I'],
        missing: ['schoolYear'],
        ...read,
      },
    ],
  },
  graduation: {
    status: 'found',
    diplomas: [
      {
        name: 'Foundation program',
        decidedBy: 'both',
        classOf: 2030,
        unit: 'credits',
        total: 22,
        subjects: [
          { areas: ['math'], amount: 3 },
          { areas: ['arts', 'languages', 'practical'], amount: 1 },
        ],
        test: 'one-of-several',
        ...read,
      },
    ],
  },
})

// The tests break the file in ways its type would refuse.
type Edit = (state: any) => unknown
function check(edit: Edit = () => {}) {
  const state = complete()
  edit(state)
  const sources = JSON.stringify({ sources: [{ id: 'ccss-math' }] })
  return validateContent(
    new Map([
      [file, JSON.stringify(state)],
      ['standards/sources.json', sources],
    ]),
  )
}
const problems = (edit?: Edit) => check(edit).problems.map(({ path, message }) => `${path}: ${message}`)

describe('state facts', () => {
  it('cover 50 states and Washington, D.C.', () => {
    expect(Object.keys(STATES)).toHaveLength(51)
    expect(new Set(Object.values(STATES)).size).toBe(51)
  })

  it('hold rules by entry into grade 9, tests taken once and shared standards without an id', () => {
    expect(
      problems((s) => {
        Object.assign(s.standards.math.documents[0], {
          relation: 'adapted',
          basedOnOther: ['ISTE Standards'],
        })
        Object.assign(s.tests.tests[0], { grades: [10, 11, 12], once: true, until: 2027 })
        Object.assign(s.graduation.diplomas[0], { enteringGrade9: 2026, note: 'The total is our sum.' })
        for (const note of ['Ethnic studies', 'Speech'])
          s.graduation.diplomas[0].subjects.push({ areas: ['other'], amount: 0.5, note })
      }),
    ).toEqual([])
  })

  it('pass when every fact has a source and a date', () => {
    expect(problems()).toEqual([])
    expect(
      problems((s) =>
        Object.assign(s.standards.math.documents[0], { relation: 'adapted', basedOn: ['ccss-math'] }),
      ),
    ).toEqual([])
    expect(
      problems((s) => {
        for (const key of ['unit', 'total', 'subjects', 'classOf', 'test'])
          delete s.graduation.diplomas[0][key]
        s.graduation.diplomas[0].notSet = ['unit', 'total', 'subjects', 'classOf', 'test']
      }),
    ).toEqual([])
  })

  it.each<[string, Edit, string]>([
    [
      'a document without a source',
      (s) => delete s.standards.math.documents[0].source,
      'standards.math.documents[0].source',
    ],
    [
      'a document without a date',
      (s) => delete s.standards.math.documents[0].checked,
      'standards.math.documents[0].checked',
    ],
    ['a test without a source', (s) => delete s.tests.tests[0].source, 'tests.tests[0].source'],
    ['a test without a date', (s) => delete s.tests.tests[1].checked, 'tests.tests[1].checked'],
    [
      'graduation without a source',
      (s) => delete s.graduation.diplomas[0].source,
      'graduation.diplomas[0].source',
    ],
    [
      'graduation without a date',
      (s) => delete s.graduation.diplomas[0].checked,
      'graduation.diplomas[0].checked',
    ],
    ['an agency without a source', (s) => delete s.agency.source, 'agency.source'],
    [
      '"none" without a source',
      (s) => (s.standards.arts = { status: 'none', checked: '2026-12-27' }),
      'standards.arts.source',
    ],
    ['"not found" without the pages', (s) => delete s.standards.science.looked, 'standards.science.looked'],
    ['a date that does not exist', (s) => (s.agency.checked = '2026-02-31'), 'Use a real date'],
    ['a link without encryption', (s) => (s.agency.source = 'http://a.gov/'), 'Use a full https address'],
    ['a link without a host', (s) => (s.agency.source = 'https://nowhere'), 'Use a full https address'],
    ['a date that is still to come', (s) => (s.agency.checked = '2049-01-01'), 'still to come'],
    ['a date before the project', (s) => (s.agency.checked = '1901-01-01'), 'did not exist'],
    ['a link in capitals', (s) => (s.agency.source = 'HTTPS://evil.com/x'), 'Use a full https address'],
    [
      'a use that ends before it starts',
      (s) => (s.standards.math.documents[0].until = 2014),
      'has to come after',
    ],
    [
      'a use before the adoption',
      (s) => (s.standards.math.documents[0].adopted = 2020),
      'cannot start before',
    ],
    [
      'amounts without a unit',
      (s) => {
        delete s.graduation.diplomas[0].unit
        s.graduation.diplomas[0].missing = ['unit']
      },
      'counted in',
    ],
    [
      '"other" without a note',
      (s) => (s.graduation.diplomas[0].subjects = [{ areas: ['other'], amount: 1 }]),
      'what "other" stands for',
    ],
    [
      'an area twice',
      (s) => s.graduation.diplomas[0].subjects.push({ areas: ['math'], amount: 1 }),
      'listed twice',
    ],
    ['no subjects without a word', (s) => (s.graduation.diplomas[0].subjects = []), 'diplomas[0].subjects'],
    [
      'a gap without a word',
      (s) => delete s.standards.math.documents[0].adopted,
      'list "adopted" in "missing"',
    ],
    [
      'a value that is also missing',
      (s) => (s.standards.math.documents[0].missing = ['adopted']),
      'only one of these',
    ],
    [
      'a rule that is there and not set',
      (s) => (s.graduation.diplomas[0].notSet = ['total']),
      'only one of these',
    ],
    ['a subject left out', (s) => delete s.standards.ela, 'standards.ela'],
    [
      'adapted standards without the shared ones',
      (s) => (s.standards.math.documents[0].relation = 'adapted'),
      'Name the shared standards',
    ],
    [
      'shared standards we do not list',
      (s) =>
        Object.assign(s.standards.math.documents[0], {
          relation: 'adopted',
          basedOn: ['ccss-math', 'nope'],
        }),
      'There is no "nope" in standards/sources.json',
    ],
    [
      'a test without grades or courses',
      (s) => delete s.tests.tests[0].grades,
      'Give the grades, the courses or both',
    ],
    ['two tests with one id', (s) => (s.tests.tests[1].id = 'grade'), 'Two tests have the same id'],
    ['a school year of two years', (s) => (s.tests.tests[0].schoolYear = '2026-28'), 'one year after'],
    ['the name of another state', (s) => (s.name = 'Utah'), 'does not match the id'],
    [
      'the code of another state',
      (s) => Object.assign(s, { id: 'ut', name: 'Utah' }),
      'file or folder name "tx"',
    ],
    ['a code that is no state', (s) => (s.id = 'zz'), 'id: '],
  ])('refuse %s', (_, edit, expected) => {
    const found = problems(edit)
    expect(found).toHaveLength(1)
    expect(found[0]).toContain(expected)
  })
})

describe('gaps in the facts', () => {
  it('name the subjects of tests and the fields of a diploma', () => {
    const { states } = check((s) => {
      s.tests.notFound = ['science']
      delete s.graduation.diplomas[0].test
      s.graduation.diplomas[0].missing = ['test']
    }).library
    expect(gapsOf(states.get('tx')!)).toEqual(
      expect.arrayContaining(['tests for science', 'Foundation program: test']),
    )
  })

  it('are listed for each state', () => {
    const { states } = check().library
    expect(gapsOf(states.get('tx')!)).toEqual(['standards for science', 'Course test: schoolYear'])
    expect(statesWithoutFacts(states)).toHaveLength(50)
  })
})

describe('links to a state', () => {
  it('are not confused by a note that starts like a link', () => {
    const { states } = check(
      (s) => (s.standards.math.documents[0].note = 'https:// is missing there'),
    ).library
    expect(linkProblems(states, { 'education.example.gov': 'A test.' })).toEqual([])
  })

  it('need their host in the list, and each host is named once', () => {
    const { states } = check().library
    expect(linkProblems(states, { 'education.example.gov': 'A test.' })).toEqual([])
    expect(linkProblems(states, {})).toEqual([
      { file, path: 'agency.link', message: expect.stringContaining('Add education.example.gov') },
    ])
  })
})

describe('coverage of a state', () => {
  const COVERAGE = 'standards/coverage/tx.json'
  const entry = () => ({
    grades: [4],
    document: { title: 'Math standards' },
    total: 4,
    covered: ['a'] as string[],
    part: ['b'],
    missing: ['c'],
    courses: ['fractions'],
  })
  // Only one course is needed. With all of them, each check takes seconds and more with every course.
  const content = new Map(
    [...readContentFolder('content')].filter(
      ([path]) => !path.startsWith('courses/') || path.startsWith('courses/fractions/'),
    ),
  )
  const courseText = (status: string) =>
    content.get('courses/fractions/course.json')!.replace(/"status": "\w+"/, `"status": "${status}"`)
  const problemsOf = (over: object, status = 'published', state = true) => {
    const files = new Map(content)
    files.set('courses/fractions/course.json', courseText(status))
    if (!state) files.delete('standards/states/tx.json')
    const file = { id: 'tx', compared: '2026-12-28', subjects: { math: [{ ...entry(), ...over }] } }
    files.set(COVERAGE, JSON.stringify(file))
    return validateContent(files)
      .problems.filter((problem) => problem.file === COVERAGE)
      .map(({ path, message }) => `${path}: ${message}`)
  }

  it('passes with counts that fit', () => {
    expect(problemsOf({})).toEqual([])
  })

  it('passes with nothing covered under older standards', () => {
    expect(problemsOf({ covered: [], part: [], courses: undefined, older: true })).toEqual([])
  })

  it.each<[string, object, string]>([
    ['a code in two lists', { missing: ['a'] }, 'more than one of the lists'],
    ['more codes than the total', { total: 2 }, 'more than the total'],
    ['covered codes without a course', { courses: undefined }, 'Name the courses'],
    ['a course that does not exist', { courses: ['nope'] }, 'no published course "nope"'],
    ['courses that cover nothing', { covered: [], part: [] }, 'cover nothing here'],
    ['an entry without a document', { document: undefined }, 'math[0].document'],
  ])('refuses %s', (_, over, expected) => {
    const found = problemsOf(over)
    expect(found).toHaveLength(1)
    expect(found[0]).toContain(expected)
  })

  it('refuses a code that counts in two entries, and a file with nothing in it', () => {
    const files = new Map(content)
    files.set('courses/fractions/course.json', courseText('published'))
    const messages = (subjects: object) => {
      files.set(COVERAGE, JSON.stringify({ id: 'tx', compared: '2026-12-28', subjects }))
      return validateContent(files)
        .problems.filter((problem) => problem.file === COVERAGE)
        .map(({ message }) => message)
    }
    expect(messages({ math: [entry(), { ...entry(), grades: [4, 5], covered: ['x'], part: [] }] })).toEqual(
      ['"c" already counts for other grades'],
    )
    expect(messages({})).toEqual(['Leave the file out when nothing was compared'])
  })

  it('refuses a draft course and a state without facts', () => {
    expect(problemsOf({}, 'draft')).toEqual([expect.stringContaining('no published course')])
    expect(problemsOf({}, 'published', false)).toEqual([
      expect.stringContaining('no standards/states/tx.json'),
    ])
  })
})

describe('the yearly check', () => {
  it('lists facts older than a year, the oldest first', () => {
    const facts = complete()
    facts.agency.checked = '2026-11-02'
    expect(oldFacts(facts as never, new Date('2027-12-01T12:00'))).toEqual([
      { path: 'agency', checked: '2026-11-02', source: PAGE },
    ])
    const later = oldFacts(facts as never, new Date('2028-02-01T12:00'))
    expect(later.length).toBeGreaterThan(5)
    expect(later[0].path).toBe('agency')
    expect(later.map(({ path }) => path)).toContain('standards.math.documents[0]')
  })

  it('asks for each address once and knows who uses it', () => {
    const states = new Map([
      ['tx', complete()],
      ['ut', complete()],
    ])
    expect(addressesIn(states as never).get(PAGE)).toEqual(['tx', 'ut'])
  })

  it('tells a page that is gone from one that a script cannot see', async () => {
    const answer = (status: number, url = PAGE) =>
      checkLink(PAGE, async () =>
        Object.defineProperty(new Response('', { status }), 'url', { value: url }),
      )
    expect(await answer(200)).toEqual({ url: PAGE, result: 'open' })
    expect((await answer(404)).result).toBe('gone')
    expect((await answer(200, 'https://education.example.gov/')).result).toBe('gone')
    expect((await answer(200, 'https://education.example.gov/?page=7')).result).toBe('open')
    expect((await answer(200, 'https://new.example.gov/')).result).toBe('unclear')
    expect((await answer(403)).result).toBe('unclear')
    const broken = (code: string) =>
      checkLink(PAGE, () => Promise.reject(new TypeError('fetch failed', { cause: { code } })))
    expect((await broken('ENOTFOUND')).result).toBe('unclear')
    expect((await broken('ECONNRESET')).result).toBe('unclear')
  })

  it('asks a site one question at a time', async () => {
    let open = 0
    let most = 0
    const urls = ['a', 'b', 'c'].map((page) => `https://one.example.gov/${page}`)
    const results = await checkLinks(urls, async (url) => {
      most = Math.max(most, ++open)
      await Promise.resolve()
      open--
      return { url, result: 'open' }
    })
    expect(results).toHaveLength(3)
    expect(most).toBe(1)
  })
})
