import { describe, expect, it } from 'vitest'
import { guessChance } from '../../src/app/assessment/score'
import { AssessmentSession, type Chooser, type SessionState } from '../../src/app/assessment/session'
import { engineRecordsSchema, masterySchema } from '../../src/app/storage/schema'
import type { LearningEvent } from '../../src/engine/events'
import { createLearn } from '../../src/engine/learn'
import { Mastery, MASTERY } from '../../src/engine/mastery'
import {
  createPlacementChooser,
  estimateAbility,
  estimateDomains,
  gradeRange,
  nextItem,
  offerBreak,
  PLACEMENT_DELIVERY,
  placementStart,
  reportPlacement,
} from '../../src/engine/placement'
import type { EngineState, PlacementAnswer } from '../../src/engine/records'
import { GRADE_LEVEL, LAST_GRADE } from '../../src/engine/scale'
import { SkillGraph, type SkillNode } from '../../src/engine/skill-graph'
import type { Assessment, Item } from '../../src/schema/content'

const DAY = 86_400_000
const noon = (day: number) => new Date(2026, 0, 5 + day, 12).getTime()

/** Math with two domains and a skill per grade in each, a reading skill, and one skill of another subject. */
const node = (id: string, grade: number, prerequisites: string[], verbal = 0): SkillNode => ({
  id,
  name: `Do ${id}`,
  grade,
  prerequisites,
  standards: [{ framework: 'test', code: id }],
  aptitudes: verbal ? { verbal: 1 } : { quantitative: 1 },
  baseline: true,
})
const grades = GRADE_LEVEL.slice(0, LAST_GRADE + 1).map((_, grade) => grade)
const graph = new SkillGraph([
  ...['number', 'shape'].flatMap((domain) =>
    grades.map((g) => node(`math.${domain}.g${g}`, g, g ? [`math.${domain}.g${g - 1}`] : [])),
  ),
  node('ela.reading.text', 5, [], 1),
  node('ela.phonics.sounds', 5, []),
])
const learn = createLearn(graph)
const start: EngineState = { mastery: [], records: { start: { grade: 5 } } }

/** Three typed items per skill. */
const items = graph.skills
  .filter(({ id }) => id.startsWith('math'))
  .flatMap(({ id }) =>
    [-0.3, 0, 0.3].map(
      (step, i): Item =>
        ({
          type: 'numeric',
          id: `${id.replaceAll('.', '-')}-${i}`,
          prompt: 'How many?',
          answer: '1',
          skills: [id],
          difficulty: graph.difficulty(id) + step,
          explanation: 'One.',
        }) as Item,
    ),
  )
const assessment: Assessment = {
  id: 'math-check',
  title: 'Math check',
  summary: 'Finds where to start.',
  minutes: 10,
  passScore: 0,
  delivery: PLACEMENT_DELIVERY,
  items,
}

/** A wrong answer to an item nobody read aloud. */
const silent = (object: string, skills: string[]) =>
  ({
    time: noon(0),
    verb: 'answered',
    type: 'placement',
    activity: 'math-check',
    object,
    skills,
    difficulty: 0,
    guess: 0,
    score: 0,
    hints: 0,
    attempt: 1,
    seconds: 20,
    readAloud: false,
    modality: 'read',
  }) satisfies LearningEvent

/** A learner on a device: every event is learned from as soon as it is recorded. */
class Device {
  state: EngineState
  time = noon(0)
  events: LearningEvent[] = []
  constructor(state = start) {
    this.state = state
  }
  record(event: LearningEvent) {
    this.events.push(event)
    const { mastery = [], records } = learn(this.state, [event])
    const rows = new Map(this.state.mastery.map((row) => [row.skill, row]))
    for (const row of mastery) rows.set(row.skill, row)
    this.state = { mastery: [...rows.values()], records: { ...this.state.records, ...records } }
  }
  session(saved?: SessionState) {
    const choose: Chooser = createPlacementChooser({
      graph,
      state: this.state,
      activity: assessment.id,
      guessOf: guessChance,
      now: () => this.time,
    })
    const session = new AssessmentSession({
      assessment,
      choose,
      state: saved,
      seed: 1,
      now: () => this.time,
      record: (...events) =>
        events.forEach((event) => this.record({ ...event, time: Math.round(this.time) } as LearningEvent)),
    })
    session.begin()
    return session
  }
  /** Answers right whenever the item is not harder than the level, for up to `count` items. */
  answer(session: AssessmentSession, level: number, { count = 99, seconds = 20 } = {}) {
    for (let i = 0; i < count && !session.result; i++) {
      this.time += seconds * 1000
      session.markReadAloud()
      if (session.current.difficulty <= level) session.respond({ type: 'numeric', text: '1' })
      else session.sayNotLearned()
      session.next()
    }
  }
  get result() {
    return this.state.records.placement?.results.math
  }
}

