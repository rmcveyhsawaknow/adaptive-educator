import { describe, expect, it } from 'vitest'
import type { Catalog, CatalogCourse } from '../../src/engine/catalog'
import { LabGuide, LABS, offeredBeside, type LabTries } from '../../src/engine/labs'
import { Mastery } from '../../src/engine/mastery'
import { Planner } from '../../src/engine/plan'
import type { EngineRecords, EngineState } from '../../src/engine/records'
import { GRADE_LEVEL } from '../../src/engine/scale'
import { SkillGraph, type SkillNode } from '../../src/engine/skill-graph'

const NOON = new Date(2026, 11, 30, 12).getTime()
const node = (id: string, grade: number, ...prerequisites: string[]): SkillNode => ({
  id,
  name: `Name of ${id}`,
  grade,
  prerequisites,
  standards: [],
  aptitudes: id.startsWith('math') ? { quantitative: 1 } : { mechanical: 1 },
  baseline: false,
})
const graph = new SkillGraph([
  node('math.number.count', 4),
  node('math.number.ratio', 6, 'math.number.count'),
  node('math.number.slope', 7, 'math.number.ratio'),
  node('math.number.curve', 11, 'math.number.slope'),
  node('science.force.push', 6),
  node('science.force.lever', 7, 'science.force.push'),
  node('practical.safety.glasses', 6),
  node('practical.tools.saw', 7, 'practical.safety.glasses'),
])
const course = (
  id: string,
  subject: string,
  activities: [CatalogCourse['activities'][number]['type'], string, ...string[]][],
  more: Partial<CatalogCourse> = {},
): CatalogCourse => ({
  id,
  subject,
  trade: subject === 'practical',
  activities: activities.map(([type, id, ...skills]) => ({ type, id, skills, minutes: 10 })),
  ...more,
})
const catalog: Catalog = {
  subjects: ['math', 'science', 'practical'].map((id) => ({ id, name: id })),
  courses: [
    course(
      'ratios',
      'math',
      [
        ['lesson', 'far', 'math.number.count'],
        ['lesson', 'near', 'math.number.ratio'],
        ['lab', 'mix', 'math.number.ratio'],
        ['assessment', 'check', 'math.number.ratio'],
      ],
      { fields: ['physics'] },
    ),
    course('counting', 'math', [['lab', 'beads', 'math.number.count']]),
    course('slopes', 'math', [
      ['lesson', 'hill', 'math.number.slope'],
      ['lab', 'ramp', 'math.number.slope', 'math.number.ratio'],
      ['lab', 'curve', 'math.number.curve'],
    ]),
    course('scale', 'math', [['lab', 'map', 'math.number.ratio']]),
    course(
      'levers',
      'science',
      [
        ['lesson', 'push', 'science.force.push'],
        ['lab', 'seesaw', 'science.force.lever'],
      ],
      { fields: ['physics'] },
    ),
    course('shop', 'practical', [
      ['lesson', 'glasses', 'practical.safety.glasses'],
      ['lab', 'ready', 'practical.safety.glasses'],
      ['lab', 'cut', 'practical.tools.saw'],
    ]),
  ],
  fields: [{ id: 'physics', kind: 'field', title: 'Physics', skills: [] }],
}
const planner = new Planner(graph, catalog)
const learner = (records: Partial<EngineRecords> = {}, mastery: EngineState['mastery'] = []) => ({
  mastery,
  records: { start: { grade: 6 }, ...records },
})
const guide = (tries: LabTries = new Map(), state: EngineState = learner()) =>
  new LabGuide(graph, catalog, planner, state, NOON, tries)
const keys = (steps: readonly { course: string; activity: string }[]) =>
  steps.map(({ course, activity }) => `${course}.${activity}`)
const tried = (passed: boolean, ...labs: string[]): LabTries =>
  new Map(labs.map((key) => [key, { time: NOON - 1000, passed }]))
/** Right answers of their own, as safety asks. */
const shown = (skill: string) => {
  const mastery = new Mastery(graph, learner())
  mastery.seed([skill], GRADE_LEVEL[6]! + 3, 0.2, NOON)
  return mastery.changes().map((record) => ({
    ...record,
    attempts: 6,
    lastSeen: NOON,
    information: 10,
    weighted: 10 * (GRADE_LEVEL[6]! + 3),
  }))
}

describe('labs to start with', () => {
  it('names three different subjects, each with a reason', () => {
    const steps = guide().start()
    expect(steps).toHaveLength(LABS.count)
    expect(new Set(steps.map(({ subject }) => subject)).size).toBe(3)
    for (const { type, reason } of steps) {
      expect(type).toBe('lab')
      expect(reason).toMatch(/\.$/)
    }
  })

  it('leaves out what is far above the learner, and what they have done', () => {
    const all = guide(tried(true, 'scale.map')).start(20)
    expect(keys(all)).not.toContain('slopes.curve')
    expect(keys(all)).not.toContain('scale.map')
  })

  it('offers the safety lab in place of a trade lab until safety is shown', () => {
    const before = guide().start(20)
    expect(keys(before)).toContain('shop.ready')
    expect(keys(before)).not.toContain('shop.cut')
    expect(keys(guide(new Map(), learner({}, shown('practical.safety.glasses'))).start(20))).toContain(
      'shop.cut',
    )
  })

  it('starts with what follows from the last lab that went well', () => {
    expect(guide(tried(true, 'ratios.mix')).start()[0]).toMatchObject({
      course: 'slopes',
      activity: 'ramp',
    })
  })

  it('names a strength only when the evidence is clear', () => {
    const strong = shown('math.number.count')
    const [first] = guide(new Map(), learner({}, strong)).start()
    expect(first).toMatchObject({
      subject: 'math',
      reason: 'You are strong in numbers, and this lab uses it.',
    })
    const dismissed = guide(new Map(), learner({ dismissedStrengths: ['quantitative'] }, strong)).start()
    for (const { reason } of dismissed) expect(reason).not.toContain('strong')
  })

  it('gives the same answer for the same day', () => {
    expect(guide().start()).toEqual(guide().start())
  })
})

