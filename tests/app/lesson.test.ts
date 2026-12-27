import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LessonSession, type LessonOptions } from '../../src/app/lesson/session'
import type { NewEvent } from '../../src/app/storage/event-log'
import { bookmarkSchema, eventSchema } from '../../src/app/storage/schema'
import type { Lesson } from '../../src/schema/content'

const lesson: Lesson = JSON.parse(
  readFileSync('content/courses/sample-fractions/lessons/one-part.json', 'utf8'),
)
const checkAt = lesson.steps.findIndex(({ type }) => type === 'check')
const pick = (picked: string) => ({ type: 'choice', picked }) as const

function start(options: Partial<LessonOptions> = {}) {
  let time = 0
  const events: NewEvent[] = []
  const session = new LessonSession({
    lesson,
    course: 'sample-fractions',
    record: (...added) => events.push(...added),
    now: () => time,
    ...options,
  })
  session.begin()
  return { session, events, wait: (seconds: number) => (time += seconds * 1000) }
}

describe('a lesson', () => {
  it('goes from the first step to the end and records valid events', () => {
    const { session, events, wait } = start()
    for (const step of lesson.steps) {
      expect(session.step).toBe(step)
      wait(5)
      if (step.type === 'check') {
        session.respond(pick('a'))
        expect(session.tryAnswer()).toEqual({ score: 1, settled: true })
      }
      session.next()
    }
    expect(events.map(({ verb }) => verb)).toEqual(['started', 'answered', 'completed'])
    expect(events[1]).toMatchObject({ type: 'lesson', object: 'one-of-eight', attempt: 1, seconds: 5 })
    expect(events[2]).toMatchObject({ seconds: 5 * lesson.steps.length })
    expect(session.snapshot()).toBeUndefined()
    for (const event of events) expect(eventSchema.safeParse({ ...event, time: 1 }).success).toBe(true)
    session.leave()
    expect(events).toHaveLength(3)
  })

  it('explains after two misses, counts each try, and takes no more answers', () => {
    const { session, events, wait } = start()
    session.goTo(checkAt)
    expect(session.tryAnswer()).toBeUndefined()
    wait(4)
    session.respond(pick('b'))
    expect(session.tryAnswer()).toEqual({ score: 0, settled: false })
    session.takeHint()
    session.takeHint()
    wait(6)
    session.respond(pick('c'))
    expect(session.tryAnswer({ readAloud: true })).toEqual({ score: 0, settled: true })
    session.respond(pick('a'))
    expect(session.tryAnswer()).toBeUndefined()
    expect(events.slice(1)).toMatchObject([
      { verb: 'answered', attempt: 1, hints: 0, seconds: 4, modality: 'read' },
      { verb: 'answered', attempt: 2, hints: 1, seconds: 6, modality: 'listen' },
    ])
  })

  it('records a check that was passed over once, and not one that was tried', () => {
    const { session, events } = start()
    session.goTo(checkAt)
    session.next()
    expect(events.map(({ verb }) => verb)).toEqual(['started', 'skipped', 'completed'])
    const tried = start()
    tried.session.goTo(checkAt)
    tried.session.respond(pick('b'))
    tried.session.tryAnswer()
    tried.session.next()
    expect(tried.events.map(({ verb }) => verb)).toEqual(['started', 'answered', 'completed'])
  })

  it('carries on where the learner stopped, and tells each sitting its own time', () => {
    const first = start()
    first.session.goTo(checkAt)
    first.session.respond(pick('b'))
    first.session.tryAnswer()
    first.wait(9)
    first.session.leave()
    first.session.leave()
    expect(first.events.filter(({ verb }) => verb === 'left')).toMatchObject([{ seconds: 9 }])
    const state = JSON.parse(JSON.stringify(first.session.snapshot()))
    const place = { course: 'sample-fractions', type: 'lesson', activity: 'one-part' }
    expect(bookmarkSchema.safeParse({ ...place, time: 1, state }).success).toBe(true)

    const { session, events, wait } = start({ state })
    expect(session.resumed).toBe(true)
    expect(session.position).toBe(checkAt)
    expect(session.check).toMatchObject({ misses: 1, response: pick('b') })
    wait(3)
    session.next()
    expect(events).toMatchObject([{ verb: 'completed', seconds: 3 }])
  })

  it('keeps the time of an answer over two sittings, and records a skipped check once', () => {
    const first = start()
    first.session.goTo(checkAt)
    first.wait(60)
    first.session.pause()
    first.session.leave()
    expect(first.events.at(-1)).toMatchObject({ verb: 'left', seconds: 60 })
    const { session, events, wait } = start({ state: first.session.snapshot() })
    wait(3)
    session.respond(pick('a'))
    session.tryAnswer()
    expect(events[0]).toMatchObject({ verb: 'answered', seconds: 63 })

    const longer = { ...lesson, steps: [...lesson.steps, { ...lesson.steps[0], id: 'last' }] }
    const skipped = start({ lesson: longer })
    skipped.session.goTo(checkAt)
    skipped.session.next()
    skipped.session.goTo(checkAt)
    skipped.session.next()
    expect(skipped.events.map(({ verb }) => verb)).toEqual(['started', 'skipped'])
  })

  it('records nothing for a lesson that was never on the page, or was opened before', () => {
    const events: NewEvent[] = []
    const options = {
      lesson,
      course: 'sample-fractions',
      record: (...added: NewEvent[]) => events.push(...added),
    }
    const session = new LessonSession(options)
    session.leave()
    expect(events).toEqual([])
    const state = session.snapshot()
    new LessonSession({ ...options, state }).begin()
    expect(events).toEqual([])
  })

  it('starts again when the step is gone, and drops answers that no longer fit', () => {
    const state = {
      kind: 'lesson' as const,
      step: 'gone',
      checks: {
        'quick-check': { response: pick('gone'), misses: 1, hints: 0, seconds: 0, settled: false },
      },
    }
    const { session } = start({ state })
    expect(session.resumed).toBe(false)
    session.goTo(checkAt)
    expect(session.check.misses).toBe(0)
  })
})
