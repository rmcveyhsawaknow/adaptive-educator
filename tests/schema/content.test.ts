import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildIndex, isShipped, shippedPathway } from '../../scripts/content-files'
import type { CourseKind } from '../../src/engine/environment'
import { DIMENSIONS } from '../../src/engine/skill-graph'
import {
  itemSchema,
  lessonStepSchema,
  type Assessment,
  type Course,
  type Lesson,
} from '../../src/schema/content'
import { contentJsonSchemas } from '../../src/schema/json-schema'
import { validateContent } from '../../src/schema/validate'

const root = 'courses/sample-fractions'
const courseFile = `${root}/course.json`
const lessonFile = `${root}/lessons/one-part.json`
const labFile = `${root}/labs/fraction-strips.json`
const assessmentFile = `${root}/assessments/unit-check.json`
const part = (domain: string) => ({
  id: domain.split('.')[1]!,
  title: domain,
  domains: [domain],
  floor: 0.6,
})

/** A check with 3 points about one skill and the rest about another, each with a floor. */
const bySkill = (floor: number) => {
  const skills = ['math.fractions.equal-shares', 'math.fractions.unit-fractions']
  return {
    [courseFile]: (course: Course) => (course.skills = skills),
    [lessonFile]: (lesson: Lesson) => (lesson.skills = skills),
    [assessmentFile]: (check: Assessment) => {
      check.items.slice(0, 3).forEach((item) => (item.skills = [skills[0]!]))
      check.parts = skills.map((id, i) => ({ id: `part-${i}`, title: id, domains: [id], floor }))
    },
  }
}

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