const place = (level: number, state = start) => {
  const device = new Device(state)
  device.answer(device.session(), level)
  return device
}
const answers = (list: [difficulty: number, score: number][], domain = 'number'): PlacementAnswer[] =>
  list.map(([difficulty, score], i) => ({ item: `i${i}`, domain, difficulty, guess: 0, score }))

describe('the estimate', () => {
  const from = { ability: 0, uncertainty: 1.5 }

  it('keeps the start without answers', () => {
    const { ability, uncertainty } = estimateAbility(from, [])
    expect(ability).toBeCloseTo(0)
    expect(uncertainty).toBeCloseTo(1.5, 2)
  })

  it('moves with the answers and grows surer', () => {
    const up = estimateAbility(from, answers([[0, 1]]))
    const more = estimateAbility(from, answers([[0, 1], [0.5, 1], [1, 0]])) // prettier-ignore
    expect(up.ability).toBeGreaterThan(0)
    expect(more.uncertainty).toBeLessThan(up.uncertainty)
    expect(estimateAbility(from, answers([[0, 0]])).ability).toBeCloseTo(-up.ability)
  })

  it('learns less from a right answer that may be a guess', () => {
    const guessed = [{ ...answers([[0, 1]])[0]!, guess: 0.25 }]
    expect(estimateAbility(from, guessed).ability).toBeLessThan(
      estimateAbility(from, answers([[0, 1]])).ability,
    )
  })

  it('tells domains apart, a little', () => {
    const list = [...answers([[0, 1], [0, 1], [0, 1]]), ...answers([[0, 0], [0, 0], [0, 0]], 'shape')] // prettier-ignore
    const { number, shape } = estimateDomains(estimateAbility(from, list), list)
    expect(number!.ability - shape!.ability).toBeGreaterThan(0.1)
    expect(number!.ability - shape!.ability).toBeLessThan(0.7)
  })
})

describe('the next item', () => {
  const none = () => 0
  const item = (skill: string, difficulty: number) => ({ skills: [skill], difficulty })

  it('is the one that tells most', () => {
    const left = [item('m.a.x', -2), item('m.a.y', 0.1), item('m.a.z', 1)]
    expect(nextItem(left, [], 0, none)).toBe(left[1])
    expect(nextItem(left, [], 1.2, none)).toBe(left[2])
    expect(nextItem([], [], 0, none)).toBeUndefined()
  })

  it('takes turns between domains and skills, but not with an item that tells little', () => {
    const [asked, same, near, far] = [
      item('m.a.x', 0),
      item('m.a.x', 0.1),
      item('m.b.y', 0.8),
      item('m.c.z', 4),
    ]
    expect(nextItem([same, near, far], [asked], 0, none)).toBe(near)
    expect(nextItem([same, far], [asked], 0, none)).toBe(same)
    const other = item('m.a.y', 0.4)
    expect(nextItem([same, other], [asked], 0, none)).toBe(other)
  })
})

