import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LessonSession, type LessonOptions } from '../../src/app/lesson/session'
import type { NewEvent } from '../../src/app/storage/event-log'
import { bookmarkSchema, eventSchema } from '../../src/app/storage/schema'
import type { Item, Lesson } from '../../src/schema/content'
import { guessChance } from '../../src/app/assessment/score'
import { Coach } from '../../src/engine/coach'
import type { BehaviorRecord } from '../../src/engine/records'
import { SkillGraph } from '../../src/engine/skill-graph'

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
    session.markReadAloud()
    expect(session.tryAnswer()).toEqual({ score: 0, settled: true })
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

describe('a lesson with a coach', () => {
  const { skills } = JSON.parse(readFileSync('content/skills/math.json', 'utf8'))
  const graph = new SkillGraph(skills)
  const step = lesson.steps[checkAt] as Extract<Lesson['steps'][number], { type: 'check' }>
  /** The same check three times, each with items of its own. */
  const checks = ['one', 'two', 'three'].map((id) => ({
    ...step,
    id,
    item: { ...step.item, id: `${id}-planned` },
    others: step.others!.map((item) => ({ ...item, id: `${id}-${item.id}` })),
  }))
  const long: Lesson = { ...lesson, steps: [...lesson.steps.slice(0, checkAt), ...checks] }
  const coached = (state?: LessonOptions['state'], behavior: BehaviorRecord = {}, played = long) => {
    const coach = new Coach<Item>({
      graph,
      state: { mastery: [], records: { behavior } },
      guessOf: guessChance,
      run: state?.run,
    })
    return start({ lesson: played, coach, state })
  }
  const answer = (session: LessonSession, picked: string) => {
    session.respond(pick(picked))
    return session.tryAnswer()
  }
  const changes = (events: NewEvent[]) =>
    events.flatMap((event) => (event.verb === 'adapted' ? [[event.change, event.object]] : []))
  const stuck = () => {
    const started = coached()
    started.session.goTo(checkAt)
    answer(started.session, 'b')
    answer(started.session, 'b')
    started.session.next()
    return started
  }

  it('asks the planned question first, then an easier one with an open hint', () => {
    const { session, events } = stuck()
    expect(events[1]).toMatchObject({ object: 'one-planned' })
    expect(session.item.id).toBe('two-one-of-two')
    expect(session.check).toMatchObject({ hints: 1, misses: 0 })
    expect(changes(events)).toEqual([
      ['easier', 'two-one-of-two'],
      ['hint', 'two-one-of-two'],
    ])
    for (const event of events) expect(eventSchema.safeParse({ ...event, time: 1 }).success).toBe(true)
  })

  it('offers the example before the second try, then the way back, and never a third try', () => {
    const { session, events } = stuck()
    expect(answer(session, 'b')).toEqual({ score: 0, settled: false })
    expect(session.check.help).toBe('example')
    expect(lesson.steps[session.ways[0]].type).toBe('example')
    expect(session.reviewSkills).toEqual([])
    expect(answer(session, 'b')).toEqual({ score: 0, settled: true })
    expect(session.reviewSkills).toEqual(['math.fractions.equal-shares'])
    session.offeredReview(session.reviewSkills[0])
    session.offeredReview(session.reviewSkills[0])
    const again = coached(session.snapshot())
    again.session.offeredReview(again.session.reviewSkills[0])
    expect(changes(again.events)).toEqual([])
    expect(answer(session, 'a')).toBeUndefined()
    expect(changes(events).slice(2)).toEqual([
      ['example', 'worked'],
      ['prerequisite', 'math.fractions.equal-shares'],
    ])
  })

  it('does not hold a hint the app opened against the learner', () => {
    const { session, events } = stuck()
    answer(session, 'a')
    const { difficulty } = step.others![0]
    expect(events.at(-1)).toMatchObject({ verb: 'answered', score: 1, hints: 0 })
    expect(events.at(-1)).toHaveProperty('difficulty', difficulty - 0.5)
  })

  it('shows the same question and remembers the misses after a reload', () => {
    const first = stuck()
    const state = JSON.parse(JSON.stringify(first.session.snapshot()))
    const place = { course: 'sample-fractions', type: 'lesson', activity: 'one-part' }
    expect(bookmarkSchema.safeParse({ ...place, time: 1, state }).success).toBe(true)
    expect(state.run).toEqual({ misses: 2, streak: 0 })
    const { session, events } = coached(state)
    expect(session.item.id).toBe('two-one-of-two')
    expect(session.check.hints).toBe(1)
    expect(changes(events)).toEqual([])
    answer(session, 'b')
    expect(session.check.help).toBe('example')
  })

  it('asks another question when the saved one is gone', () => {
    const state = stuck().session.snapshot()!
    state.checks.two = { ...state.checks.two, item: 'gone', misses: 1 }
    const { session } = coached(state)
    expect(session.item.id).toBe('two-one-of-two')
    expect(session.check.misses).toBe(0)
  })

  it('opens a hint for the second try of a learner who rarely tries again', () => {
    const rarely = { persistence: { sum: 5, weight: 25, events: 25, updated: 1 } }
    const { session, events } = coached(undefined, rarely)
    session.goTo(checkAt)
    expect(answer(session, 'b')?.hint).toBe(step.item.hints![0].text)
    expect(session.check).toMatchObject({ hints: 1, response: pick('b') })
    expect(changes(events)).toEqual([['hint', 'one-planned']])
  })

  it('puts the form that works best first, and says so once', () => {
    const good = { sum: 10, weight: 25, events: 25, updated: 1 }
    const modality = { listen: good, read: { ...good, sum: -10 } }
    const { session, events } = coached(undefined, { modality })
    session.goTo(checkAt)
    answer(session, 'b')
    answer(session, 'b')
    expect(lesson.steps[session.ways[0]].type).toBe('narrated')
    expect(changes(events)).toEqual([['form', 'say-it']])
  })

  it('waits to record a change until the lesson is on the page', () => {
    const run = { misses: 2, streak: 0 }
    const state = { kind: 'lesson' as const, step: 'one', checks: {}, run }
    const { events } = coached(state, {}, { ...long, steps: checks })
    expect(changes(events)).toEqual([
      ['easier', 'one-one-of-two'],
      ['hint', 'one-one-of-two'],
    ])
  })

  it('without one, asks what the author planned', () => {
    const { session, events } = start({ lesson: long })
    session.goTo(checkAt)
    answer(session, 'b')
    answer(session, 'b')
    session.next()
    expect(session.item.id).toBe('two-planned')
    expect(session.snapshot()).not.toHaveProperty('run')
    expect(changes(events)).toEqual([])
  })
})
