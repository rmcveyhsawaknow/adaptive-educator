import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { adviseOn } from '../../scripts/advice'
import { readContentFolder } from '../../scripts/content-files'
import { newCourse, type NewCourse } from '../../scripts/course-template'
import { coverageOf, standardsCited } from '../../scripts/coverage'
import { readingGrade, sentencesOf, syllablesIn } from '../../scripts/reading'
import { validateContent } from '../../src/schema/validate'

const content = readContentFolder('content')
const templates = readContentFolder('docs/content/templates')
const { library } = validateContent(content)
const RULER = ['math.fractions.number-line', 'math.measurement.fraction-ruler']

const make = (options: Partial<NewCourse> = {}) =>
  newCourse({ id: 'new-course', skills: RULER, today: '2026-12-27', ...options }, library, templates)

/** The real content with a new course in it, after a change to its files. */
function withCourse(options: Partial<NewCourse> = {}, change = (text: string) => text) {
  const files = new Map(content)
  for (const [path, text] of templates)
    if (path.startsWith('media/')) files.set(`courses/new-course/${path}`, text)
  for (const [path, text] of make(options)) files.set(`courses/new-course/${path}`, change(text))
  return validateContent(files)
}

function adviceFor(options: Partial<NewCourse> = {}, change?: (text: string) => string) {
  const { library, problems } = withCourse(options, change)
  expect(problems).toEqual([])
  return adviseOn('new-course', library.courses.get('new-course')!, library)
}

