import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { helperWords, whoHelps } from '../../src/app/lesson/helper-view'
import { LessonSession, type HelperStep, type LessonState } from '../../src/app/lesson/session'
import type { NewEvent } from '../../src/app/storage/event-log'
import { bookmarkSchema, eventSchema } from '../../src/app/storage/schema'
import { observeBehavior } from '../../src/engine/behavior'
import type { LearningEvent } from '../../src/engine/events'
import { Mastery } from '../../src/engine/mastery'
import { SkillGraph } from '../../src/engine/skill-graph'
import type { Lesson } from '../../src/schema/content'

const lesson: Lesson = JSON.parse(
  readFileSync('content/courses/sample-fractions/lessons/tell-a-helper.json', 'utf8'),
)
const last = lesson.steps.length - 1
const step = lesson.steps[last] as HelperStep

function start(state?: LessonState, task = step) {
  let time = 0
  const events: NewEvent[] = []
  const session = new LessonSession({
    lesson: { ...lesson, steps: [...lesson.steps.slice(0, last), task] },
    course: 'sample-fractions',
    state,
    record: (...added) => events.push(...added),
    now: () => time,
  })
  session.begin()
  return { session, events, wait: (seconds: number) => (time += seconds * 1000) }
}

it('holds the lesson open until the helper has seen enough', () => {
  const { session, events, wait } = start()
  session.goTo(last)
  expect(session.waiting).toBe(true)
  session.next()
  expect(events.map(({ verb }) => verb)).toEqual(['started'])

  // Nothing ticked is no try.
  expect(session.checkHelper()).toBeUndefined()

  // Three of four would be enough, but one that must be there is missing.
  wait(30)
  session.tick(['names-whole', 'names-part', 'answers-question'])
  const first = session.checkHelper()!
  expect(first.done).toBe(false)
  expect(first.missing.map(({ id }) => id)).toEqual(['equal-parts'])
  expect(session.helper).toMatchObject({ seen: [], tries: 1, seconds: 0 })

  session.tick(['names-whole', 'equal-parts', 'names-part'])
  expect(session.checkHelper()).toMatchObject({ done: true })
  expect(session.waiting).toBe(false)
  expect(session.checkHelper()).toBeUndefined()
  session.next()
  session.leave()
  expect(session.snapshot()).toBeUndefined()

  expect(events).toHaveLength(4)
  expect(events.slice(1)).toMatchObject([
    { verb: 'answered', helper: true, object: 'your-talk', attempt: 1, score: 0.6, seconds: 30, guess: 0 },
    { verb: 'answered', helper: true, attempt: 2, score: 1 },
    { verb: 'completed' },
  ])
  for (const event of events) expect(eventSchema.safeParse({ ...event, time: 1 }).success).toBe(true)
})

it('can be put aside with its ticks, which is not giving up', () => {
  const { session, events } = start()
  session.goTo(last)
  session.tick(['names-whole'])
  const state = session.snapshot()!
  session.leave()
  expect(events.at(-1)).toMatchObject({ verb: 'left', waiting: true })
  const bookmark = { course: 'sample-fractions', type: 'lesson', activity: lesson.id, time: 1, state }
  expect(bookmarkSchema.safeParse(bookmark).success).toBe(true)

  const again = start(state).session
  expect(again.step.id).toBe('your-talk')
  expect(again.helper?.seen).toEqual(['names-whole'])
  // A point that the author has taken out since is forgotten.
  const older = start({ ...state, helper: { ...state.helper!, seen: ['gone', 'names-whole'] } }).session
  expect(older.helper?.seen).toEqual(['names-whole'])

  // Leaving from an earlier step still is.
  const early = start()
  early.session.leave()
  expect(early.events.at(-1)).not.toHaveProperty('waiting')
})

it('counts half as much as a checked answer, and says nothing about behavior', () => {
  const skill = {
    id: 'ela.speaking.report',
    name: 'Give a report',
    grade: 4,
    baseline: true,
    prerequisites: [],
    standards: [{ framework: 'CCSS.ELA', code: 'SL.4.4' }],
    aptitudes: { verbal: 1 },
  }
  const graph = new SkillGraph([skill])
  const event = {
    time: 1,
    verb: 'answered',
    course: 'talks',
    type: 'lesson',
    activity: 'talk',
    object: 'talk',
    skills: [skill.id],
    difficulty: 0,
    guess: 0,
    score: 1,
    hints: 0,
    attempt: 1,
    seconds: 60,
    readAloud: true,
    modality: 'hands-on',
  } as const satisfies LearningEvent
  const after = (more: object) => {
    const mastery = new Mastery(graph, { mastery: [], records: {} } as never)
    mastery.answer({ ...event, ...more })
    return mastery.get(skill.id)
  }
  expect(after({ helper: true }).information).toBeCloseTo(after({}).information / 2)
  expect(after({ helper: true }).ability).toBeLessThan(after({}).ability)

  const mastery = new Mastery(graph, { mastery: [], records: {} } as never)
  const place = { time: 1, course: 'talks', type: 'lesson', activity: 'talk' } as const
  expect(observeBehavior({}, { ...event, helper: true }, mastery)).toEqual({})
  expect(observeBehavior({}, { verb: 'left', seconds: 5, waiting: true, ...place }, mastery)).toEqual({})
  expect(observeBehavior({}, { verb: 'left', seconds: 5, ...place }, mastery)).not.toEqual({})
})

it('says who can help in words for the age, and never a stranger', () => {
  expect(whoHelps({}, 'k-2')).toContain('grown-up you know well')
  expect(whoHelps({}, '3-5')).toContain('someone in your class')
  expect(whoHelps({ grownUp: true }, '6-8')).not.toContain('class')
  expect(whoHelps({}, 'adult')).toContain('someone at work')
  for (const band of ['k-2', '3-5', '6-8', '9-12', 'adult', 'college-career'])
    for (const grownUp of [undefined, true] as const)
      expect(whoHelps({ grownUp }, band)).toContain('you know')
  expect(helperWords(step, '3-5')).toContain('You need: a sheet of paper, a pencil.')
})

it('can be left out only when the family may say no, and then records no result', () => {
  const needed = start()
  needed.session.goTo(last)
  needed.session.leaveOut()
  expect(needed.session.waiting).toBe(true)

  const { session, events } = start(undefined, { ...step, optional: true })
  session.goTo(last)
  session.tick(['names-whole'])
  session.leaveOut()
  session.leaveOut()
  expect(session.waiting).toBe(false)
  expect(session.snapshot()).toBeUndefined()
  expect(events).toMatchObject([{ verb: 'started' }, { verb: 'completed', leftOut: true }])
  expect(eventSchema.safeParse({ ...events[1], time: 1 }).success).toBe(true)
  expect(helperWords({ ...step, optional: true }, '3-5')).toContain('the lesson is finished without it')
  expect(helperWords(step, '3-5')).not.toContain('without it')
})

it('asks for a grown-up at home only, in every age group', () => {
  for (const band of ['k-2', '3-5', '6-8', '9-12', 'adult', 'college-career', undefined]) {
    const words = whoHelps({ grownUp: 'home' }, band)
    expect(words).toContain('at home')
    expect(words).not.toMatch(/teacher|class|friend|work/)
  }
})