describe('a placement', () => {
  it.each([
    ['far below the grade', -3],
    ['at grade', 0],
    ['far above the grade', 2],
  ])('finds a learner %s within 15 items', (_, level) => {
    const { result, events } = place(level)
    expect(Math.abs(result!.ability - level)).toBeLessThan(0.75)
    expect(events.filter(({ verb }) => verb === 'answered').length).toBeLessThanOrEqual(15)
    expect(result!.items).toBeGreaterThanOrEqual(8)
    expect(Object.keys(result!.domains).sort()).toEqual(['number', 'shape'])
  })

  it('starts every skill of the subject from the result, and no other', () => {
    const { state, result, time } = place(0)
    const mastery = new Mastery(graph, state)
    expect(state.mastery).toHaveLength(26)
    const { startAbility, startUncertainty, attempts, updated } = mastery.get('math.number.g9')
    expect(startAbility).toBe(result!.domains.number!.ability)
    expect(startUncertainty).toBeGreaterThan(MASTERY.skillSpread)
    expect([attempts, updated]).toEqual([0, time])
    expect(mastery.alreadyKnown('math.number.g0')).toBe(true)
    expect(mastery.alreadyKnown('math.number.g6')).toBe(false)
  })

  it('saves only what the storage accepts', () => {
    const device = new Device()
    device.answer(device.session(), 0, { count: 3 })
    expect(engineRecordsSchema.safeParse(device.state.records).success).toBe(true)
    const { state } = place(0)
    expect(engineRecordsSchema.safeParse(state.records).success).toBe(true)
    for (const row of state.mastery) expect(masterySchema.safeParse(row).success).toBe(true)
  })

  it('ends after ten minutes', () => {
    const device = new Device()
    device.answer(device.session(), 0, { seconds: 100 })
    expect(device.events.filter(({ verb }) => verb === 'answered')).toHaveLength(6)
    expect(device.result!.items).toBe(6)
  })

  it('uses the same estimate for choosing and for the result', () => {
    const { state, result } = place(0.4)
    const run = createPlacementChooser({
      graph,
      state: start,
      activity: 'math-check',
      guessOf: guessChance,
    })
    const device = new Device()
    const session = device.session()
    device.answer(session, 0.4)
    const answered = session.result!.items
    expect(run([], [], 0).item).toBeUndefined()
    expect(run([], answered, 0).standardError).toBeCloseTo(result!.uncertainty)
    expect(state.records.placement!.running).toEqual({})
  })

  it('carries on after a break as if there had been none', () => {
    const whole = place(1)
    const device = new Device()
    const first = device.session()
    device.answer(first, 1, { count: 4 })
    first.leave()
    const saved = first.snapshot()
    expect(device.result).toBeUndefined()
    // Lessons in between change today's estimates, but not the start of the unfinished run.
    device.state = {
      ...device.state,
      mastery: device.state.mastery.map((row) => ({ ...row, ability: 2, attempts: 5 })),
    }
    device.answer(device.session(saved), 1)
    const objects = (events: LearningEvent[]) =>
      events.flatMap((e) => (e.verb === 'answered' ? e.object : []))
    expect(objects(device.events)).toEqual(objects(whole.events))
    expect(device.result!.ability).toBeCloseTo(whole.result!.ability)
  })

  it('drops an unfinished run when a new one starts', () => {
    const device = new Device()
    device.answer(device.session(), -4, { count: 5 })
    device.answer(device.session(), 1)
    expect(device.result!.ability).toBeCloseTo(place(1).result!.ability)
  })

  it('can be retaken, starting from today and open to change', () => {
    const device = place(-1)
    const before = device.result!
    device.time += 30 * DAY
    const mastery = new Mastery(graph, device.state)
    const from = placementStart(graph, mastery, device.state, 'math', device.time)
    expect(from.ability).toBeCloseTo(before.ability, 0)
    expect(from.uncertainty).toBe(1)
    const years = placementStart(graph, mastery, device.state, 'math', device.time + 2000 * DAY)
    expect(years.uncertainty).toBe(1.5)
    device.answer(device.session(), 1.5)
    expect(device.result!.ability).toBeGreaterThan(before.ability + 1.5)
  })

  it('starts wide when the grade is not known', () => {
    const state: EngineState = { mastery: [], records: {} }
    expect(placementStart(graph, new Mastery(graph, state), state, 'math', 0).uncertainty).toBe(2.5)
    expect(place(2, state).result!.ability).toBeGreaterThan(1.2)
    expect(place(-4, state).result!.ability).toBeLessThan(-3)
  })

  it('does not judge a weak reader by items that had to be read', () => {
    const reading = {
      ...new Mastery(graph, start).get('ela.reading.text'),
      ability: -4,
      information: 3,
      weighted: -12,
    }
    const device = new Device({ ...start, mastery: [reading] })
    const session = device.session()
    for (let i = 0; i < 5; i++) {
      session.respond({ type: 'numeric', text: '0' })
      session.next()
    }
    // It does not go on when nothing it asks can count.
    expect(session.result!.items).toHaveLength(5)
    expect(device.result).toBeUndefined()
    expect(new Mastery(graph, device.state).get('math.number.g5').updated).toBe(0)
  })

  it('counts an item for its first skill only', () => {
    const reading = { ...new Mastery(graph, start).get('ela.reading.text'), ability: -4, information: 3 }
    const learned = learn({ ...start, mastery: [reading] }, [
      silent('math-1', ['math.number.g5', 'ela.reading.text']),
    ])
    expect(learned.records!.placement!.running['math-check']!.answers).toEqual([])
  })

  it('decides by the reading level at the start, not by what the answers show', () => {
    // Failed reading items make the learner a weak reader from here on, but this run keeps its rule.
    const list = ['ela.reading.text', 'ela.reading.text', 'ela.phonics.sounds', 'ela.phonics.sounds']
    const device = new Device()
    list.forEach((skill, i) => device.record(silent(`r${i}`, [skill])))
    expect(new Mastery(graph, device.state).readingLevel()).toBeLessThan(1)
    expect(device.state.records.placement!.running['math-check']!.answers).toHaveLength(4)
  })

  it('counts an item once when it comes back after a crash', () => {
    const device = new Device()
    device.record(silent('i', ['math.number.g5']))
    const { information } = new Mastery(graph, device.state).get('math.number.g5')
    device.record({ ...silent('i', ['math.number.g5']), score: 1 })
    const { answers } = device.state.records.placement!.running['math-check']!
    expect(answers.map(({ item, score }) => [item, score])).toEqual([['i', 1]])
    expect(new Mastery(graph, device.state).get('math.number.g5').information).toBe(information)
  })

  it('does not take one lesson for the level of a subject when the grade is not known', () => {
    const state: EngineState = { mastery: [], records: {} }
    const mastery = new Mastery(graph, state)
    mastery.answer({ ...silent('i', ['math.number.g0']), type: 'lesson' })
    expect(placementStart(graph, mastery, state, 'math', 0)).toEqual({ ability: -0.6, uncertainty: 2.5 })
  })

  it('refuses items of two subjects, and leaves out unknown skills', () => {
    const chooser = () =>
      createPlacementChooser({ graph, state: start, activity: 'mixed', guessOf: guessChance })
    const as = (skill: string) => ({ ...items[0]!, skills: [skill] })
    expect(() => chooser()([items[0]!, as('ela.reading.text')], [], 0)).toThrow('mixes subjects')
    expect(chooser()([as('math.number.gone'), items[0]!], [], 0).item).toBe(items[0])
    expect(chooser()([as('math.number.gone')], [], 0).item).toBeUndefined()
  })

  it('offers breaks to the youngest', () => {
    expect([0, 4, 5, 10].map((n) => offerBreak(1, n))).toEqual([false, false, true, true])
    expect(offerBreak(3, 5)).toBe(false)
  })
})

