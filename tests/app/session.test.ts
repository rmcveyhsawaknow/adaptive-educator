import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { AssessmentSession, type Chooser, type SessionOptions } from '../../src/app/assessment/session'
import type { NewEvent } from '../../src/app/storage/event-log'
import { eventSchema } from '../../src/app/storage/schema'
import type { Assessment } from '../../src/schema/content'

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
    const { session, events } = start({ assessment: adaptive, course: undefined, choose })
    expect(session.total).toBeUndefined()
    session.next()
    expect(session.position).toBe(0)
    session.respond({ type: 'choice', picked: 'b' })
    session.next()
    expect(session.position).toBe(1)
    expect(session.canGoBack).toBe(false)
    expect(choose.mock.lastCall![1]).toEqual([{ item: assessment.items[0], score: 1 }])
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
})