describe('a task for a helper', () => {
  const file = `${root}/lessons/tell-a-helper.json`
  const after = (edit: Edit) => problemsAfter({ [file]: edit })

  it('comes last and leads back to earlier steps', () => {
    expect(after((lesson) => lesson.steps.reverse())).toEqual(
      expect.arrayContaining([`${file} steps[0]: A task for a helper is the last step of its lesson`]),
    )
    expect(after((lesson) => (lesson.steps.at(-1).lookFor[1].back = 'your-talk'))).toEqual([
      `${file} steps[2].lookFor[1].back: No earlier step has the id "your-talk"`,
    ])
  })

  it('asks for points that can be reached, and for all that must be there', () => {
    for (const enough of [1, 5])
      expect(after((lesson) => (lesson.steps.at(-1).enough = enough))).toEqual([
        expect.stringContaining('Ask for no more than there are'),
      ])
    expect(after((lesson) => delete lesson.steps.at(-1).enough)).toEqual([])
  })

  it('counts as a test of its skills, unless a family may leave it out', () => {
    const uncovered = (withHelper: boolean, optional?: true) =>
      problemsAfter({
        [courseFile]: (course: Course) => course.skills.push('math.fractions.equal-shares'),
        [lessonFile]: (lesson: Lesson) => lesson.skills.push('math.fractions.equal-shares'),
        [file]: (lesson) =>
          withHelper &&
          Object.assign(lesson.steps.at(-1), { skills: ['math.fractions.equal-shares'], optional }),
      })
    expect(uncovered(false)).toEqual([
      expect.stringContaining('No assessment item or task for a helper covers'),
    ])
    expect(uncovered(true)).toEqual([])
    expect(uncovered(true, true)).toEqual([expect.stringContaining('may be left out does not count')])
  })
})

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
      [...new Set([...lessons.values()].flatMap(({ steps }) => steps.map(({ type }) => type)))].sort(),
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
    [
      'a mistake that is right in another form',
      assessmentFile,
      (a) => (a.items[2].mistakes = [{ answer: '2/6', feedback: 'x' }]),
      'items[2].mistakes[0].answer: This is accepted as the right answer',
    ],
    [
      'a mistake within the tolerance',
      assessmentFile,
      (a) => Object.assign(a.items[2], { tolerance: 0.1, mistakes: [{ answer: 0.4, feedback: 'x' }] }),
      'accepted as the right answer',
    ],
    [
      'two mistakes with the same number',
      assessmentFile,
      (a) =>
        (a.items[2].mistakes = [
          { answer: '2/8', feedback: 'x' },
          { answer: 0.25, feedback: 'y' },
        ]),
      'the same number',
    ],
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
    ['a wrong time total', { [courseFile]: (c) => (c.minutes = 99) }, 'add up to 32 minutes'],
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
      'No assessment item or task for a helper covers "math.fractions.equivalence"',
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
      'a chart for the right things only that no step uses',
      {
        [labFile]: (l) => l.materials.push({ id: 'sheet', name: 'Sheet', equipment: 'chart', only: true }),
      },
      'No step puts anything on it',
    ],
    [
      'a state of an unknown material',
      {
        [labFile]: (l) => {
          l.stages[0].steps[0].action = 'inspect'
          l.stages[0].steps[0].given = [
            { target: 'saw', check: { type: 'equals', property: 'on', value: true }, feedback: 'F' },
          ]
        },
      },
      'stages[0].steps[0].given[0].target',
    ],
    [
      'a look that has to stay',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          Object.assign(step, { action: 'inspect', check: { type: 'done' }, stays: true })
        },
      },
      'Only a step that puts something on another thing, wears it, turns a switch',
    ],
    [
      'a switch that has to stay and is turned again later',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          const turn = { ...step, to: undefined, check: { type: 'done' } }
          l.stages[0].steps = [
            { ...turn, id: 'off', action: 'switch-off', stays: true },
            { ...turn, id: 'on', action: 'switch-on' },
          ]
        },
      },
      'The step "on" changes it again',
    ],
    [
      'something that has to stay in place and is taken away later',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          const lock = { ...step, target: 'whole', to: 'fourths', check: { type: 'done' } }
          l.stages[0].steps = [
            { ...lock, id: 'locked', action: 'place', stays: true },
            { ...lock, id: 'unlocked', action: 'pick-up', to: undefined },
          ]
        },
      },
      'The step "unlocked" changes it again',
    ],
    [
      'a proof that has to stay, about something that is taken off later',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          const one = { ...step, target: 'whole', to: undefined, check: { type: 'done' } }
          l.stages[0].steps = [
            { ...one, id: 'joined', action: 'connect', to: 'fourths' },
            { ...one, id: 'tested', action: 'inspect', target: 'fourths', until: ['fourths'], stays: true },
            { ...one, id: 'apart', action: 'disconnect' },
          ]
        },
      },
      'The step "apart" changes it again',
    ],
    [
      'a proof that nothing asks for',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          Object.assign(step, { action: 'inspect', check: { type: 'done' }, until: [step.target] })
        },
      },
      'It needs "stays": true, or a require-before hazard',
    ],
    [
      'a proof that a step of the lab ends before the work',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          const one = { ...step, to: undefined, check: { type: 'done' } }
          l.stages[0].steps = [
            { ...one, id: 'dead', action: 'inspect', until: [step.target] },
            { ...one, id: 'on', action: 'switch-on' },
            { ...one, id: 'work', action: 'use' },
          ]
          l.hazards = [
            {
              id: 'untested',
              name: 'Untested',
              severity: 'danger',
              teaching: 'Test first.',
              rule: { type: 'require-before', step: 'dead', before: 'work' },
            },
          ]
        },
      },
      'The step "on" ends what "dead" showed',
    ],
    [
      'a critical step in a lab',
      { [labFile]: (l) => (l.stages[0].steps[0].critical = true) },
      'Only a practical task in an assessment with fixed delivery has critical steps',
    ],
    [
      'a card that has to stay right and gets another counter later',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          const set = { ...step, action: 'set', to: undefined }
          const check = (property: string, value: number | boolean) => ({ type: 'equals', property, value })
          l.stages[0].steps = [
            { ...set, id: 'right', check: check('matches', true), stays: true },
            { ...set, id: 'one-more', check: check('pieces', 4) },
          ]
        },
      },
      'The step "one-more" changes it again',
    ],
    [
      'a setting that has to stay and is changed later',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          const set = { ...step, action: 'set', to: undefined, stays: true }
          l.stages[0].steps = [2, 3].map((value) => ({
            ...set,
            id: `to-${value}`,
            check: { type: 'equals', property: 'parts', value },
          }))
        },
      },
      'The step "to-3" changes it again',
    ],
    [
      'a state for a step that puts something in place',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          step.action = 'pick-up'
          step.given = [
            { target: step.target, check: { type: 'equals', property: 'on', value: true }, feedback: 'F' },
          ]
        },
      },
      'Only use, mark, measure and inspect steps can have it',
    ],
    [
      'a lab step that is a walk to a station',
      { [labFile]: (l) => (l.stages[0].steps[0].action = 'travel') },
      'stages[0].steps[0].action',
    ],
    [
      'a critical danger in a lab',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          const rule = { type: 'forbid', action: 'use', target: step.target }
          l.hazards = [{ id: 'h', name: 'H', severity: 'danger', teaching: 'No.', critical: true, rule }]
        },
      },
      'fixed delivery has critical dangers',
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
    [
      'a proof that has to stay, and that a later zero ends',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          const one = { ...step, to: undefined, action: 'inspect', check: { type: 'done' } }
          l.stages.length = 1
          l.stages[0].steps = [
            { ...one, id: 'dead', target: 'whole', until: ['fourths'], stays: true },
            { ...one, id: 'meter', target: 'fourths', until: ['dead'], stays: true },
            { ...one, id: 'dead-again', target: 'whole' },
          ]
        },
      },
      'The step "dead-again" changes it again',
    ],
    [
      'a proof that names a step without until',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          const one = { ...step, to: undefined, action: 'inspect', check: { type: 'done' } }
          l.stages[0].steps = [
            { ...one, id: 'dead', target: 'whole' },
            { ...one, id: 'meter', target: 'fourths', until: ['dead'], stays: true },
          ]
        },
      },
      '"dead" is not listed in materials',
    ],
    [
      'a hazard about taking apart what no step puts in place',
      {
        [labFile]: (l) =>
          l.hazards.push({
            id: 'cut',
            name: 'Paper cut',
            severity: 'caution',
            teaching: 'Hold the flat side.',
            rule: { type: 'require-before', step: 'cover-whole', before: 'measure-one', apart: true },
          }),
      },
      'hazards[0].rule.apart: The step "measure-one" has to put something on another thing',
    ],
    [
      'a hazard about taking apart that a step of the lab sets off',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          const one = { ...step, target: 'whole', to: undefined, check: { type: 'done' } }
          l.stages[0].steps = [
            { ...one, id: 'off', action: 'switch-off', target: 'fourths' },
            { ...one, id: 'filter', action: 'connect', to: 'fourths' },
            { ...one, id: 'on', action: 'switch-on', target: 'fourths' },
            { ...one, id: 'filter-out', action: 'disconnect' },
          ]
          l.hazards = [
            {
              id: 'running',
              name: 'Running',
              severity: 'danger',
              teaching: 'Switch it off first.',
              rule: { type: 'require-before', step: 'off', before: 'filter', apart: true },
            },
          ]
        },
      },
      'The step "filter-out" takes it apart while "off" does not hold',
    ],
    [
      'a hazard about taking apart that a lock taken away too early sets off',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          l.materials.push({ ...l.materials[0], id: 'halves' })
          const one = { ...step, target: 'whole', to: undefined, check: { type: 'done' } }
          l.stages[0].steps = [
            { ...one, id: 'off', action: 'wear', target: 'halves' },
            { ...one, id: 'filter', action: 'connect', to: 'fourths' },
            { ...one, id: 'on', action: 'pick-up', target: 'halves' },
            { ...one, id: 'filter-out', action: 'disconnect' },
          ]
          l.hazards = [
            {
              id: 'running',
              name: 'Running',
              severity: 'danger',
              teaching: 'Switch it off first.',
              rule: { type: 'require-before', step: 'off', before: 'filter', apart: true },
            },
          ]
        },
      },
      'The step "filter-out" takes it apart while "off" does not hold',
    ],
    [
      'a hazard about taking apart that glasses put away too early set off',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          l.materials.push({ ...l.materials[0], id: 'halves' })
          const one = { ...step, target: 'whole', to: undefined, check: { type: 'done' } }
          l.stages[0].steps = [
            { ...one, id: 'off', action: 'wear', target: 'halves' },
            { ...one, id: 'filter', action: 'connect', to: 'fourths' },
            { ...one, id: 'on', action: 'place', target: 'halves' },
            { ...one, id: 'filter-out', action: 'disconnect' },
          ]
          l.hazards = [
            {
              id: 'running',
              name: 'Running',
              severity: 'danger',
              teaching: 'Switch it off first.',
              rule: { type: 'require-before', step: 'off', before: 'filter', apart: true },
            },
          ]
        },
      },
      'The step "filter-out" takes it apart while "off" does not hold',
    ],
    [
      'a hazard about taking apart that a setting which only overlaps sets off',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          const one = { ...step, target: 'whole', to: undefined, check: { type: 'done' } }
          l.stages[0].steps = [
            {
              ...one,
              id: 'off',
              action: 'set',
              target: 'fourths',
              check: { type: 'range', property: 'speed', min: 0, max: 10 },
            },
            { ...one, id: 'filter', action: 'connect', to: 'fourths' },
            {
              ...one,
              id: 'on',
              action: 'set',
              target: 'fourths',
              check: { type: 'range', property: 'speed', min: 5, max: 50 },
            },
            { ...one, id: 'filter-out', action: 'disconnect' },
          ]
          l.hazards = [
            {
              id: 'running',
              name: 'Running',
              severity: 'danger',
              teaching: 'Switch it off first.',
              rule: { type: 'require-before', step: 'off', before: 'filter', apart: true },
            },
          ]
        },
      },
      'The step "filter-out" takes it apart while "off" does not hold',
    ],
    [
      'an exact hazard that an earlier step sets off',
      {
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          const set = (id: string, check: object) => ({ ...step, id, action: 'set', to: undefined, check })
          l.stages[0].steps = [
            set('first-round', { type: 'equals', property: 'turns', value: 6 }),
            { ...step, id: 'look', action: 'inspect', to: undefined, check: { type: 'done' } },
            set('next-round', { type: 'range', property: 'turns', min: 5, max: 7 }),
          ]
          l.hazards = [
            {
              id: 'unseen',
              name: 'Unseen',
              severity: 'danger',
              teaching: 'Look first.',
              rule: { type: 'require-before', step: 'look', before: 'next-round', exact: true },
            },
          ]
        },
      },
      'The step "first-round" sets the same as "next-round"',
    ],
    [
      'an exact hazard before a step that sets nothing',
      {
        [labFile]: (l) =>
          l.hazards.push({
            id: 'cut',
            name: 'Paper cut',
            severity: 'caution',
            teaching: 'Hold the flat side.',
            rule: { type: 'require-before', step: 'inspect-whole', before: 'cover-whole', exact: true },
          }),
      },
      'hazards[0].rule.exact: The step "cover-whole" has to be a set step',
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
    [
      'a discipline with too few points to have a result',
      { [assessmentFile]: (a) => (a.parts = [part('math.fractions'), part('math.geometry')]) },
      'Only 0 points are about this',
    ],
    [
      'a skill with 3 points and a floor that asks for two of them',
      bySkill(0.5),
      'or set the floor to 0.33 or less',
    ],
    [
      'an adaptive assessment by discipline',
      {
        [assessmentFile]: (a) => {
          a.parts = [part('math.fractions'), { ...part('math.fractions'), id: 'again' }]
          a.delivery = { mode: 'adaptive', minItems: 3, maxItems: 6, standardError: 0.4 }
        },
      },
      'Parts need fixed delivery',
    ],
  ]
  it('takes a floor for a skill with 3 points', () => {
    expect(problemsAfter(bySkill(0.25))).toEqual([])
  })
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

  it('lets a proof stand when a later zero asks for the breaker to be on', () => {
    const found = (isOn: boolean) =>
      problemsAfter({
        [labFile]: (l) => {
          const [step] = l.stages[0].steps
          const zero = { type: 'range', property: 'voltage', min: 0, max: 1 }
          const one = { ...step, to: undefined, action: 'measure', with: 'whole', check: zero }
          l.materials.push({ ...l.materials[0], id: 'halves' })
          l.stages.length = 1
          l.stages[0].steps = [
            { ...one, id: 'dead', target: 'whole', until: ['fourths'] },
            { ...one, id: 'meter', target: 'halves', until: ['dead'], stays: true },
            {
              ...one,
              id: 'on',
              with: undefined,
              action: 'switch-on',
              target: 'fourths',
              check: { type: 'done' },
            },
            {
              ...one,
              id: 'holder',
              target: 'whole',
              check: { ...zero, property: 'voltage-to-ground' },
              given: [
                {
                  target: 'fourths',
                  check: { type: 'equals', property: 'on', value: isOn },
                  feedback: 'No.',
                },
              ],
            },
          ]
        },
      })
    const told = expect.stringContaining('The step "holder" changes it again')
    expect(found(true)).not.toContainEqual(told)
    expect(found(false)).toContainEqual(told)
  })

  it.each(['set', 'switch-on'])('lets a %s step ask for several results of one simulation', (action) => {
    const found = (about: string, quantity = 1) =>
      problemsAfter({
        [labFile]: (l) => {
          const values = { start: 40, limit: 1, lose: 10, 'open-lose': 1, 'cost-lose': 10 }
          l.materials.push({
            id: 'valley',
            name: 'Valley',
            equipment: 'simulation-board',
            quantity,
            values,
          })
          l.stages[0].steps.push({
            id: 'plan',
            instruction: 'Find a plan.',
            action,
            target: 'valley',
            check: { type: 'range', property: 'failed', min: 0, max: 5 },
            given: [
              { target: about, check: { type: 'range', property: 'cost', min: 0, max: 40 }, feedback: 'F' },
            ],
          })
        },
      })
    expect(found('valley')).toEqual([])
    expect(found('whole')).toEqual([expect.stringContaining('of the same single simulation board')])
    // Two boards could each meet one of the rules.
    expect(found('valley', 2)).toEqual([expect.stringContaining('of the same single simulation board')])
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

  it('lets a lesson happen in a room by name', () => {
    const files = museum()
    const lesson = JSON.parse(files.get(lessonFile)!)
    const place = { room: 'field-station', bay: 'meadow' }
    expect(problems(files.set(lessonFile, JSON.stringify({ ...lesson, place })))).toEqual([])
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

describe('pathways', () => {
  const skill = (id: string, prerequisites: string[], baseline: boolean) => ({
    id: `wood.shop.${id}`,
    name: id,
    grade: 5,
    prerequisites: prerequisites.map((name) => `wood.shop.${name}`),
    standards: [{ framework: 'x', code: '1' }],
    aptitudes: { spatial: 1 },
    baseline,
  })
  const pathway = {
    id: 'carpentry',
    title: 'Carpentry',
    summary: 'Build things.',
    family: 'trade',
    aptitudes: { spatial: 0.6, mechanical: 0.4 },
    interests: { realistic: 1 },
    stages: [
      { id: 'start', title: 'Start', summary: 'Measure.', skills: ['wood.shop.measure'] },
      { id: 'build', title: 'Build', summary: 'Join.', skills: ['wood.shop.join'] },
    ],
    taster: { title: 'Try it', minutes: 5, body: 'Measure a book.', skills: ['wood.shop.measure'] },
    careers: [{ code: '47-2031.00', title: 'Carpenters' }],
    nextSteps: [{ id: 'club', kind: 'training', title: 'Join a club', body: 'Ask nearby.' }],
    sources: [
      {
        id: 'onet',
        title: 'Carpenters',
        publisher: 'O*NET',
        url: 'https://example.org/carpenters',
        accessed: '2026-12-27',
        use: 'reference',
      },
    ],
  }
  function withPathway(edit: Edit = () => {}) {
    const document = structuredClone(pathway)
    edit(document)
    return sample()
      .set('subjects/wood.json', JSON.stringify({ id: 'wood', title: 'Wood', summary: 'Wood.' }))
      .set(
        'skills/wood.json',
        JSON.stringify({
          id: 'wood',
          skills: [
            skill('measure', [], true),
            skill('cut', ['measure'], false),
            skill('join', ['cut'], false),
          ],
        }),
      )
      .set('pathways/carpentry.json', JSON.stringify(document))
  }
  const link = (p: any) => {
    p.taster.course = 'sample-fractions'
    p.taster.activity = { type: 'lesson', id: 'one-part' }
  }

  it('loads and goes into the index with the skills of every stage', () => {
    const { library, problems } = validateContent(withPathway())
    expect(problems).toEqual([])
    const index = buildIndex(library, false)
    expect(index.pathways).toMatchObject([
      { id: 'carpentry', family: 'trade', skills: ['wood.shop.measure', 'wood.shop.join'] },
    ])
    expect(isShipped('pathways/carpentry.json', index, library)).toBe(true)
  })

  it('links a taster to its course only when learners can open it', () => {
    const { library, problems } = validateContent(withPathway(link))
    expect(problems).toEqual([])
    const taster = (drafts: boolean) =>
      shippedPathway(library.pathways.get('carpentry')!, buildIndex(library, drafts)).taster
    expect(taster(true).course).toBe('sample-fractions')
    expect(taster(false)).toEqual(pathway.taster)
  })

  const project = (p: any) =>
    (p.project = {
      title: 'Lay it out',
      summary: 'Two sittings.',
      parts: ['fraction-strips', 'second'].map((lab) => ({ course: 'sample-fractions', lab })),
    })
  /** The sample course has one lab, so the second part is a copy of it. */
  const twoLabs = (edit: Edit) => {
    const files = withPathway(edit)
    const course = JSON.parse(files.get(courseFile)!)
    course.units[0].activities.push({ type: 'lab', id: 'second' })
    course.minutes += JSON.parse(files.get(labFile)!).minutes
    return files
      .set(courseFile, JSON.stringify(course))
      .set(`${root}/labs/second.json`, JSON.stringify({ ...JSON.parse(files.get(labFile)!), id: 'second' }))
  }

  it('offers a project only when learners can open every part', () => {
    const { library, problems } = validateContent(twoLabs(project))
    expect(problems).toEqual([])
    const [draft, live] = [buildIndex(library, true), buildIndex(library, false)]
    expect(draft.pathways[0].project).toEqual({
      title: 'Lay it out',
      parts: ['sample-fractions.fraction-strips', 'sample-fractions.second'],
    })
    expect(live.pathways[0]).not.toHaveProperty('project')
    expect(shippedPathway(library.pathways.get('carpentry')!, draft).project?.parts).toHaveLength(2)
    expect(shippedPathway(library.pathways.get('carpentry')!, live)).not.toHaveProperty('project')
  })

  it('checks the labs and pathways of a lab path, and shows it when each route has an open lab', () => {
    const route = (pathway: string, lab = 'fraction-strips') => ({
      pathway,
      labs: [{ course: 'sample-fractions', lab }],
    })
    const withLabPath = (trade = route('carpentry')) =>
      withPathway()
        .set('pathways/drafting.json', JSON.stringify({ ...pathway, id: 'drafting', family: 'technical' }))
        .set('pathways/arts.json', JSON.stringify({ ...pathway, id: 'arts', family: 'advanced' }))
        .set(
          'lab-paths/shapes.json',
          JSON.stringify({
            id: 'shapes',
            title: 'Shapes',
            summary: 'Cut and draw.',
            routes: { trade, technical: route('drafting'), advanced: route('arts') },
          }),
        )
    const { library, problems } = validateContent(withLabPath())
    expect(problems).toEqual([])
    expect(buildIndex(library, true).labPaths).toMatchObject([
      {
        id: 'shapes',
        routes: { trade: { pathway: 'carpentry', labs: ['sample-fractions.fraction-strips'] } },
      },
    ])
    // The course is a draft.
    expect(buildIndex(library, false).labPaths).toEqual([])
    const messages = (trade: ReturnType<typeof route>) =>
      validateContent(withLabPath(trade)).problems.map(({ message }) => message)
    expect(messages(route('arts'))).toEqual(['Pathway "arts" belongs to "advanced"'])
    expect(messages(route('gold'))).toEqual(['There is no pathways/gold.json'])
    expect(messages(route('carpentry', 'gone'))).toEqual(['Course "sample-fractions" has no lab "gone"'])
  })

  it('refuses a lab and a lesson with the same id in a course', () => {
    const files = twoLabs(() => {})
    const lesson = files.get(lessonFile)!
    files.delete(lessonFile)
    files.set(`${root}/lessons/second.json`, JSON.stringify({ ...JSON.parse(lesson), id: 'second' }))
    files.set(courseFile, files.get(courseFile)!.replace('one-part', 'second'))
    expect(problems(files)).toEqual([expect.stringContaining('Another activity of this course has the id')])
  })

  it.each<[string, Edit, string]>([
    [
      'a project with a lab that does not exist',
      (p) => (project(p).parts[1].lab = 'nope'),
      'project.parts[1].lab: Course "sample-fractions" has no lab "nope"',
    ],
    [
      'a project with a course that does not exist',
      (p) => (project(p).parts[1].course = 'nope'),
      'There is no courses/nope',
    ],
    [
      'a project with the same lab twice',
      (p) => (project(p).parts[1].lab = 'fraction-strips'),
      'listed twice',
    ],
    ['a project in one part', (p) => project(p).parts.pop(), 'project.parts'],
  ])('refuses %s', (_, edit, expected) => {
    const found = problems(twoLabs(edit))
    expect(found).toHaveLength(1)
    expect(found[0]).toContain(expected)
  })

  it.each<[string, Edit, string]>([
    ['an unknown skill', (p) => p.stages[0].skills.push('wood.shop.nope'), 'wood.shop.nope'],
    ['a skill in two stages', (p) => p.stages[1].skills.push('wood.shop.measure'), 'two stages'],
    [
      'a skill before one it needs, even through another',
      (p) => p.stages.splice(0, 2, { ...p.stages[0], skills: ['wood.shop.join', 'wood.shop.measure'] }),
      'comes later',
    ],
    ['no baseline skill', (p) => p.stages.shift(), 'baseline skill'],
    ['weights that miss 1', (p) => (p.aptitudes.spatial = 0.9), 'add up to 1'],
    ['no interests', (p) => (p.interests = {}), 'higher weight'],
    [
      'the same weight for everything',
      (p) => (p.aptitudes = Object.fromEntries(DIMENSIONS.map((name) => [name, 1 / DIMENSIONS.length]))),
      'higher weight',
    ],
    [
      'steps for one country only',
      (p) => Object.assign(p.nextSteps[0], { region: 'US', sources: ['onet'] }),
      'any country',
    ],
    [
      'a step for one country without a source',
      (p) => p.nextSteps.push({ ...p.nextSteps[0], id: 'other', region: 'US' }),
      'needs a source',
    ],
    [
      'a taster from another subject',
      (p) => (p.taster.skills = ['math.counting.count-to-100']),
      'not part of the pathway',
    ],
    ['a long taster', (p) => (p.taster.minutes = 20), 'taster.minutes'],
    ['a course without an activity', (p) => (p.taster.course = 'sample-fractions'), 'together'],
    ['a career code in another form', (p) => (p.careers[0].code = '47-2031'), 'O*NET-SOC'],
    [
      'a country code that is not one',
      (p) => p.nextSteps.push({ ...p.nextSteps[0], id: 'other', region: 'UK', sources: ['onet'] }),
      'country code',
    ],
    ['an unknown source', (p) => (p.nextSteps[0].sources = ['book']), 'not listed in the sources'],
    [
      'a course that does not exist',
      (p) => {
        link(p)
        p.taster.course = 'nope'
      },
      'There is no courses/nope',
    ],
    [
      'an activity that does not exist',
      (p) => {
        link(p)
        p.taster.activity.id = 'nope'
      },
      'has no lesson "nope"',
    ],
  ])('refuses %s', (_, edit, expected) => {
    const found = problems(withPathway(edit))
    expect(found).toHaveLength(1)
    expect(found[0]).toContain(expected)
  })
})

describe('study models', () => {
  const modelFile = 'models/petrol-engine.json'
  const engine = readFileSync(`content/${modelFile}`, 'utf8')
  const steps = [
    {
      id: 'open',
      instruction: 'Cut it open.',
      action: 'set',
      target: 'engine',
      check: equals('view', 'cutaway'),
    },
    {
      id: 'find',
      instruction: 'Find it.',
      action: 'inspect',
      target: 'engine-piston',
      check: { type: 'done' },
    },
  ]
  function equals(property: string, value: unknown) {
    return { type: 'equals', property, value }
  }

  /** The sample course with the engine in its lab. The edits get the model, the lab, the lesson and the course. */
  function study(edit: (m: any, lab: any, lesson: any, course: any) => void = () => {}) {
    const files = sample()
    const read = (file: string) => JSON.parse(files.get(file)!)
    const [model, lab, lesson, course] = [
      JSON.parse(engine),
      read(labFile),
      read(lessonFile),
      read(courseFile),
    ]
    lab.materials = [
      { id: 'engine', name: 'Petrol engine', equipment: 'study-model', model: 'petrol-engine' },
    ]
    lab.stages = [{ id: 'look', title: 'Look', ordered: true, steps: structuredClone(steps) }]
    lab.hazards = []
    course.model = 'petrol-engine'
    edit(model, lab, lesson, course)
    return files
      .set(modelFile, JSON.stringify(model))
      .set('models/media/petrol-engine/low.glbz', '')
      .set(labFile, JSON.stringify(lab))
      .set(lessonFile, JSON.stringify(lesson))
      .set(courseFile, JSON.stringify(course))
  }
  const scene = (lesson: any) => lesson.steps.find((step: any) => step.type === 'scene')

  it('loads a model that a lab and a lesson show, and ships only that one', () => {
    const files = study((_, __, lesson) =>
      Object.assign(scene(lesson), {
        model: 'petrol-engine',
        target: 'piston',
        view: 'cutaway',
        step: 'bang',
      }),
    ).set('models/human-heart.json', readFileSync('content/models/human-heart.json', 'utf8'))
    const { library, problems } = validateContent(files)
    expect(problems).toEqual([])
    const shipped = (drafts: boolean) =>
      [...files.keys()].filter(
        (file) => file.startsWith('models/') && isShipped(file, buildIndex(library, drafts), library),
      )
    expect(shipped(true)).toEqual([modelFile, 'models/media/petrol-engine/low.glbz'])
    expect(shipped(false)).toEqual([])
  })

  it('keeps the names of steps out of a lab only when their texts do not say them', () => {
    const quiet = (edit: (m: any, lab: any) => void = () => {}) =>
      validateContent(
        study((m, lab) => {
          lab.materials[0].stepNames = false
          m.steps.forEach((step: any, i: number) => Object.assign(step, { name: `Name ${i}` }))
          edit(m, lab)
        }),
      ).problems.map((problem) => JSON.stringify(problem))
    expect(quiet()).toEqual([])
    expect(quiet((m) => (m.steps[1].body = 'This is name 1.'))).toEqual([
      expect.stringContaining('says the name'),
    ])
    expect(quiet((m) => (m.steps[0].body = 'Next comes name 1.'))).toHaveLength(1)
    expect(quiet((m) => (m.steps[1].body = 'It has name 10.'))).toEqual([])
    expect(
      quiet((m, lab) => {
        delete m.steps
        delete m.speed
        lab.stages[0].steps = [lab.stages[0].steps.find(({ action }: any) => action === 'inspect')]
      }).join(),
    ).toContain('This model has no steps')
    expect(
      quiet((_, lab) => lab.materials.push({ id: 'cup', name: 'Cup', equipment: 'cup', stepNames: false })),
    ).toEqual([expect.stringContaining('has steps with names')])
  })

  it.each<[string, (m: any) => void, string]>([
    ['no shell', (m) => m.parts.forEach((p: any) => (p.layer = 'inside')), 'parts: No part is a shell'],
    [
      'nothing inside',
      (m) => m.parts.forEach((p: any) => Object.assign(p, { layer: 'outside' })),
      'No part is inside',
    ],
    ['a part without words', (m) => (m.parts[4].about = ' '), 'parts[4].about: Must not be blank'],
    [
      'a group that is not there',
      (m) => (m.parts[4].group = 'x'),
      'parts[4].group: This model has no group "x"',
    ],
    [
      'a step with an unknown part',
      (m) => (m.steps[0].parts[0] = 'x'),
      'steps[0].parts[0]: This model has no part',
    ],
    ['a close-up of an unknown part', (m) => (m.steps[0].closeUp = 'x'), 'steps[0].closeUp'],
    ['a step outside the cycle', (m) => (m.steps[0].at = 2), 'steps[0].at'],
    [
      'a step without a source',
      (m) => delete m.steps[0].sources,
      'steps[0].sources: This field is required',
    ],
    [
      'a fact without a source',
      (m) => delete m.facts[0].sources,
      'facts[0].sources: This field is required',
    ],
    [
      'a source that is not listed',
      (m) => (m.facts[0].sources = ['x']),
      '"x" is not listed in the sources',
    ],
    ['a source without a quote', (m) => (m.sources[0].quotes = []), 'sources[0].quotes'],
    ['steps without a speed', (m) => delete m.speed, 'speed: Say how fast'],
    ['a speed that could flash', (m) => (m.speed.to = 3), 'speed.to'],
    ['a setting that jumps past its end', (m) => (m.settings[0].step = 500), 'Whole steps'],
    ['Markdown in plain text', (m) => (m.parts[4].about = '**b**'), 'plain text'],
    ['a reading of an unknown setting', (m) => (m.readings[0].setting = 'x'), 'no setting "x"'],
    [
      'a setting named like a built-in one',
      (m) => (m.settings[0].property = 'view'),
      'has this property already',
    ],
    [
      'a layer named like a view',
      (m) => (m.layers = [{ id: 'cutaway', name: 'x', hides: ['cover'] }]),
      'name of a view',
    ],
    ['the name for no model', (m) => (m.id = 'none'), 'stands for no model'],
  ])('refuses %s', (_, edit, message) => {
    const found = problems(study(edit)).filter((line) => line.startsWith(modelFile))
    expect(found.join('\n')).toContain(message)
  })

  it.each<[string, (lab: any) => void, string]>([
    ['no model', (l) => delete l.materials[0].model, 'materials[0].model: Name a file'],
    [
      'an unknown model',
      (l) => (l.materials[0].model = 'x'),
      'materials[0].model: There is no models/x.json',
    ],
    ['a model on other equipment', (l) => (l.materials[0].equipment = 'mat'), 'Only the equipment'],
    ['two of them', (l) => (l.materials[0].quantity = 2), 'one study model'],
    ['an unknown part', (l) => (l.stages[0].steps[1].target = 'engine-wing'), 'has no part "wing"'],
    [
      'an unknown part that is right too',
      (l) => Object.assign(l.stages[0].steps[1], { find: true, also: ['engine-wing'] }),
      'has no part "wing"',
    ],
    [
      'other right things when nothing has to be found',
      (l) => Object.assign(l.stages[0].steps[1], { find: false, also: ['engine-piston'] }),
      'Only a step that finds something',
    ],
    ['an unknown view', (l) => (l.stages[0].steps[0].check.value = 'x-ray'), '"view" is one of: complete'],
    [
      'an unknown setting',
      (l) => (l.stages[0].steps[0].check = equals('color', 'red')),
      'This model has no "color"',
    ],
    [
      'a value out of reach',
      (l) => (l.stages[0].steps[0].check = equals('throttle', 120)),
      'No setting brings "throttle" there. It can be 10, 20',
    ],
    ['a step to set a part', (l) => (l.stages[0].steps[1].action = 'set'), 'can only be inspected'],
    [
      'a value between two steps',
      (l) => (l.stages[0].steps[0].check = equals('throttle', 35)),
      'No setting brings',
    ],
    [
      'a reading that no setting gives',
      (l) => (l.stages[0].steps[0].check = equals('engine-speed', 3000)),
      'No setting brings',
    ],
    [
      'a step to set the picked part',
      (l) => (l.stages[0].steps[0].check = equals('part', 'piston')),
      'inspect step',
    ],
    [
      'a switch that is on when off',
      (l) => Object.assign(l.stages[0].steps[0], { action: 'switch-on', check: equals('running', false) }),
      '"running" is true after this',
    ],
    [
      'a limit on a part',
      (l) =>
        (l.hazards = [
          {
            id: 'hot',
            name: 'Hot',
            severity: 'caution',
            teaching: 'x',
            rule: { type: 'limit', target: 'engine-piston', property: 'heat', max: 3 },
          },
        ]),
      'A part has no settings',
    ],
    ['a step to wear it', (l) => (l.stages[0].steps[0].action = 'wear'), 'can be inspected, set'],
  ])('refuses a lab with %s', (_, edit, message) => {
    expect(problems(study((_, lab) => edit(lab))).join('\n')).toContain(message)
  })

  it('checks what a lesson shows', () => {
    const show = (fields: object) =>
      problems(
        study((_, __, lesson) =>
          Object.assign(scene(lesson), { model: 'petrol-engine', target: 'piston' }, fields),
        ),
      )
    expect(show({ target: 'wing' })[0]).toContain('"wing" is not the model or a part of it')
    expect(show({ view: 'x-ray' })[0]).toContain('The view is one of')
    expect(show({ step: 'x' })[0]).toContain('has no step "x"')
    expect(show({ model: undefined, view: 'cutaway' })[0]).toContain('Name the model')
  })

  it('wants a course to show the model it names, or to say why it has none', () => {
    const course = (fields: object) =>
      problems(
        study((_, lab, __, c) => {
          if ('model' in fields) lab.materials[0].model = 'petrol-engine'
          Object.assign(c, fields)
        }),
      )
    expect(course({ model: 'human-heart' })[0]).toContain('There is no models/human-heart.json')
    const unmade = study()
    unmade.delete('models/media/petrol-engine/low.glbz')
    expect(problems(unmade)[0]).toContain('has no shapes yet')
    expect(course({ model: 'none' })[0]).toContain('Give a reason')
    expect(course({ model: 'none', modelReason: 'It is about words.' })).toEqual([])
    expect(problems(sample().set(modelFile, engine))).toEqual([])
    const files = sample().set(modelFile, engine).set('models/media/petrol-engine/low.glbz', '')
    const plain = JSON.parse(files.get(courseFile)!)
    files.set(courseFile, JSON.stringify({ ...plain, model: 'petrol-engine' }))
    expect(problems(files)[0]).toContain('No lesson, lab or assessment of the course shows this model')
  })
})

describe('journeys', () => {
  const journeyFile = 'journeys/nile.json'
  const words = { about: 'A red marker.', story: 'People built here.', sources: ['atlas'] }
  const journey = {
    id: 'nile',
    title: 'Along the Nile',
    summary: 'Two places by a river.',
    sources: [
      {
        id: 'atlas',
        title: 'Atlas',
        publisher: 'A library',
        url: 'https://example.org/atlas',
        accessed: '2026-12-27',
        use: 'reference',
      },
    ],
    locations: [
      {
        ...words,
        id: 'giza',
        name: 'Giza',
        latitude: 30,
        longitude: 31.1,
        site: {
          land: 'desert',
          water: 'river',
          scenery: [{ form: 'palm', x: -14, z: 28 }],
          points: [{ ...words, id: 'great-pyramid', name: 'Great Pyramid', form: 'pyramid', x: 10, z: 60 }],
        },
      },
      { ...words, id: 'aswan', name: 'Aswan', latitude: 24.1, longitude: 32.9 },
    ],
  }

  /** The sample course as a geography course, or with only its lesson on a journey. */
  function travel(
    edit: Edit = () => {},
    place: object = { journey: 'nile', bay: 'giza' },
    lessonOnly = false,
  ) {
    const files = sample()
    const course = JSON.parse(files.get(courseFile)!)
    course.environment = lessonOnly ? { kind: 'book' } : { kind: 'geography', ...place }
    files.set(courseFile, JSON.stringify(course))
    for (const file of [lessonFile, labFile, assessmentFile]) {
      const document = JSON.parse(files.get(file)!)
      delete document.place
      if (lessonOnly && file === lessonFile) document.place = place
      files.set(file, JSON.stringify(document))
    }
    const document = structuredClone(journey)
    edit(document)
    return files.set(journeyFile, JSON.stringify(document))
  }

  it('loads a journey that a course or a lesson names, and lists it', () => {
    for (const lessonOnly of [false, true]) {
      const { library, problems } = validateContent(travel(undefined, undefined, lessonOnly))
      expect(problems).toEqual([])
      expect(buildIndex(library, true).journeys).toEqual(['nile'])
      expect(buildIndex(library, false).journeys).toEqual([])
    }
  })

  it('goes out with its pictures', () => {
    const files = travel((j) => {
      j.locations[0].site.points[0].image = { src: 'media/pyramid.webp', alt: 'A pyramid' }
      j.locations[1].image = { src: 'media/dam.webp', alt: 'A dam' }
    })
    for (const name of ['pyramid', 'dam', 'other']) files.set(`journeys/media/${name}.webp`, '')
    const { library, problems } = validateContent(files)
    expect(problems).toEqual([])
    const shipped = (drafts: boolean) =>
      [...files.keys()]
        .filter(
          (file) => file.startsWith('journeys/') && isShipped(file, buildIndex(library, drafts), library),
        )
        .sort()
    expect(shipped(true)).toEqual(['journeys/media/dam.webp', 'journeys/media/pyramid.webp', journeyFile])
    expect(shipped(false)).toEqual([])
  })

  it.each<[string, Edit, string]>([
    ['a point with the id of a location', (j) => (j.locations[0].site.points[0].id = 'aswan'), 'same id'],
    ['an id that the globe uses', (j) => (j.locations[1].id = 'world-map'), 'same id'],
    ['a location named like a site', (j) => (j.locations[1].id = 'giza-site'), 'same id'],
    ['a latitude past the pole', (j) => (j.locations[1].latitude = 91), 'latitude'],
    ['an unknown kind of land', (j) => (j.locations[0].site.land = 'lava'), 'land'],
    ['a site with nothing to see', (j) => (j.locations[0].site.points = []), 'points'],
    ['an unknown source', (j) => (j.locations[1].sources = ['book']), 'not listed in the sources'],
  ])('refuses %s', (_, edit, expected) => {
    const found = problems(travel(edit))
    expect(found).toHaveLength(1)
    expect(found[0]).toContain(expected)
  })

  it('keeps a history course in its museum, and wants a journey for a location', () => {
    expect(problems(travel(undefined, { kind: 'history', variant: 'rivers', journey: 'nile' }))).toContain(
      `${courseFile} environment.journey: A history course happens in its wing. Name the journey in the lessons that leave it`,
    )
    expect(problems(travel(undefined, { bay: 'giza' }))).toEqual([
      `${courseFile} environment.bay: A bay in a geography course is a location, so name its journey too`,
    ])
  })

  it('lets a lesson happen in a room by name, which has no journey', () => {
    const at = (place: object) => {
      const files = travel()
      const lesson = JSON.parse(files.get(lessonFile)!)
      return problems(files.set(lessonFile, JSON.stringify({ ...lesson, place })))
    }
    expect(at({ room: 'field-station', bay: 'meadow' })).toEqual([])
    expect(at({ room: 'field-station', journey: 'nile' })).toEqual([
      `${lessonFile} place.journey: A journey happens at the globe, so name a room or a journey`,
    ])
  })

  it('allows one globe in a lab, and only where the room has one', () => {
    const withGlobes = (place: object | undefined, ...quantities: number[]) => {
      const files = travel(undefined, undefined, true)
      const lab = JSON.parse(files.get(labFile)!)
      quantities.forEach((quantity, i) =>
        lab.materials.push({ id: `globe-${i}`, name: 'Globe', equipment: 'globe', quantity }),
      )
      const at = `${labFile} materials[${lab.materials.length - 1}]`
      files.set(labFile, JSON.stringify({ ...lab, place }))
      return problems(files).map((problem) => problem.replace(at, 'last'))
    }
    const nile = { journey: 'nile' }
    expect(withGlobes(nile, 1)).toEqual([])
    expect(withGlobes(nile, 1, 1)).toEqual(['last: The room has only one globe'])
    expect(withGlobes(nile, 2)).toEqual(['last: The room has only one globe'])
    expect(withGlobes({ room: 'field-station' }, 1)).toHaveLength(1)
    expect(withGlobes(undefined, 1)).toEqual([
      'last: Only a geography course and a place with a journey have the globe',
    ])
  })

  it('wants pins with coordinates, and two places for a route', () => {
    const withPins = (place: object | undefined, ...materials: object[]) => {
      const files = travel(undefined, undefined, true)
      const lab = JSON.parse(files.get(labFile)!)
      lab.materials.push(...materials.map((one, i) => ({ id: `extra-${i}`, name: 'Extra', ...one })))
      files.set(labFile, JSON.stringify({ ...lab, place }))
      return problems(files).map((problem) => problem.replace(/^.*\]\.?/, ''))
    }
    const nile = { journey: 'nile' }
    const pin = { equipment: 'map-pin', values: { latitude: 30, longitude: 31 } }
    const route = { equipment: 'route' }
    expect(withPins(nile, pin, pin, route)).toEqual([])
    expect(withPins(nile, route)).toEqual([])
    expect(withPins(nile, pin, route)[0]).toContain('A route needs two pins')
    expect(withPins(nile, { ...pin, values: { latitude: 95, longitude: 0 } })[0]).toContain(
      'needs its latitude',
    )
    expect(withPins(nile, { ...pin, quantity: 2 })[0]).toContain('an entry of its own')
    expect(withPins(undefined, pin)[0]).toContain('Only a geography course')
  })

  it('wants to know what an unknown powder is', () => {
    const withPowder = (values?: Record<string, number>) => {
      const files = travel(undefined, undefined, true)
      const lab = JSON.parse(files.get(labFile)!)
      lab.materials.push({ id: 'jar', name: 'Jar', equipment: 'white-powder', values })
      files.set(labFile, JSON.stringify(lab))
      return problems(files).join()
    }
    expect(withPowder({ powder: 3 })).toBe('')
    for (const values of [undefined, { powder: 4 }])
      expect(withPowder(values)).toContain('Say which powder it is')
  })

  it('refuses a place that is not on the journey', () => {
    expect(problems(travel(undefined, { journey: 'amazon' }))).toEqual([
      `${courseFile} environment.journey: There is no journeys/amazon.json`,
    ])
    expect(problems(travel(undefined, { journey: 'nile', bay: 'cairo' }, true))).toEqual([
      `${lessonFile} place.bay: There is no location "cairo" in journeys/nile.json`,
    ])
    expect(problems(travel(undefined, { journey: 'nile', bay: 'aswan' }))).toEqual([
      `${courseFile} environment.bay: "aswan" in journeys/nile.json has no site, so nobody can go there`,
    ])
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
