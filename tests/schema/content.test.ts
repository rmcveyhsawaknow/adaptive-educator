import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildIndex, isShipped } from '../../scripts/content-files'
import type { CourseKind } from '../../src/engine/environment'
import { itemSchema, lessonStepSchema, type Course } from '../../src/schema/content'
import { contentJsonSchemas } from '../../src/schema/json-schema'
import { validateContent } from '../../src/schema/validate'

const root = 'courses/sample-fractions'
const courseFile = `${root}/course.json`
const lessonFile = `${root}/lessons/one-part.json`
const labFile = `${root}/labs/fraction-strips.json`
const assessmentFile = `${root}/assessments/unit-check.json`

/** The sample course alone, so other content cannot change these results. */
function sample(): Map<string, string> {
  const files = new Map(
    ['subjects/math.json', 'skills/math.json'].map((file) => [
      file,
      readFileSync(`content/${file}`, 'utf8'),
    ]),
  )
  for (const entry of readdirSync(`content/${root}`, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const path = join(entry.parentPath, entry.name)
    files.set(relative('content', path).split(sep).join('/'), readFileSync(path, 'utf8'))
  }
  return files
}

// Test edits reach into arbitrary JSON, so the document is untyped here.
type Edit = (document: any) => void

function problemsAfter(edits: Record<string, Edit>): string[] {
  const files = sample()
  for (const [file, edit] of Object.entries(edits)) {
    const document = JSON.parse(files.get(file)!)
    edit(document)
    files.set(file, JSON.stringify(document))
  }
  return problems(files)
}

const problems = (files: Map<string, string>) =>
  validateContent(files).problems.map(({ file, path, message }) => `${file} ${path}: ${message}`)

describe('the sample course', () => {
  it('validates and loads', () => {
    const { library, problems } = validateContent(sample())
    expect(problems).toEqual([])
    expect(library.courses.get('sample-fractions')?.lessons.get('one-part')?.steps).toHaveLength(8)
  })

  it('shows every step type and every item type', () => {
    const { lessons, assessments } = validateContent(sample()).library.courses.get('sample-fractions')!
    const types = (schema: { options: readonly { shape: { type: { value: string } } }[] }) =>
      schema.options.map((option) => option.shape.type.value).sort()
    expect(
      lessons
        .get('one-part')!
        .steps.map((step) => step.type)
        .sort(),
    ).toEqual(types(lessonStepSchema))
    expect(
      assessments
        .get('unit-check')!
        .items.map((item) => item.type)
        .sort(),
    ).toEqual(types(itemSchema))
  })
})

describe('single file rules', () => {
  const cases: [string, string, Edit, string][] = [
    ['a missing field', courseFile, (c) => delete c.gradeBand, 'gradeBand: This field is required'],
    ['a misspelled field', courseFile, (c) => (c.titel = 'x'), 'titel'],
    ['no standards', courseFile, (c) => (c.standards = []), 'standards'],
    ['no sources', courseFile, (c) => (c.sources = []), 'sources'],
    [
      'an adapted source without a license',
      courseFile,
      (c) => (c.sources[0].use = 'adapted'),
      'its license',
    ],
    ['an insecure link', courseFile, (c) => (c.sources[0].url = 'http://example.org'), 'https://'],
    ['a blank title', lessonFile, (l) => (l.title = ' '), 'blank'],
    ['HTML in text', lessonFile, (l) => (l.steps[0].body = 'Hi <img src=x>'), 'HTML is not allowed'],
    [
      'a link in text',
      lessonFile,
      (l) => (l.steps[0].body = '[go](https://x.org)'),
      'Links and inline images',
    ],
    ['an unknown step type', lessonFile, (l) => (l.steps[0].type = 'video'), 'steps[0].type: Unknown'],
    ['a repeated step id', lessonFile, (l) => (l.steps[1].id = 'hook'), 'same id'],
    ['a remote image', lessonFile, (l) => (l.steps[1].image.src = 'https://x.org/a.png'), 'media/'],
    [
      'a path that leaves the folder',
      lessonFile,
      (l) => (l.steps[1].image.src = 'media/../a.png'),
      'media/',
    ],
    [
      'an answer that is not an option',
      assessmentFile,
      (a) => (a.items[0].answer = 'z'),
      'items[0].answer',
    ],
    ['a zero denominator', assessmentFile, (a) => (a.items[2].answer = '1/0'), 'items[2].answer'],
    ['an ambiguous match', assessmentFile, (a) => (a.items[4].pairs[1].right = 'One half'), 'ambiguous'],
    ['a region off the image', assessmentFile, (a) => (a.items[5].regions[3].x = 0.9), 'past the edge'],
    ['rubric weights that miss 1', labFile, (l) => (l.rubric.weights.time = 0.5), 'add up to 1'],
    ['a reversed range', labFile, (l) => (l.stages[1].steps[1].check.max = 0), 'max is below min'],
  ]
  it.each(cases)('refuses %s', (_, file, edit, expected) => {
    const found = problemsAfter({ [file]: edit })
    expect(found).toHaveLength(1)
    expect(found[0]).toContain(file)
    expect(found[0]).toContain(expected)
  })

  const body = (text: string) => problemsAfter({ [lessonFile]: (l) => (l.steps[0].body = text) })

  it.each(['3 < 4 and $a<b$', '$f[2](x)$', 'It costs \\$5 [about]', 'Pick a note [quiet] first'])(
    'allows %s in text',
    (text) => expect(body(text)).toEqual([]),
  )

  it.each(['![x][y]', '[y]: //evil.example/x.png', 'www.evil.example', '\\$5 <b>x</b> \\$6', 'a <!-- b'])(
    'refuses %s in text',
    (text) => expect(body(text)).toHaveLength(1),
  )

  it('refuses HTML in a title', () => {
    expect(problemsAfter({ [lessonFile]: (l) => (l.title = '<img src=x>') })).toHaveLength(1)
  })

  it('leaves widget settings alone', () => {
    expect(problemsAfter({ [lessonFile]: (l) => (l.steps[5].settings = { src: 'desk' }) })).toEqual([])
  })
})

describe('rules across files', () => {
  const activities = (c: Course) => c.units[0].activities
  const cases: [string, Record<string, Edit>, string][] = [
    [
      'an unknown subject',
      { [courseFile]: (c) => (c.subject = 'maths') },
      'There is no subjects/maths.json',
    ],
    [
      'a missing lesson',
      { [courseFile]: (c) => activities(c).push({ type: 'lesson', id: 'gone' }) },
      `There is no ${root}/lessons/gone.json`,
    ],
    [
      'an activity used twice',
      { [courseFile]: (c) => activities(c).push(activities(c)[0]) },
      'already used in this course',
    ],
    [
      'an id that differs from the file name',
      { [lessonFile]: (l) => (l.id = 'other') },
      'must match the file or folder name "one-part"',
    ],
    ['a wrong time total', { [courseFile]: (c) => (c.minutes = 99) }, 'add up to 25 minutes'],
    [
      'a skill that nothing teaches',
      {
        [courseFile]: (c) => c.skills.push('math.fractions.equivalence'),
        [assessmentFile]: (a) => a.items[0].skills.push('math.fractions.equivalence'),
      },
      'No lesson or lab teaches "math.fractions.equivalence"',
    ],
    [
      'a skill that nothing assesses',
      {
        [courseFile]: (c) => c.skills.push('math.fractions.equivalence'),
        [lessonFile]: (l) => l.skills.push('math.fractions.equivalence'),
      },
      'No assessment item covers "math.fractions.equivalence"',
    ],
    [
      'an item skill missing from the course',
      { [assessmentFile]: (a) => a.items[0].skills.push('math.fractions.equivalence') },
      'items[0].skills[1]',
    ],
    [
      'a stand-in question on something else',
      {
        [courseFile]: (c) => (c.prerequisites = ['math.fractions.add-like']),
        [lessonFile]: (l) => (l.steps.at(-1).others[0].skills = ['math.fractions.add-like']),
      },
      'one of its direct prerequisites',
    ],
    [
      'a stand-in question with an id used twice',
      { [lessonFile]: (l) => (l.steps.at(-1).others[1].id = 'one-of-two') },
      'Item "one-of-two" is already used',
    ],
    ['an unknown source', { [lessonFile]: (l) => (l.steps[2].sources = ['nope']) }, 'steps[2].sources[0]'],
    [
      'an uncredited image source',
      { [lessonFile]: (l) => (l.steps[1].image.source = 'nope') },
      'steps[1].image.source',
    ],
    [
      'a missing media file',
      { [lessonFile]: (l) => (l.steps[3].audio = { src: 'media/say.mp3' }) },
      `There is no ${root}/media/say.mp3`,
    ],
    [
      'an unknown lab material',
      { [labFile]: (l) => (l.stages[0].steps[0].target = 'saw') },
      '"saw" is not listed in materials',
    ],
    [
      'an unknown material in an assessment task',
      { [assessmentFile]: (a) => (a.items[6].stages[0].steps[0].to = 'saw') },
      'items[6].stages[0].steps[0].to',
    ],
    [
      'a hazard about an unknown step',
      {
        [labFile]: (l) =>
          l.hazards.push({
            id: 'cut',
            name: 'Paper cut',
            severity: 'caution',
            teaching: 'Hold the flat side.',
            rule: { type: 'require-before', step: 'gloves', before: 'cover-whole' },
          }),
      },
      'There is no step "gloves"',
    ],
    ...(
      [
        ['a forbidden action', { type: 'forbid', action: 'place', target: 'fourths' }],
        ['a value over the limit', { type: 'limit', target: 'fourths', property: 'placed', max: 2 }],
        ['the reverse order', { type: 'require-before', step: 'measure-one', before: 'cover-whole' }],
        ['a later stage first', { type: 'require-before', step: 'cover-whole', before: 'inspect-whole' }],
      ] as const
    ).map(([name, rule]): [string, Record<string, Edit>, string] => [
      `a lab whose steps need ${name}`,
      {
        [labFile]: (l) =>
          l.hazards.push({ id: 'h', name: 'Hazard', severity: 'danger', teaching: 'Stop.', rule }),
      },
      'hazards[0].rule: ',
    ]),
    [
      'an item id used twice in a course',
      { [assessmentFile]: (a) => (a.items[0].id = 'one-of-eight') },
      'items[0].id: Item "one-of-eight" is already used',
    ],
    [
      'reused media credited to a source without a license',
      { [lessonFile]: (l) => (l.steps[1].image.source = 'cde-3-nf-1') },
      'marked "adapted"',
    ],
    ['an unknown source in a lab', { [labFile]: (l) => (l.sources = ['nope']) }, 'sources[0]'],
    [
      'a trade lab without hazards',
      { [courseFile]: (c) => (c.environment.kind = 'trade' satisfies CourseKind) },
      'must teach at least one hazard',
    ],
    [
      'an adaptive assessment with too few items',
      {
        [assessmentFile]: (a) =>
          (a.delivery = { mode: 'adaptive', minItems: 3, maxItems: 20, standardError: 0.4 }),
      },
      'There are only 7 items',
    ],
  ]
  it.each(cases)('refuses %s', (_, edits, expected) => {
    const found = problemsAfter(edits)
    expect(found).toHaveLength(1)
    expect(found[0]).toContain(expected)
  })

  it.each([
    ['lab', labFile, 7],
    ['assessment', assessmentFile, 10],
  ])('refuses a course with no %s', (type, file, minutes) => {
    const files = sample()
    files.delete(file)
    const course: Course = JSON.parse(files.get(courseFile)!)
    course.units[0].activities = course.units[0].activities.filter((activity) => activity.type !== type)
    course.minutes -= minutes
    files.set(courseFile, JSON.stringify(course))
    expect(problems(files)).toContain(`${courseFile} units: Every course needs at least one ${type}`)
  })

  it('refuses unused, misplaced and orphaned files', () => {
    const files = sample()
    files.set(`${root}/lessons/spare.json`, files.get(lessonFile)!.replace('"one-part"', '"spare"'))
    files.set('notes.txt', '')
    files.set('courses/empty/media/a.png', '')
    const found = problems(files)
    expect(found).toContain(`${root}/lessons/spare.json : No unit in course.json uses this file`)
    expect(found.some((line) => line.startsWith('notes.txt : Unexpected file.'))).toBe(true)
    expect(found).toContain('courses/empty/course.json : This course folder has no course.json')
  })

  it('leaves the standards lists to their own check', () => {
    expect(problems(sample().set('standards/ccss-math.json', '{}'))).toEqual([])
  })

  it('reports only the parse error when a file is not JSON', () => {
    const files = sample()
    files.set(lessonFile, '{ "id": ')
    const found = problems(files)
    expect(found).toHaveLength(1)
    expect(found[0]).toContain('Not valid JSON')
  })

  it('checks item banks', () => {
    const files = sample()
    const { items } = JSON.parse(files.get(assessmentFile)!)
    const bank = { id: 'math-3-5', title: 'Math', subject: 'math', gradeBand: '3-5', items }
    files.set('banks/math-3-5.json', JSON.stringify(bank))
    files.set('banks/media/four-parts.svg', '')
    expect(problems(files)).toEqual([])
    files.delete('banks/media/four-parts.svg')
    expect(problems(files)).toEqual([
      'banks/math-3-5.json items[5].image.src: There is no banks/media/four-parts.svg',
    ])
  })
})

describe('museum wings', () => {
  const wingFile = 'wings/rivers.json'
  const source = {
    id: 'museum',
    title: 'Collection',
    publisher: 'A museum',
    url: 'https://example.org/jar',
    accessed: '2026-12-27',
    use: 'reference',
  }
  const exhibit = {
    id: 'grain-jar',
    name: 'Grain jar',
    about: 'A tall clay jar with two handles.',
    story: 'Families kept **barley** in jars like this one.',
    form: 'jar',
    sources: ['museum'],
  }
  const room = {
    id: 'farming',
    title: 'Farming',
    timeline: [
      { year: -3000, label: 'Canals' },
      { year: 1950, label: 'Dig' },
    ],
    exhibits: [exhibit],
  }
  const wing = { id: 'rivers', title: 'Rivers', summary: 'Early cities.', sources: [source], rooms: [room] }

  /** The sample course moved to the museum. */
  function museum(edit: Edit = () => {}, environment: object = { variant: 'rivers', bay: 'farming' }) {
    const files = sample()
    const course = JSON.parse(files.get(courseFile)!)
    course.environment = { kind: 'history', ...environment }
    files.set(courseFile, JSON.stringify(course))
    for (const file of [lessonFile, labFile, assessmentFile]) {
      const document = JSON.parse(files.get(file)!)
      delete document.place
      files.set(file, JSON.stringify(document))
    }
    const document = structuredClone(wing)
    edit(document)
    return files.set(wingFile, JSON.stringify(document))
  }

  it('loads a wing that a course names', () => {
    const { library, problems } = validateContent(museum())
    expect(problems).toEqual([])
    expect(library.wings.get('rivers')?.rooms[0].exhibits[0].form).toBe('jar')
  })

  it.each<[string, Edit, string]>([
    ['an exhibit with the id of a room', (w) => (w.rooms[0].exhibits[0].id = 'farming'), 'same id'],
    ['an exhibit without a source', (w) => (w.rooms[0].exhibits[0].sources = []), 'sources'],
    ['an unknown source', (w) => (w.rooms[0].exhibits[0].sources = ['book']), 'not listed in the sources'],
    ['a timeline out of order', (w) => w.rooms[0].timeline.reverse(), 'earliest year first'],
    ['a year 0', (w) => (w.rooms[0].timeline[0].year = 0), 'no year 0'],
    ['a link in a description', (w) => (w.rooms[0].exhibits[0].about = 'See https://x.org'), 'Links'],
    ['HTML in a description', (w) => (w.rooms[0].exhibits[0].about = '<b>Jar</b>'), 'HTML'],
    [
      'a missing picture',
      (w) => (w.rooms[0].exhibits[0].image = { src: 'media/jar.webp', alt: 'A jar' }),
      'There is no wings/media/jar.webp',
    ],
  ])('refuses %s', (_, edit, expected) => {
    const found = problems(museum(edit))
    expect(found).toHaveLength(1)
    expect(found[0]).toContain(expected)
  })

  it('refuses a place that is not in the museum', () => {
    expect(problems(museum(undefined, {}))).toEqual([
      `${courseFile} environment.variant: A history course names its museum wing`,
    ])
    expect(problems(museum(undefined, { variant: 'castles' }))).toEqual([
      `${courseFile} environment.variant: There is no wings/castles.json`,
    ])
    const files = museum()
    const lesson = JSON.parse(files.get(lessonFile)!)
    files.set(lessonFile, JSON.stringify({ ...lesson, place: { bay: 'trade' } }))
    expect(problems(files)).toEqual([
      `${lessonFile} place.bay: There is no room "trade" in wings/rivers.json`,
    ])
  })

  it('asks for a room when a lesson moves to another wing', () => {
    const files = museum()
    const other = structuredClone(wing)
    other.id = 'castles'
    other.rooms[0].id = 'hall'
    files.set('wings/castles.json', JSON.stringify(other))
    const lesson = JSON.parse(files.get(lessonFile)!)
    files.set(lessonFile, JSON.stringify({ ...lesson, place: { variant: 'castles' } }))
    expect(problems(files)).toEqual([
      `${lessonFile} place: Add a bay. The one in course.json, "farming", is not a room in wings/castles.json`,
    ])
    files.set(lessonFile, JSON.stringify({ ...lesson, place: { variant: 'castles', bay: 'hall' } }))
    const { library, problems: none } = validateContent(files)
    expect(none).toEqual([])
    expect(buildIndex(library, true).wings).toEqual(['castles', 'rivers'])
  })

  it('goes out with the app, with its pictures, only when a published course names it', () => {
    const files = museum((w) => (w.rooms[0].exhibits[0].image = { src: 'media/jar.webp', alt: 'A jar' }))
    files.set('wings/castles.json', JSON.stringify({ ...wing, id: 'castles' }))
    files.set('wings/media/jar.webp', '').set('wings/media/castle.webp', '')
    const shipped = () => {
      const { library, problems } = validateContent(files)
      expect(problems).toEqual([])
      const index = buildIndex(library, false)
      return [...files.keys()].filter(
        (file) => file.startsWith('wings/') && isShipped(file, index, library),
      )
    }
    expect(shipped()).toEqual([])
    files.set(courseFile, files.get(courseFile)!.replace('"status":"draft"', '"status":"published"'))
    expect(shipped()).toEqual([wingFile, 'wings/media/jar.webp'])
  })
})

describe('npm run content:check', () => {
  const run = (folder: string) =>
    spawnSync(process.execPath, ['scripts/content-check.ts', folder], {
      encoding: 'utf8',
      env: { ...process.env, GITHUB_ACTIONS: '' },
    })

  it('fails with the file, the place and the reason', () => {
    const folder = mkdtempSync(join(tmpdir(), 'content-'))
    try {
      cpSync('content/subjects', join(folder, 'subjects'), { recursive: true })
      cpSync('content/skills', join(folder, 'skills'), { recursive: true })
      expect(run(folder).status).toBe(0)
      writeFileSync(join(folder, 'subjects/math.json'), '{ "id": "math", "title": "Math" }')
      const { status, stderr } = run(folder)
      expect(status).toBe(1)
      expect(stderr).toContain('subjects/math.json\n  summary: ')
      expect(stderr).toContain('1 problem.')
    } finally {
      rmSync(folder, { recursive: true })
    }
  })
})

describe('JSON Schema files', () => {
  it.each(Object.entries(contentJsonSchemas()))('%s is up to date', (name, schema) => {
    const file = readFileSync(`src/schema/json/${name}.schema.json`, 'utf8')
    expect(JSON.parse(file), 'Run npm run content:schema').toEqual(JSON.parse(JSON.stringify(schema)))
  })
})
