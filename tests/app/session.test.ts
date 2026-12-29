import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import {
  AssessmentSession,
  answerEvent,
  type Chooser,
  type SessionOptions,
} from '../../src/app/assessment/session'
import type { NewEvent } from '../../src/app/storage/event-log'
import { eventSchema } from '../../src/app/storage/schema'
import type { Assessment, Item } from '../../src/schema/content'

const assessment: Assessment = JSON.parse(
  readFileSync('content/courses/sample-fractions/assessments/unit-check.json', 'utf8'),
)

function start(options: Partial<SessionOptions> = {}) {
  let time = 0
  const events: NewEvent[] = []
  const session = new AssessmentSession({
    assessment,
    course: 'sample-fractions',
    seed: 1,
    record: (...added) => events.push(...added),
    now: () => time,
    ...options,
  })
  session.begin()
  return { session, events, wait: (seconds: number) => (time += seconds * 1000) }
}

describe('an assessment across disciplines', () => {
  const part = (id: string, floor: number) => ({ id, title: id, domains: [`math.${id}`], floor })
  const [first, second] = assessment.items
  const twoParts: Assessment = {
    ...assessment,
    passScore: 0.5,
    parts: [part('fluids', 0.6), part('civil', 0.6)],
    items: [
      { ...first!, points: 3, skills: ['math.fluids.pipe'] },
      { ...second!, skills: ['math.civil.dam'] },
    ],
  }
  const finish = (options: Partial<SessionOptions>) => {
    const { session, events } = start(options)
    session.respond({ type: 'choice', picked: 'b' })
    return { ...session.handIn(), completed: events.at(-1) }
  }

  it('is not passed on one strength, and says what to review', () => {
    const result = finish({ assessment: twoParts })
    expect(result.score).toBe(0.75)
    expect(result.passed).toBe(false)
    expect(result.parts).toMatchObject([
      { reached: true, review: [] },
      { reached: false, review: ['math.civil.dam'] },
    ])
    // So the portfolio does not list it as passed.
    expect(result.completed).toMatchObject({ verb: 'completed', score: 0.75, floorMissed: true })
    expect(eventSchema.safeParse({ ...result.completed, time: 1 }).error).toBeUndefined()
  })

  it('is passed with enough points in all when there are no parts', () => {
    const { parts: _, ...whole } = twoParts
    const result = finish({ assessment: whole })
    expect(result.passed).toBe(true)
    expect(result.parts).toBeUndefined()
    expect(result.completed).not.toHaveProperty('floorMissed')
  })
})

it('is not passed without a critical step of a practical task, whatever the points', () => {
  const [question] = assessment.items
  const task = structuredClone(assessment.items.find(({ type }) => type === 'task')!) as Extract<
    Item,
    { type: 'task' }
  >
  const steps = task.stages.flatMap((stage) => stage.steps)
  steps[0]!.critical = true
  const ids = steps.map(({ id }) => id)
  const finish = (passed: string[] | undefined, tasks = true) => {
    const items = [{ ...question!, points: 9 }, task]
    const { session, events } = start({ assessment: { ...assessment, passScore: 0.5, items }, tasks })
    session.respond({ type: 'choice', picked: 'b' })
    session.next()
    if (passed) session.respond({ type: 'task', passed })
    return { ...session.handIn(), completed: events.at(-1) }
  }
  expect(finish(ids)).toMatchObject({ passed: true })
  expect(finish(ids).critical).toBeUndefined()
  const missed = finish(ids.slice(1))
  expect(missed.score).toBeGreaterThan(0.8)
  expect(missed).toMatchObject({ passed: false, critical: [{ id: ids[0] }] })
  // So the portfolio does not list it as passed.
  expect(missed.completed).toMatchObject({ floorMissed: true })
  expect(finish(undefined).passed).toBe(false)
  // Where the task cannot be done, nobody asks for it.
  expect(finish(undefined, false).passed).toBe(true)
})

it('is not passed after a critical danger, also when the learner says that it is not learned yet', () => {
  const [question] = assessment.items
  const task = structuredClone(assessment.items.find(({ type }) => type === 'task')!) as Extract<
    Item,
    { type: 'task' }
  >
  const steps = task.stages.flatMap((stage) => stage.steps).map(({ id }) => id)
  const rule = { type: 'require-before' as const, step: steps[0]!, before: steps[1]! }
  const hazard = { id: 'bare', name: 'Bare eyes', severity: 'danger' as const, teaching: 'Glasses.', rule }
  task.hazards = [
    { ...hazard, critical: true },
    { ...hazard, id: 'other' },
  ]
  const finish = (dangers: string[], notLearned = false) => {
    const items = [{ ...question!, points: 9 }, task]
    const { session, events } = start({ assessment: { ...assessment, passScore: 0.5, items }, tasks: true })
    session.respond({ type: 'choice', picked: 'b' })
    session.next()
    session.respond({ type: 'task', passed: steps, dangers })
    if (notLearned) session.sayNotLearned()
    return { ...session.handIn(), completed: events.at(-1) }
  }
  expect(finish(['bare'])).toMatchObject({
    passed: false,
    dangers: [{ name: 'Bare eyes' }],
    completed: { floorMissed: true },
  })
  expect(finish(['bare'], true)).toMatchObject({ passed: false, dangers: [{ id: 'bare' }] })
  // What was dangerous in an earlier try is still known when the learner comes back to it.
  const { session } = start({ tasks: true, assessment: { ...assessment, items: [task] } })
  session.respond({ type: 'task', passed: steps, unsafe: [steps[1]!] })
  session.sayNotLearned()
  expect(session.answer.response).toEqual({ type: 'task', passed: [], unsafe: [steps[1]] })
  // Only a hazard that is critical decides.
  expect(finish(['other'])).toMatchObject({ passed: true })
  expect(finish(['other']).dangers).toBeUndefined()
})