/** Fills in the templates, so only the advice under test is left. */
const written = (text: string) =>
  text
    .replaceAll(/REPLACE: [^"]*/g, 'Why is it so?')
    .replaceAll('example.org', 'example.com')
    .replaceAll('replace-', '')

describe('a new course', () => {
  it.each<[string, Partial<NewCourse>]>([
    ['with two skills', {}],
    ['for K-2', { skills: ['math.counting.count-objects'] }],
    ['for a trade', { skills: ['practical.safety.protective-gear'] }],
    ['for adults', { gradeBand: 'adult' }],
    ['for college and career', { gradeBand: 'college-career' }],
    ['with a study model', { model: 'human-heart' }],
    ['in science', { skills: [library.skills.get('science')!.skills[0]!.id] }],
  ])('%s is valid', (_, options) => {
    expect(withCourse(options).problems).toEqual([])
  })

  it('takes what it can from the skill graph', () => {
    const { library } = withCourse()
    const { course, lessons, assessments } = library.courses.get('new-course')!
    expect(course).toMatchObject({
      subject: 'math',
      gradeBand: '3-5',
      environment: { kind: 'book' },
      prerequisites: ['math.fractions.unit-fractions', 'math.measurement.use-ruler'],
      standards: [{ code: '3.NF.A.2' }, { code: '3.MD.B.4' }],
    })
    expect([...lessons.keys()].sort()).toEqual(['fraction-ruler', 'number-line'])
    expect(assessments.get('unit-check')!.items).toHaveLength(6)
    expect(
      withCourse({ skills: ['practical.safety.protective-gear'] }).library.courses.get('new-course')!
        .course,
    ).toMatchObject({ environment: { kind: 'trade' } })
  })

  it.each<[string, Partial<NewCourse>, string]>([
    ['an unknown skill', { skills: ['math.nope.nope'] }, 'no skill "math.nope.nope"'],
    ['a course that exists', { id: 'sample-fractions' }, 'already there'],
    ['a history course without a wing', { kind: 'history' }, '--wing'],
    ['an unknown study model', { model: 'nope' }, 'models/nope.json'],
    ['an unknown wing', { wing: 'nope' }, 'wings/nope.json'],
  ])('refuses %s', (_, options, message) => {
    expect(() => make(options)).toThrow(message)
  })

  it('shows its study model in the first lesson and in the lab, or asks why there is none', () => {
    const { course, lessons, labs } = withCourse({ model: 'human-heart' }).library.courses.get(
      'new-course',
    )!
    expect(course.model).toBe('human-heart')
    expect(lessons.get('number-line')!.steps).toContainEqual(
      expect.objectContaining({ type: 'scene', model: 'human-heart' }),
    )
    expect(labs.get('first-lab')!.materials).toContainEqual(
      expect.objectContaining({ equipment: 'study-model', model: 'human-heart' }),
    )
    const without = withCourse().library.courses.get('new-course')!.course
    expect(without).toMatchObject({ model: 'none', modelReason: expect.stringMatching(/^REPLACE/) })
  })

  it('writes nothing when the command is wrong', () => {
    const run = (...args: string[]) =>
      spawnSync(process.execPath, ['scripts/content-new.ts', ...args], { encoding: 'utf8' })
    for (const args of [
      [],
      ['Bad Name', '--skills', RULER[0]!],
      ['x', '--skills', RULER[0]!, '--band', '9'],
    ]) {
      const { status, stderr } = run(...args)
      expect(status).toBe(1)
      expect(stderr).not.toBe('')
    }
    expect(readContentFolder('content').size).toBe(content.size)
  })
})

describe('advice', () => {
  const messages = (...args: Parameters<typeof adviceFor>) =>
    adviceFor(...args).map(({ message }) => message)

  it('says so while template text is left', () => {
    expect(adviceFor().filter(({ required }) => required)).toHaveLength(5)
    expect(messages({}, written)).toEqual([])
  })

  it('names a skill that a learner can miss completely and still pass', () => {
    const { library } = withCourse({}, written)
    const content = library.courses.get('new-course')!
    const [id, check] = [...content.assessments][0]!
    const item = check.items[0]!
    const skills = ['math.a.one', 'math.a.two', 'math.a.three', 'math.a.four']
    const ask = (floor?: number) => {
      const changed = {
        ...check,
        passScore: 0.7,
        items: skills.flatMap((skill) =>
          [1, 2, 3].map((n) => ({ ...item, id: `${skill}-${n}`, skills: [skill], points: 1 })),
        ),
        parts: floor
          ? skills.map((skill) => ({ id: skill, title: skill, domains: [skill], floor }))
          : undefined,
      }
      return adviseOn('new-course', { ...content, assessments: new Map([[id, changed]]) }, library)
        .map(({ message }) => message)
        .filter((message) => message.startsWith('A learner can pass'))
    }
    expect(ask()).toEqual([expect.stringContaining('math.a.one, math.a.two, math.a.three, math.a.four')])
    expect(ask(0.25)).toEqual([])
  })

  it('asks for the words that open a trade course', () => {
    const trade = { skills: ['practical.safety.protective-gear'] }
    expect(adviceFor(trade, written)).toMatchObject([
      { required: true, file: 'courses/new-course/lessons/protective-gear.json' },
    ])
    expect(
      messages(trade, (text) =>
        written(text).replace(
          '"body":"Why is it so?',
          '"body":"It does not replace hands-on training with a qualified teacher.',
        ),
      ),
    ).toEqual([])
  })

  it('asks for the study model in a lesson, a lab and a task', () => {
    expect(messages({ model: 'human-heart' }, written)).toEqual([
      'No task of an assessment uses the study model',
    ])
  })

  it.each<[string, (text: string) => string, string]>([
    [
      'a course with no study model and no reason',
      (text) => text.replace(/,"model":"none","modelReason":"[^"]*"/, ''),
      'Name the study model',
    ],
    [
      'a hazard without a source',
      (text) => (text.includes('"hazards"') ? text.replaceAll(',"sources":["main-source"]', '') : text),
      'Hazard "damaged-tool" names no source',
    ],
    ['a wrong option without feedback', (text) => text.replace(/,"feedback":"[^"]*"/, ''), 'no feedback'],
    [
      'a lesson without a source',
      (text) =>
        text.includes('"steps":[{"id":"hook"') ? text.replace(/,"sources":\["main-source"\]/, '') : text,
      'No step names a source',
    ],
    [
      'a rubric that rewards speed',
      (text) => text.replace('"order":0.2', '"order":0.1').replace('"time":0', '"time":0.1'),
      'time must be 0',
    ],
    [
      'a standard no skill meets',
      (text) => text.replace('3.MD.B.4', '3.OA.A.1'),
      'No skill of the course meets',
    ],
    [
      'a standard left out',
      (text) => text.replace(',{"framework":"ccss-math","code":"3.MD.B.4"}', ''),
      'also meet ccss-math 3.MD.B.4',
    ],
    [
      'items that are all as hard',
      (text) => text.replaceAll(/"difficulty":-[\d.]+/g, '"difficulty":-1.3'),
      'about as hard',
    ],
    [
      'a difficulty far from the grade',
      (text) => text.replaceAll('"difficulty":-0.8', '"difficulty":2'),
      'have difficulty 2',
    ],
    [
      'a long sentence',
      (text) => text.replace('"body":"Why is it so?', `"body":"${'word '.repeat(30)}.`),
      'far over 12 words',
    ],
    [
      'a long sentence about somebody at work',
      (text) =>
        text.replace(
          '"units":',
          `"people":[{"industry":"construction","who":"A tiler","does":"${'so '.repeat(30)}on."}],"units":`,
        ),
      'far over 12 words',
    ],
    [
      'too many new words',
      (text) => text.replace('"body":"Why is it so?', '"body":"**a** **b** **c** **d** **e**?'),
      '5 words in bold',
    ],
  ])('finds %s', (_, change, expected) => {
    expect(messages({}, (text) => change(written(text)))).toContainEqual(expect.stringContaining(expected))
  })

  it('accepts a source on the lab for its hazards, and one on a question for its lesson', () => {
    const moved = (text: string) =>
      text.includes('"hazards"')
        ? text.replace(',"sources":["main-source"]', '')
        : text
            .replace(',"sources":["main-source"]', '')
            .replace('"type":"choice",', '"type":"choice","sources":["main-source"],')
    expect(messages({}, (text) => moved(written(text)))).toEqual([])
  })

  it('leaves real ids that start with "replace" alone', () => {
    expect(messages({}, (text) => written(text).replaceAll('"check-tool"', '"replace-filter"'))).toEqual([])
  })

  it('looks into practical tasks of an assessment', () => {
    const lab = JSON.parse(make().get('labs/first-lab.json')!)
    const { goal, materials, stages, hazards } = lab
    delete hazards[0].sources
    const withTask = (text: string) => {
      const file = JSON.parse(text)
      if (file.items)
        file.items[0] = {
          ...file.items[0],
          type: 'task',
          goal,
          materials,
          stages,
          hazards,
          answer: undefined,
        }
      return written(JSON.stringify(file))
    }
    expect(adviceFor({}, withTask)).toMatchObject([
      { file: 'courses/new-course/assessments/unit-check.json', required: true },
    ])
  })

  it('does not count formulas and new words as hard reading', () => {
    const hard = 'Refrigeration technicians understand environmental responsibility. '.repeat(12)
    const put = (body: string) =>
      messages({}, (text) => written(text).replace('"body":"Why is it so?', `"body":"${body}`))
    expect(put(hard)).toContainEqual(expect.stringContaining('Reads at about grade'))
    expect(put(hard.replaceAll(/[A-Za-z]{9,}/g, '**$&**'))).not.toContainEqual(
      expect.stringContaining('Reads at'),
    )
  })
})

describe('reading level', () => {
  it('counts syllables', () => {
    const words = {
      cat: 1,
      table: 2,
      wanted: 2,
      mixed: 1,
      whole: 1,
      useful: 2,
      something: 2,
      sometimes: 2,
      statement: 2,
      science: 2,
      area: 3,
      settled: 2,
      element: 3,
      implement: 3,
      rely: 2,
      makes: 1,
      boxes: 2,
      electricity: 5,
      piece: 1,
      idea: 2,
    }
    for (const [word, count] of Object.entries(words)) expect(syllablesIn(word), word).toBe(count)
  })

  it('splits text into sentences and leaves out formulas and numbers', () => {
    expect(
      sentencesOf('Cut 2.5 inches, e.g. here. Then **stop**! $a. b$ is `code. x`\n\n- One\n- Two'),
    ).toEqual([['Cut', 'inches', 'eg', 'here'], ['Then', 'stop'], ['is'], ['One'], ['Two']])
  })

  it('does not take a unit or an abbreviation for the end of a sentence', () => {
    for (const text of [
      'Measure 5 ft. 3 in. and mark it.',
      'Use No. 2 pine.',
      'Come at 9 a.m. on Monday.',
      'It turns at 3,450 r.p.m. in most shops.',
    ])
      expect(sentencesOf(text), text).toHaveLength(1)
    expect(sentencesOf('Clamp the board in. Then it holds. Is it loose? No. Go on.')).toHaveLength(5)
  })

  it('tells easy text from hard text, and says nothing about a few words', () => {
    const grade = (text: string) => readingGrade(sentencesOf(text))
    expect(grade('The cat sat on the mat. The dog ran to the man. '.repeat(8))).toBeLessThan(1)
    expect(
      grade(
        'The Congress shall have power to lay and collect taxes, duties, imposts and excises, to pay the debts and provide for the common defense and general welfare of the United States; but all duties, imposts and excises shall be uniform throughout the United States, and to borrow money on the credit of the United States, and to regulate commerce with foreign nations.',
      ),
    ).toBeGreaterThan(12)
    expect(grade('Too short.')).toBeUndefined()
  })
})

it('covers a skill only once a course that teaches it is published', () => {
  const sample = library.courses.get('sample-fractions')!
  const skill = (status: 'draft' | 'published') =>
    coverageOf({
      ...library,
      courses: new Map([['sample-fractions', { ...sample, course: { ...sample.course, status } }]]),
    }).find(({ id }) => id === 'math.fractions.unit-fractions')
  expect(skill('draft')).toMatchObject({ published: [], drafts: ['sample-fractions'] })
  expect(skill('published')).toMatchObject({ published: ['sample-fractions'], drafts: [] })
})

describe('the standards that skills cite', () => {
  it('counts a standard once, whichever of its parts is cited, and only codes of its own list', () => {
    const files = new Map([
      [
        'standards/ccss-ela.json',
        JSON.stringify({ source: 'ccss-ela', sets: [{ codes: ['L.4.3', 'L.4.3.a', 'L.4.5'] }] }),
      ],
      ['standards/sources.json', '{}'],
    ])
    const cite = (...codes: string[]) => ({
      standards: codes.map((code) => ({ framework: 'ccss-ela', code })),
    })
    const library = { skills: new Map([['ela', { skills: [cite('L.4.3.a', 'L.4.3.b'), cite('L.4.3')] }]]) }
    expect(standardsCited(library as never, files)).toEqual({ 'ccss-ela': { cited: 1, listed: 2 } })
  })
})
