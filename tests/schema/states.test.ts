import { describe, expect, it } from 'vitest'
import { gapsOf, linkProblems, statesWithoutFacts } from '../../scripts/states'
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
    decidedBy: 'both',
    classOf: 2030,
    unit: 'credits',
    total: 22,
    subjects: [{ subject: 'math', amount: 3 }],
    test: 'one-of-several',
    ...read,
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

  it('pass when every fact has a source and a date', () => {
    expect(problems()).toEqual([])
    expect(
      problems((s) =>
        Object.assign(s.standards.math.documents[0], { relation: 'adapted', basedOn: 'ccss-math' }),
      ),
    ).toEqual([])
    expect(
      problems((s) => {
        for (const key of ['unit', 'total', 'subjects', 'classOf']) delete s.graduation[key]
        s.graduation.notSet = ['unit', 'total', 'subjects', 'classOf']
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
    ['graduation without a source', (s) => delete s.graduation.source, 'graduation.source'],
    ['graduation without a date', (s) => delete s.graduation.checked, 'graduation.checked'],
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
    [
      'a gap without a word',
      (s) => delete s.standards.math.documents[0].adopted,
      'list "adopted" in "missing"',
    ],
    [
      'a value that is also missing',
      (s) => (s.standards.math.documents[0].missing = ['adopted']),
      'Listed as missing',
    ],
    [
      'a rule that is there and not set',
      (s) => (s.graduation.notSet = ['total']),
      '"total" cannot be here',
    ],
    ['a subject left out', (s) => delete s.standards.ela, 'standards.ela'],
    [
      'adapted standards without the shared ones',
      (s) => (s.standards.math.documents[0].relation = 'adapted'),
      'Name the shared standards',
    ],
    [
      'shared standards we do not list',
      (s) => Object.assign(s.standards.math.documents[0], { relation: 'adopted', basedOn: 'nope' }),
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
  it('are listed for each state', () => {
    const { states } = check().library
    expect(gapsOf(states.get('tx')!)).toEqual(['standards for science', 'Course test: schoolYear'])
    expect(statesWithoutFacts(states)).toHaveLength(50)
  })
})

describe('links to a state', () => {
  it('need their host in the list, and each host is named once', () => {
    const { states } = check().library
    expect(linkProblems(states, { 'education.example.gov': 'A test.' })).toEqual([])
    expect(linkProblems(states, {})).toEqual([
      { file, path: 'agency.link', message: expect.stringContaining('Add education.example.gov') },
    ])
  })
})