describe('a fixed assessment', () => {
  it('leaves practical tasks out unless they can be done here', () => {
    expect(start().session.total).toBe(6)
    expect(start({ tasks: true }).session.total).toBe(7)
  })

  it('lets the learner go back and change an answer, and records the last one', () => {
    const { session, events, wait } = start()
    session.respond({ type: 'choice', picked: 'a' })
    wait(10)
    session.next()
    wait(5)
    session.goTo(0)
    session.respond({ type: 'choice', picked: 'b' })
    wait(2.5)
    expect(events.map((event) => event.verb)).toEqual(['started'])
    session.handIn()
    expect(events[1]).toEqual({
      verb: 'answered',
      course: 'sample-fractions',
      type: 'assessment',
      activity: 'unit-check',
      object: 'one-of-six',
      skills: ['math.fractions.unit-fractions'],
      difficulty: -1.8,
      guess: 1 / 3,
      score: 1,
      hints: 0,
      attempt: 1,
      seconds: 12.5,
      readAloud: false,
      modality: 'read',
    })
    expect(events.at(-1)).toMatchObject({ verb: 'completed', seconds: 17.5 })
  })

  it('adds up points, hint cost, blanks and what is not learned yet', () => {
    const { session, events } = start()
    session.respond({ type: 'choice', picked: 'b' })
    session.next()
    session.takeHint()
    session.takeHint()
    session.markReadAloud()
    session.respond({ type: 'multi', picked: ['a', 'c'] })
    session.next()
    session.sayNotLearned()
    expect(session.blanks).toEqual([3, 4, 5])
    const result = session.handIn()
    expect(result.earned).toBe(1.75)
    expect(result.possible).toBe(6)
    expect(result.passed).toBe(false)
    expect(result.items.map((entry) => entry.blank)).toEqual([false, false, false, true, true, true])
    expect(result.skills).toEqual([{ skill: 'math.fractions.unit-fractions', score: 2 / 6 }])
    expect(events.map((event) => event.verb)).toEqual([
      'started',
      'answered',
      'answered',
      'answered',
      'skipped',
      'skipped',
      'skipped',
      'completed',
    ])
    // The engine gets the score before the hint cost.
    expect(events[2]).toMatchObject({ score: 1, hints: 1, readAloud: true, modality: 'listen' })
    expect(events[3]).toMatchObject({ score: 0, notLearned: true })
    for (const event of events) expect(eventSchema.safeParse({ ...event, time: 1 }).success).toBe(true)
  })

  it('passes a learner who has exactly the pass score', () => {
    const { session } = start({ assessment: { ...assessment, passScore: 1 / 6 } })
    session.respond({ type: 'choice', picked: 'b' })
    expect(session.handIn().passed).toBe(true)
  })

  it('hands in only once', () => {
    const { session, events } = start()
    const result = session.handIn()
    const count = events.length
    expect(session.handIn()).toBe(result)
    session.respond({ type: 'choice', picked: 'b' })
    session.leave()
    expect(events).toHaveLength(count)
  })

  it('does not count time while paused', () => {
    const { session, events, wait } = start()
    wait(3)
    session.pause()
    wait(100)
    session.resume()
    wait(4)
    session.leave()
    expect(events.at(-1)).toMatchObject({ verb: 'left', seconds: 7 })
  })

  it('carries on after the page closed', () => {
    const first = start()
    first.session.respond({ type: 'choice', picked: 'b' })
    first.wait(8)
    first.session.next()
    const state = JSON.parse(JSON.stringify(first.session.snapshot()))
    const { session, events } = start({ state, seed: 99 })
    expect(session.resumed).toBe(true)
    expect(session.seed).toBe(1)
    expect(session.position).toBe(1)
    const result = session.handIn()
    expect(result.earned).toBe(1)
    expect(result.items[0].answer.seconds).toBe(8)
    expect(events.some((event) => event.verb === 'started')).toBe(false)
  })

  it('begins again when the questions have changed since', () => {
    const state = { ...start().session.snapshot(), shown: ['gone'] }
    expect(start({ state }).session.resumed).toBe(false)
  })

  it('keeps the other answers when an item is gone or an answer no longer fits', () => {
    const first = start({ tasks: true })
    first.session.respond({ type: 'choice', picked: 'b' })
    first.session.next()
    first.session.respond({ type: 'multi', picked: ['a', 'c'] })
    const state = first.session.snapshot()
    // Tasks can no longer be done here, and the second item lost an option.
    const items = assessment.items.map((item) =>
      item.type === 'multi' ? { ...item, options: item.options.filter(({ id }) => id !== 'c') } : item,
    )
    const { session } = start({ state, assessment: { ...assessment, items } })
    expect(session.resumed).toBe(true)
    expect(session.total).toBe(6)
    expect(session.position).toBe(1)
    expect(session.blanks).toEqual([1, 2, 3, 4, 5])
  })

  it('never carries on an assessment that is over', () => {
    const { session } = start()
    session.handIn()
    expect(start({ state: session.snapshot() }).session.resumed).toBe(false)
  })

  it('tells the time of each sitting once', () => {
    const first = start()
    first.wait(8)
    first.session.leave()
    const second = start({ state: first.session.snapshot() })
    second.wait(5)
    second.session.handIn()
    expect(first.events.at(-1)).toMatchObject({ verb: 'left', seconds: 8 })
    expect(second.events.at(-1)).toMatchObject({ verb: 'completed', seconds: 5 })
  })

  it('treats typed text that is not a number as blank, and keeps it', () => {
    const { session, events } = start()
    session.goTo(2)
    session.respond({ type: 'numeric', text: 'a third' })
    expect(session.unread).toEqual([2])
    expect(session.blanks).toContain(2)
    expect(session.answer.response).toEqual({ type: 'numeric', text: 'a third' })
    session.handIn()
    expect(events[3]).toMatchObject({ verb: 'skipped' })
  })

  it('refuses an assessment with nothing to do here', () => {
    const items = assessment.items.filter((item) => item.type === 'task')
    expect(() => start({ assessment: { ...assessment, items } })).toThrow('no items')
  })

  it('makes the event of a single answer, for quick checks', () => {
    const answer = {
      response: { type: 'choice', picked: 'b' },
      hints: 0,
      seconds: 3,
      readAloud: false,
    } as const
    const place = { course: 'sample-fractions', type: 'lesson', activity: 'one-part' } as const
    expect(answerEvent(assessment.items[0], answer, place, 2)).toMatchObject({
      score: 1,
      attempt: 2,
      ...place,
    })
  })
})