describe('after a lab that went well', () => {
  it('names the same field only for another subject', () => {
    for (const key of ['ratios.mix', 'levers.seesaw'])
      for (const { reason, subject } of guide(tried(true, key)).next(key))
        if (reason.includes('same field'))
          expect(subject).not.toBe(key === 'ratios.mix' ? 'math' : 'science')
  })

  it('goes further, then uses the skill elsewhere, then stays in the field', () => {
    const steps = guide(tried(true, 'ratios.mix')).next('ratios.mix')
    expect(keys(steps)).toEqual(['slopes.ramp', 'scale.map', 'levers.seesaw'])
    expect(steps.map(({ reason }) => reason)).toEqual([
      'This goes further: Name of math.number.slope.',
      'This uses the same skill in a new way: Name of math.number.ratio.',
      'This belongs to the same field: Physics.',
    ])
  })

  it('never names the lab itself, and nothing for one that is gone', () => {
    expect(keys(guide().next('ratios.mix', 20))).not.toContain('ratios.mix')
    expect(guide().next('gone.lab')).toEqual([])
  })
})

describe('the way back', () => {
  it('offers the safety a lesson needs before that lesson', () => {
    const unsafe: Catalog = {
      ...catalog,
      courses: [
        ...catalog.courses,
        course('pipes', 'science', [
          ['lesson', 'drain', 'science.force.push', 'practical.tools.saw'],
          ['lab', 'sink', 'science.force.push'],
        ]),
      ],
    }
    const way = (state: EngineState) =>
      new LabGuide(
        graph,
        unsafe,
        new Planner(graph, unsafe),
        state,
        NOON,
        tried(false, 'pipes.sink'),
      ).wayBack('pipes.sink')
    const before = way(learner())
    expect(keys(before.steps)).toContain('shop.glasses')
    expect(keys(before.steps)).not.toContain('pipes.drain')
    expect(way(learner({ finished: { 'shop.glasses': NOON } })).done).toBe(1)
    expect(keys(way(learner({}, shown('practical.safety.glasses'))).steps)).toContain('pipes.drain')
  })

  const failed = tried(false, 'slopes.ramp')

  it('goes from a basic to the lesson to a smaller lab', () => {
    // Grade 5 more likely misses the ratio beneath the slope.
    const state = learner({ start: { grade: 5 } })
    const { steps, done } = guide(failed, state).wayBack('slopes.ramp')
    expect(done).toBe(0)
    expect(keys(steps)).toEqual(['ratios.near', 'slopes.hill', 'counting.beads'])
    expect(steps[0]!.reason).toBe('The lab builds on this: Name of math.number.ratio.')
  })

  it('leaves the basics out for a learner who likely has them', () => {
    const state = learner({ start: { grade: 8 } })
    expect(keys(guide(failed, state).wayBack('slopes.ramp').steps)[0]).toBe('slopes.hill')
  })

  it('puts missing safety first', () => {
    const { steps } = guide(tried(false, 'shop.cut')).wayBack('shop.cut')
    expect(steps[0]).toMatchObject({
      activity: 'glasses',
      reason: 'Safety comes first: Name of practical.safety.glasses.',
    })
  })

  it('gets shorter with every step that is finished, and ends', () => {
    const state = (...done: string[]) =>
      learner({ start: { grade: 5 }, finished: Object.fromEntries(done.map((key) => [key, NOON])) })
    const after = (...done: string[]) => guide(failed, state(...done)).wayBack('slopes.ramp')
    expect(after('ratios.near')).toMatchObject({ done: 1 })
    expect(keys(after('ratios.near').steps)).not.toContain('ratios.near')
    expect(after('ratios.near').steps.length).toBeLessThanOrEqual(2)
    expect(after('ratios.near', 'slopes.hill', 'counting.beads')).toEqual({ steps: [], done: 3 })
    // Work in another subject does not count.
    expect(after('levers.push').done).toBe(0)
  })

  it('does not count what was finished before the try', () => {
    const state = learner({ start: { grade: 5 }, finished: { 'slopes.hill': NOON - 5000 } })
    const { steps, done } = guide(failed, state).wayBack('slopes.ramp')
    expect(done).toBe(0)
    expect(keys(steps)).toContain('slopes.hill')
  })

  it('lists labs that were never passed, the latest first', () => {
    const tries = new Map([
      ['ratios.mix', { time: 1, passed: false }],
      ['scale.map', { time: 2, passed: true }],
      ['slopes.ramp', { time: 3, passed: false }],
      ['gone.lab', { time: 4, passed: false }],
    ])
    expect(guide(tries).unfinished()).toEqual(['slopes.ramp', 'ratios.mix'])
  })
})

it('a free choice stands beside one course of each other subject', () => {
  const list = [
    { id: 'a', subject: 'math' },
    { id: 'b', subject: 'math' },
    { id: 'c', subject: 'arts' },
    { id: 'd', subject: 'arts' },
  ]
  expect(offeredBeside('b', list)).toEqual(['b', 'c'])
})