describe('the report', () => {
  const report = (state: EngineState) => reportPlacement(graph, state, 'math', 'math')

  it('says what the learner can do first, then the level, then what is next', () => {
    const { state } = place(0)
    const { grades, canDo, next, certainty, text } = report(state)!
    expect(grades[0]).toBeLessThanOrEqual(5)
    expect(grades[1]).toBeGreaterThanOrEqual(5)
    expect(canDo).toHaveLength(3)
    expect(canDo[0]!.grade).toBeLessThan(next[0]!.grade)
    expect(certainty).toBe('clear')
    expect(text[0]).toMatch(/^You can most likely do this already: Do math/)
    expect(text[1]).toMatch(/^In math, your answers are typical for grade \d+ to grade \d+\.$/)
    expect(text[2]).toMatch(/^Good places to start/)
  })

  it.each([-3.5, -1, 0, 1, 2.3])('never contradicts itself at level %s', (level) => {
    const { grades, canDo, next } = report(place(level).state)!
    expect(next[0]!.grade).toBeLessThanOrEqual(grades[1])
    expect(next[0]!.grade).toBeGreaterThanOrEqual(grades[0] - 2)
    for (const done of canDo) expect(done.grade).toBeLessThan(next[0]!.grade)
  })

  it('says when it is rough', () => {
    const device = new Device()
    device.answer(device.session(), 0, { seconds: 250 })
    expect(report(device.state)).toBeUndefined() // three answers are too few
    device.answer(device.session(), 0, { seconds: 160 })
    expect(report(device.state)!.certainty).toBe('rough')
    expect(report(device.state)!.text.join(' ')).toContain('rough estimate')
  })

  it('has nothing to say before a placement', () => {
    expect(report(start)).toBeUndefined()
  })

  it('names at least one grade, also past both ends', () => {
    expect(gradeRange({ ability: -9, uncertainty: 0.5 })).toEqual([0, 0])
    expect(gradeRange({ ability: 9, uncertainty: 0.5 })).toEqual([12, 12])
    expect(gradeRange({ ability: 0, uncertainty: 0.6 })).toEqual([4, 6])
  })
})