describe('an adaptive assessment', () => {
  const adaptive: Assessment = {
    ...assessment,
    delivery: { mode: 'adaptive', minItems: 2, maxItems: 4, standardError: 0.5 },
  }
  const inOrder =
    (standardError: number): Chooser =>
    (left) => ({ item: left[0], standardError })

  it('needs a chooser', () => {
    expect(() => start({ assessment: adaptive })).toThrow('chooser')
  })

  it('waits for an answer, settles it, and gives the chooser the scores', () => {
    const choose = vi.fn(inOrder(1))
    const { session, events, wait } = start({ assessment: adaptive, course: undefined, choose })
    expect(session.total).toBeUndefined()
    session.next()
    expect(session.position).toBe(0)
    wait(6)
    session.respond({ type: 'choice', picked: 'b' })
    session.next()
    expect(session.position).toBe(1)
    expect(session.canGoBack).toBe(false)
    expect(choose.mock.lastCall![1]).toMatchObject([
      { item: assessment.items[0], score: 1, answer: { hints: 0, response: { picked: 'b' } } },
    ])
    expect(choose.mock.lastCall![2]).toBe(6)
    expect(events.at(-1)).toMatchObject({ verb: 'answered', type: 'placement', score: 1 })
    expect(events.at(-1)).not.toHaveProperty('course')
  })

  const run = (choose: Chooser) => {
    const { session, events } = start({ assessment: adaptive, choose })
    for (let i = 0; i < 10 && !session.result; i++) {
      session.sayNotLearned()
      session.next()
    }
    expect(events.at(-1)!.verb).toBe('completed')
    // The share of right answers means nothing when the items follow the ability.
    expect(events.at(-1)).not.toHaveProperty('score')
    expect(session.result!.passed).toBeUndefined()
    return session.result!.items.length
  }

  it('stops at the longest length', () => {
    expect(run(inOrder(1))).toBe(4)
  })

  it('stops once it is precise enough, but not before the shortest length', () => {
    expect(run(inOrder(0.1))).toBe(2)
  })

  it('stops when nothing suitable is left', () => {
    const choose: Chooser = (left, answered) => ({
      item: answered.length < 3 ? left[0] : undefined,
      standardError: 1,
    })
    expect(run(choose)).toBe(3)
  })

  it('carries on at the open item', () => {
    const first = start({ assessment: adaptive, choose: inOrder(1) })
    first.session.sayNotLearned()
    first.session.next()
    const { session } = start({ assessment: adaptive, choose: inOrder(1), state: first.session.snapshot() })
    expect(session.resumed).toBe(true)
    expect(session.position).toBe(1)
    expect(session.current).toBe(assessment.items[1])
  })
})
