import { beforeEach, describe, expect, it } from 'vitest'
import { engineRecordsSchema } from '../../src/app/storage/schema'
import type { Catalog, CatalogCourse } from '../../src/engine/catalog'
import type { LearningEvent } from '../../src/engine/events'
import { createLearn, makePlan } from '../../src/engine/learn'
import { dayOf, Mastery } from '../../src/engine/mastery'
import { PLAN, Planner, sharesFor } from '../../src/engine/plan'
import type { EngineState, PlanItem, PlanRecord } from '../../src/engine/records'
import { GRADE_LEVEL } from '../../src/engine/scale'
import { SkillGraph, type SkillNode } from '../../src/engine/skill-graph'

const DAY = 86_400_000
const noon = (day: number) => new Date(2026, 0, 5 + day, 12).getTime()

const grades = [3, 4, 5, 6, 7]
const chain = (domain: string, aptitudes: SkillNode['aptitudes'], baseline: boolean): SkillNode[] =>
  grades.map((grade) => ({
    id: `${domain}.g${grade}`,
    name: `${domain} ${grade}`,
    grade,
    prerequisites: grade > 3 ? [`${domain}.g${grade - 1}`] : [],
    standards: [{ framework: 'test', code: `${domain}.${grade}` }],
    aptitudes,
    baseline,
  }))
const graph = new SkillGraph([
  ...chain('ela.reading', { verbal: 1 }, true),
  ...chain('math.number', { quantitative: 1 }, true),
  ...chain('math.shape', { spatial: 1 }, true),
  ...chain('wood.saw', { mechanical: 1 }, false),
  ...chain('metal.weld', { mechanical: 1 }, false),
  ...chain('art.draw', { creative: 1 }, false),
])

/** One course per domain, with two lessons for each skill. */
const course = (domain: string, trade = false): CatalogCourse => ({
  id: domain.replace('.', '-'),
  subject: domain.split('.')[0]!,
  trade,
  activities: grades.flatMap((grade) =>
    ['a', 'b'].map((part) => ({
      type: 'lesson' as const,
      id: `g${grade}-${part}`,
      skills: [`${domain}.g${grade}`],
      minutes: 10,
    })),
  ),
})
const catalog: Catalog = {
  subjects: [
    { id: 'ela', name: 'reading', interests: { artistic: 1 } },
    { id: 'math', name: 'math', interests: { investigative: 1 } },
    { id: 'wood', name: 'woodwork', interests: { realistic: 1 } },
    { id: 'metal', name: 'metalwork', interests: { realistic: 1 } },
    { id: 'art', name: 'art', interests: { artistic: 1 } },
  ],
  courses: [
    course('ela.reading'),
    course('math.number'),
    course('math.shape'),
    course('wood.saw', true),
    course('metal.weld', true),
    course('art.draw'),
  ],
}
const planner = new Planner(graph, catalog)
const learn = createLearn(graph, catalog)
const start: EngineState = { mastery: [], records: { start: { grade: 5 } } }

/** A learner whose level is known in every baseline skill. */
function placedAt(level: number, uncertainty = 0.4): EngineState {
  const mastery = new Mastery(graph, start)
  const ids = graph.skills.filter(({ id }) => /^(ela|math)/.test(id)).map(({ id }) => id)
  mastery.seed(ids, level, uncertainty, noon(0))
  return { mastery: mastery.changes(), records: start.records }
}
const save = (state: EngineState, events: readonly LearningEvent[]): EngineState => {
  const { mastery = [], records } = learn(state, events)
  const rows = new Map(state.mastery.map((row) => [row.skill, row]))
  for (const row of mastery) rows.set(row.skill, row)
  return { mastery: [...rows.values()], records: { ...state.records, ...records } }
}
const withPlan = (state: EngineState, time = noon(0), options = {}): EngineState => ({
  ...state,
  records: { ...state.records, ...makePlan(planner, state, time, options).records },
})
/** Works through one item: some answers, then the end of the activity. */
function work(
  state: EngineState,
  item: { course?: string; activity: string },
  score: number,
  time: number,
) {
  const { course, activity } = item
  const { skills } = catalog.courses
    .find(({ id }) => id === course)!
    .activities.find(({ id }) => id === activity)!
  const place = { type: 'lesson', course, activity, time } as const
  const answer: LearningEvent = {
    ...place,
    verb: 'answered',
    object: 'i',
    skills: [...skills],
    difficulty: graph.difficulty(skills[0]!),
    guess: 0,
    score,
    hints: 0,
    attempt: 1,
    seconds: 20,
    readAloud: true,
    modality: 'read',
  }
  return save(state, [answer, answer, answer, { ...place, verb: 'completed', seconds: 300 }])
}
const on = (plan: PlanRecord, day: number) => plan.items.filter((item) => item.day === dayOf(noon(day)))
const kinds = (items: readonly PlanItem[]) => items.map(({ kind }) => kind)

describe('shares', () => {
  it('favor the baseline until it is secure, and never drop it', () => {
    expect(sharesFor(0.2).baseline).toBe(0.7)
    expect(sharesFor(0.6)).toEqual({ baseline: 0.6, stretch: 0.25, exploration: 0.15 })
    expect(sharesFor(1).baseline).toBeCloseTo(0.25)
    for (const s of [0, 0.5, 0.8, 0.9, 1]) {
      const { baseline, stretch, exploration } = sharesFor(s)
      expect(baseline + stretch + exploration).toBeCloseTo(1)
    }
  })
})

describe('a plan', () => {
  const state = placedAt(GRADE_LEVEL[5]!)
  let plan: PlanRecord
  beforeEach(() => {
    plan = planner.plan(state, noon(0))
  })

  it('fills the days within the time there is', () => {
    expect(new Set(plan.items.map(({ day }) => day)).size).toBe(PLAN.days)
    for (let day = 0; day < PLAN.days; day++) {
      const minutes = on(plan, day).reduce((sum, item) => sum + item.minutes, 0)
      expect(minutes).toBeGreaterThanOrEqual(20)
      expect(minutes).toBeLessThanOrEqual(30)
    }
    const short = planner.plan(state, noon(0), { minutes: 10 })
    expect(on(short, 0)).toHaveLength(1)
    expect(on(short, 1)).toHaveLength(3)
  })

  it('is the same for the same state and time, and changes nothing', () => {
    const before = structuredClone(state)
    expect(planner.plan(state, noon(0))).toEqual(plan)
    expect(state).toEqual(before)
  })

  it('follows the shares over the week', () => {
    const count = (kind: string) => kinds(plan.items).filter((k) => k === kind).length
    expect(count('baseline') / plan.items.length).toBeGreaterThan(0.5)
    expect(count('stretch')).toBeGreaterThan(0)
    expect(count('exploration')).toBeGreaterThan(0)
  })

  it('has every activity once, unique ids and a reason for each', () => {
    const keys = plan.items.map(({ course, activity }) => `${course}.${activity}`)
    expect(new Set(keys).size).toBe(keys.length)
    expect(new Set(plan.items.map(({ id }) => id)).size).toBe(plan.items.length)
    for (const { reason } of plan.items) expect(reason).toMatch(/^[A-Z].+\.$/)
  })

  it('is accepted by the storage', () => {
    expect(engineRecordsSchema.safeParse({ plan }).error).toBeUndefined()
  })

  it('takes the lowest open grade first, in turns between subjects', () => {
    const items = planner
      .plan(placedAt(-3), noon(0), { minutes: 60, days: 1 })
      .items.filter(({ kind }) => kind === 'baseline')
    expect(items.slice(0, 3).every(({ skill }) => skill!.endsWith('g3'))).toBe(true)
    expect(new Set(items.slice(0, 2).map(({ subject }) => subject)).size).toBe(2)
  })

  it('goes above grade only for stretch, and not out of reach', () => {
    const strong = planner.plan(placedAt(3), noon(0))
    const stretch = strong.items.filter(({ kind }) => kind === 'stretch')
    expect(stretch.some(({ skill }) => graph.get(skill!).grade > 5)).toBe(true)
    for (const { kind, skill } of strong.items)
      if (kind === 'baseline') expect(graph.get(skill!).grade).toBeLessThanOrEqual(5)
    const weak = planner.plan(placedAt(-3), noon(0)).items.filter(({ kind }) => kind === 'stretch')
    for (const { skill } of weak) if (skill!.startsWith('math')) expect(graph.get(skill!).grade).toBe(5)
  })

  it('always offers a trade to explore, among three subjects', () => {
    for (const { offer } of plan.items.filter(({ kind }) => kind === 'exploration')) {
      expect(offer!.some(({ subject }) => ['wood', 'metal'].includes(subject))).toBe(true)
      expect(new Set(offer!.map(({ subject }) => subject)).size).toBe(offer!.length)
      expect(offer!.length).toBeLessThanOrEqual(3)
    }
  })

  it('suggests what fits known interests', () => {
    const values = {
      realistic: 0,
      investigative: 0,
      artistic: 2,
      social: 0,
      enterprising: 0,
      conventional: 0,
    }
    const interests = { values, answersPerType: 5, choices: 0, updated: noon(0) }
    const item = planner
      .plan({ ...state, records: { ...state.records, interests } }, noon(0))
      .items.find(({ kind }) => kind === 'exploration')!
    expect(item.subject).toBe('art')
    expect(item.reason).toContain('like to do')
  })

  it('does not plan from a strength the learner dismissed', () => {
    const record = new Mastery(graph, start).get('wood.saw.g3')
    const evidence = { ...record, information: 6, weighted: 12, ability: 1.5, attempts: 20 }
    const average = { ...new Mastery(graph, start).get('art.draw.g3'), information: 6, weighted: 0 }
    const known = { ...state, mastery: [...state.mastery, evidence, average] }
    const reasons = (records: Partial<EngineState['records']>) =>
      planner
        .plan({ ...known, records: { ...known.records, ...records } }, noon(0))
        .items.map(({ reason }) => reason)
        .join(' ')
    expect(reasons({})).toContain('strong in how things work')
    expect(reasons({ dismissedStrengths: ['mechanical'] })).not.toContain('how things work')
  })
})

describe('gaps in the content', () => {
  it('do not block what comes after them, or leave a day empty', () => {
    const some: Catalog = {
      ...catalog,
      courses: [
        {
          ...course('math.number'),
          activities: course('math.number').activities.filter(({ id }) => !id.startsWith('g3')),
        },
      ],
    }
    const { items } = new Planner(graph, some).plan(placedAt(-3), noon(0), { days: 1 })
    expect(items[0]).toMatchObject({ kind: 'baseline', skill: 'math.number.g4' })
    expect(new Planner(graph, { subjects: [], courses: [] }).plan(start, noon(0)).items).toEqual([])
  })
})

describe('checks', () => {
  const checked: Catalog = {
    ...catalog,
    subjects: catalog.subjects.map((subject) =>
      ['ela', 'math'].includes(subject.id)
        ? { ...subject, placement: { id: `${subject.id}-check`, minutes: 10 } }
        : subject,
    ),
  }
  const withChecks = new Planner(graph, checked)
  const result = { time: noon(0), ability: 0, uncertainty: 0.5, items: 10, domains: {} }

  it('come first, one a day, in the order of the subjects', () => {
    const { items } = withChecks.plan(start, noon(0))
    const checks = items.filter(({ kind }) => kind === 'check')
    expect(checks.map(({ subject, day }) => [subject, day - dayOf(noon(0))])).toEqual([
      ['ela', 0],
      ['math', 1],
    ])
    expect(items[0]!.kind).toBe('check')
  })

  it('wait a day after a placement, and are not repeated', () => {
    const records = { ...start.records, placement: { running: {}, results: { ela: result } } }
    const { items } = withChecks.plan({ ...start, records }, noon(0))
    const checks = items.filter(({ kind }) => kind === 'check')
    expect(checks.map(({ subject, day }) => [subject, day - dayOf(noon(0))])).toEqual([['math', 1]])
  })

  it('are marked as done, without using up a share', () => {
    const plan = withChecks.plan(start, noon(0))
    const records = { ...start.records, plan }
    const after = withChecks.finish({ ...start, records }, undefined, 'ela-check', noon(0)).plan!
    expect(after.items[0]).toMatchObject({ kind: 'check', done: true })
    expect(after.credit).toEqual(plan.credit)
  })

  describe('that still wait', () => {
    const older: EngineState = { mastery: [], records: { start: { grade: 7 } } }
    const core = (state: EngineState) =>
      withChecks
        .plan(state, noon(1))
        .items.filter(({ kind }) => kind === 'baseline')
        .map(({ skill }) => graph.get(skill!))
    const mathGrades = (state: EngineState) =>
      core(state).flatMap(({ id, grade }) => (id.startsWith('math') ? [grade] : []))
    const answer = (skill: string, score: number): LearningEvent => ({
      type: 'lesson',
      course: 'math-number',
      activity: 'g3-a',
      time: noon(0),
      verb: 'answered',
      object: 'i',
      skills: [skill],
      difficulty: graph.difficulty(skill),
      guess: 0,
      score,
      hints: 0,
      attempt: 1,
      seconds: 20,
      readAloud: true,
      modality: 'read',
    })

    it('keep core work within two grades, for the whole week', () => {
      const planned = core(older)
      expect(planned.length).toBeGreaterThan(3)
      expect(Math.min(...planned.map(({ grade }) => grade))).toBe(7 - PLAN.nearGrades)
    })

    it('do not hide a gap that the learner’s own answers show', () => {
      const right = save(older, [answer('math.number.g3', 1)])
      expect(Math.min(...mathGrades(right))).toBe(5)
      const wrong = save(
        older,
        Array.from({ length: 4 }, () => answer('math.number.g3', 0)),
      )
      expect(core(wrong).map(({ id }) => id)).toContain('math.number.g3')
    })

    it('give way to the lowest gap once the subject was checked', () => {
      const mastery = new Mastery(graph, older)
      const ids = graph.skills.filter(({ id }) => id.startsWith('math')).map(({ id }) => id)
      mastery.seed(ids, GRADE_LEVEL[3]!, 0.5, noon(0))
      const placement = { running: {}, results: { math: { ...result, ability: GRADE_LEVEL[3]! } } }
      const state = { mastery: mastery.changes(), records: { ...older.records, placement } }
      expect(mathGrades(state)[0]).toBe(3)
      // Reading was not checked, so the result in math says nothing about it.
      const reading = core(state).filter(({ id }) => id.startsWith('ela'))
      expect(reading.every(({ grade }) => grade >= 5)).toBe(true)
    })
  })
})

describe('after a session', () => {
  it('keeps the day stable and counts what is done', () => {
    const before = withPlan(placedAt(0))
    const today = on(before.records.plan!, 0)
    const after = work(before, today[0]!, 1, noon(0) + 1000)
    const now = on(after.records.plan!, 0)
    expect(now.map(({ id }) => id)).toEqual(today.map(({ id }) => id))
    expect(now.map(({ done }) => done)).toEqual([true, ...today.slice(1).map(() => false)])
    expect(after.records.finished).toEqual({
      [`${today[0]!.course}.${today[0]!.activity}`]: noon(0) + 1000,
    })
  })

  it('knows a lesson whose task was left out from one that was done', () => {
    const place = { course: 'math-number', type: 'lesson', activity: 'g5-a' } as const
    const end = (state: EngineState, leftOut?: true): EngineState => {
      const changes = learn(state, [{ verb: 'completed', seconds: 60, ...place, leftOut, time: noon(0) }])
      return { mastery: state.mastery, records: { ...state.records, ...changes.records } }
    }
    const key = 'math-number.g5-a'
    const without = end(withPlan(placedAt(0)), true)
    // The plan does not bring it back, and nothing is said about how the learner works.
    expect(without.records.finished).toHaveProperty([key])
    expect(without.records.leftOut).toEqual([key])
    expect(without.records.behavior).toBeUndefined()
    expect(engineRecordsSchema.safeParse(without.records).success).toBe(true)
    const done = end(without)
    expect(done.records.leftOut).toEqual([])
    // Once done, it stays done.
    expect(end(done, true).records.leftOut).toEqual([])
  })

  it('ends when the day is done, unless the learner wants more', () => {
    let state = withPlan(placedAt(0))
    for (const item of on(state.records.plan!, 0)) state = work(state, item, 1, noon(0) + 1000)
    const done = on(state.records.plan!, 0)
    expect(done.every((item) => item.done)).toBe(true)
    expect(on(planner.plan(state, noon(0) + 2000), 0)).toEqual(done)
    const more = withPlan(state, noon(0) + 2000, { more: true })
    expect(on(more.records.plan!, 0)).toHaveLength(done.length + 1)
    expect(on(planner.plan(more, noon(0) + 3000), 0)).toHaveLength(done.length + 1)
  })

  it('reacts when a learner falls behind the baseline', () => {
    // Everything up to grade 5 is known, so the baseline has nothing open.
    const strong = withPlan(placedAt(2.3, 0.75))
    expect(kinds(strong.records.plan!.items)).not.toContain('baseline')
    let state = strong
    const lesson = { course: 'math-number', activity: 'g4-a' }
    for (let i = 0; i < 3; i++) state = work(state, lesson, 0, noon(0) + i * 1000)
    expect(new Mastery(graph, state).isSecure('math.number.g4', noon(0))).toBe(false)
    const next = planner.plan(state, noon(1))
    const open = next.items.find(({ kind }) => kind === 'baseline')
    expect(open).toMatchObject({ skill: 'math.number.g4' })
    expect(open!.day - next.day).toBeLessThanOrEqual(2)
  })

  it('makes up for baseline work that was skipped', () => {
    let state = withPlan(placedAt(-1))
    // For ten days the learner does only the stretch and exploration items.
    for (let day = 0; day < 10; day++) {
      state = withPlan(state, noon(day), { minutes: 60 })
      for (const item of on(state.records.plan!, day))
        if (item.kind !== 'baseline') state = work(state, item, 1, noon(day))
    }
    const { credit } = state.records.plan!
    expect(credit.baseline).toBeGreaterThan(1)
    expect(credit.baseline).toBeLessThanOrEqual(PLAN.maxCredit)
    const next = on(planner.plan(state, noon(10)), 10)
    expect(kinds(next)).toEqual(['baseline', 'baseline', 'baseline'])
  })

  it('brings back a skill that has started to fade', () => {
    let state = withPlan(placedAt(2))
    for (let i = 0; i < 2; i++) state = work(state, { course: 'ela-reading', activity: 'g5-a' }, 1, noon(0))
    const item = planner.plan(state, noon(5), { days: 1 }).items.find(({ kind }) => kind === 'baseline')
    expect(item).toMatchObject({ skill: 'ela.reading.g5', reason: 'A quick review keeps this fresh.' })
  })

  it('makes the first plan when a placement ends', () => {
    expect(learn(start, [{ time: noon(0), verb: 'left', type: 'lesson', course: 'x', activity: 'y', seconds: 5 }]).records!.plan).toBeUndefined() // prettier-ignore
    const place = { time: noon(0), type: 'placement', activity: 'math-check' } as const
    const answer: LearningEvent = {
      ...place,
      verb: 'answered',
      object: 'i',
      skills: ['math.number.g5'],
      difficulty: 0,
      guess: 0,
      score: 1,
      hints: 0,
      attempt: 1,
      seconds: 9,
      readAloud: true,
      modality: 'read',
    }
    const { records } = learn(start, [answer, { ...place, verb: 'completed', seconds: 9 }])
    expect(records!.plan!.items.length).toBeGreaterThan(0)
  })
})

describe('lessons of many shapes', () => {
  /** A catalog with one course, made of activities with the given skills and length. */
  const single = (activities: [id: string, skills: string[], minutes: number][]): Catalog => ({
    subjects: catalog.subjects,
    courses: [
      {
        id: 'mixed',
        subject: 'math',
        trade: false,
        activities: activities.map(([id, skills, minutes]) => ({ type: 'lesson', id, skills, minutes })),
      },
    ],
  })

  it('does not teach a skill through a lesson that is mainly about something out of reach', () => {
    const mixed = single([
      ['review', ['math.number.g7', 'math.number.g3'], 10],
      ['first', ['math.number.g3'], 10],
    ])
    const plan = (c: Catalog) => new Planner(graph, c).plan(placedAt(-3), noon(0), { days: 1 }).items
    expect(plan(mixed)[0]).toMatchObject({ activity: 'first', skill: 'math.number.g3' })
    const only = single([['review', ['math.number.g7', 'math.number.g3'], 10]])
    expect(plan(only).filter(({ kind }) => kind === 'baseline')).toEqual([])
  })

  it.each([5, 15, 45])('fills days with lessons of %i minutes, and always has one more', (minutes) => {
    const long: Catalog = {
      ...catalog,
      courses: catalog.courses.map((c) => ({
        ...c,
        activities: c.activities.map((a) => ({ ...a, minutes: c.subject === 'math' ? minutes : 10 })),
      })),
    }
    const other = new Planner(graph, long)
    const state = placedAt(0)
    const plan = other.plan(state, noon(0))
    for (let day = 0; day < PLAN.days; day++)
      expect(on(plan, day).reduce((sum, item) => sum + item.minutes, 0)).toBeGreaterThanOrEqual(20)
    const items = plan.items.map((item) => ({ ...item, done: item.day === plan.day }))
    const done = { ...state, records: { ...state.records, plan: { ...plan, items } } }
    const today = on(plan, 0).length
    expect(on(other.plan(done, noon(0)), 0)).toHaveLength(today)
    expect(on(other.plan(done, noon(0), { more: true }), 0)).toHaveLength(today + 1)
  })

  it('asks for each skill once a day', () => {
    const { items } = planner.plan(placedAt(0), noon(0), { minutes: 60 })
    for (let day = 0; day < PLAN.days; day++) {
      const skills = items.filter((item) => item.day === dayOf(noon(day))).map(({ skill }) => skill)
      expect(new Set(skills).size).toBe(skills.length)
    }
  })

  it('offers a trade also when its subject has other courses that fit better', () => {
    const both: Catalog = {
      ...catalog,
      courses: [{ ...course('art.draw'), subject: 'wood' }, ...catalog.courses],
    }
    const items = new Planner(graph, both).plan(placedAt(0), noon(0)).items
    const trades = new Set(['wood-saw', 'metal-weld'])
    for (const { offer } of items.filter(({ kind }) => kind === 'exploration'))
      expect(offer!.some((option) => trades.has(option.course))).toBe(true)
  })
})

describe('saved plans', () => {
  const state = withPlan(placedAt(0))
  const old = state.records.plan!
  const first = on(old, 0)[0]!

  it('counts work that ends after midnight for the new day', () => {
    const after = work(state, first, 1, noon(1))
    const today = on(after.records.plan!, 1)
    expect(today[0]).toMatchObject({ skill: first.skill, done: true })
    expect(today.reduce((sum, item) => sum + item.minutes, 0)).toBeLessThanOrEqual(30)
  })

  it('can be put back without losing finished work', () => {
    const after = work(state, first, 1, noon(0) + 1000)
    const restored = planner.restore(after, old)
    expect(restored.items.map(({ id }) => id)).toEqual(old.items.map(({ id }) => id))
    expect(restored.items[0]!.done).toBe(true)
    expect(restored.credit).toEqual(after.records.plan!.credit)
  })

  it('repairs a plan that was saved over a finished item', () => {
    const after = work(state, first, 1, noon(0) + 1000)
    const stale = { ...after, records: { ...after.records, plan: old } }
    const plan = planner.plan(stale, noon(0) + 2000)
    expect(plan.items.find(({ id }) => id === first.id)!.done).toBe(true)
    expect(plan.credit.baseline).toBeCloseTo(after.records.plan!.credit.baseline)
  })

  it('drops items the learner no longer needs', () => {
    const lower = { ...state, records: { ...state.records, start: { grade: 3 } } }
    for (const { kind, skill } of on(planner.plan(lower, noon(0)), 0))
      if (kind === 'baseline') expect(graph.get(skill!).grade).toBeLessThanOrEqual(3)
    const stretch = planner.plan(state, noon(0), { minutes: 90 }).items.find((i) => i.kind === 'stretch')!
    const dimension = Object.keys(graph.get(stretch.skill!).aptitudes)[0] as 'spatial'
    const plan = { ...old, items: [{ ...stretch, reason: 'You are strong in this.' }] }
    const kept = (records: Partial<EngineState['records']>) =>
      planner
        .plan({ ...state, records: { ...state.records, plan, ...records } }, noon(0))
        .items.some(({ reason }) => reason === 'You are strong in this.')
    expect(kept({})).toBe(true)
    expect(kept({ dismissedStrengths: [dimension] })).toBe(false)
  })
})

describe('swapping', () => {
  it('offers other courses in place of an exploration item', () => {
    const state = withPlan(placedAt(0), noon(0), { minutes: 100 })
    const item = on(state.records.plan!, 0).find(({ kind }) => kind === 'exploration')!
    const plan = planner.plan(state, noon(0), { swap: [item.id] })
    const before = new Set(item.offer!.map(({ course }) => course))
    const old = new Set(on(state.records.plan!, 0).map(({ id }) => id))
    const after = on(plan, 0).flatMap(({ id, offer }) => (old.has(id) ? [] : (offer ?? [])))
    expect(on(plan, 0).map(({ id }) => id)).not.toContain(item.id)
    expect(after.some(({ course }) => before.has(course))).toBe(false)
  })

  it('replaces the item for today, and brings a baseline skill back later', () => {
    const state = withPlan(placedAt(0))
    const [first] = on(state.records.plan!, 0)
    expect(first!.kind).toBe('baseline')
    const swapped = withPlan(state, noon(0), { swap: [first!.id] })
    const today = on(swapped.records.plan!, 0)
    expect(today).toHaveLength(on(state.records.plan!, 0).length)
    expect(today.map(({ skill }) => skill)).not.toContain(first!.skill)
    // Also after another session today.
    const later = work(swapped, today[0]!, 1, noon(0) + 1000)
    expect(on(later.records.plan!, 0).map(({ skill }) => skill)).not.toContain(first!.skill)
    const tomorrow = planner.plan(later, noon(0) + DAY)
    expect(tomorrow.skipped).toEqual([])
    expect(tomorrow.items.map(({ skill }) => skill)).toContain(first!.skill)
  })

  it('counts the option that was picked from an offer', () => {
    const state = withPlan(placedAt(0), noon(0), { minutes: 100 })
    const item = on(state.records.plan!, 0).find(({ kind }) => kind === 'exploration')!
    const other = item.offer!.find(({ course }) => course !== item.course)!
    const after = work(state, other, 1, noon(0) + 1000)
    expect(on(after.records.plan!, 0).find(({ id }) => id === item.id)).toMatchObject({
      done: true,
      course: other.course,
      activity: other.activity,
    })
  })
})

describe('safety', () => {
  const skill = (id: string, grade: number, prerequisites: string[], weights: SkillNode['aptitudes']) => ({
    id,
    name: id,
    grade,
    prerequisites,
    standards: [],
    aptitudes: weights,
    baseline: false,
  })
  const SAW = 'practical.tools.saw-drill'
  const GEAR = 'practical.safety.protective-gear'
  const SPOT = 'practical.safety.spot-hazards'
  const shop = new SkillGraph([
    skill(SPOT, 3, [], { procedural: 1 }),
    skill(GEAR, 5, [SPOT], { procedural: 1 }),
    skill('practical.tools.layout-mark', 5, [SPOT], { mechanical: 1 }),
    skill(SAW, 5, ['practical.tools.layout-mark', GEAR], { mechanical: 1 }),
  ])
  const lesson = (id: string, ...skills: string[]) => ({ type: 'lesson' as const, id, skills, minutes: 10 })
  const shopCatalog = (safety: boolean): Catalog => ({
    subjects: [{ id: 'practical', name: 'practical skills' }],
    courses: [
      {
        id: 'tools',
        subject: 'practical',
        trade: true,
        // The second one is about marking out, and uses the saw as well.
        activities: [lesson('saw', SAW), lesson('mark-and-cut', 'practical.tools.layout-mark', SAW)],
      },
      ...(safety
        ? [
            {
              id: 'safe',
              subject: 'practical',
              trade: false,
              activities: [lesson('spot', SPOT), lesson('gear', GEAR)],
            },
          ]
        : []),
    ],
  })
  const answers = (...skills: string[]): LearningEvent[] =>
    skills.flatMap((id) =>
      Array.from({ length: 6 }, () => ({
        time: noon(0),
        verb: 'answered' as const,
        type: 'lesson' as const,
        course: 'safe',
        activity: 'x',
        object: 'i',
        skills: [id],
        difficulty: 2,
        guess: 0,
        score: 1,
        hints: 0,
        attempt: 1,
        seconds: 20,
        readAloud: true,
        modality: 'read' as const,
      })),
    )
  /** The activities of a week, offers included, after these skills were practiced well. */
  const week = (safety: boolean, practiced: string[], change?: (mastery: Mastery) => void) => {
    const mastery = new Mastery(shop, start)
    for (const event of answers(...practiced)) if (event.verb === 'answered') mastery.answer(event)
    change?.(mastery)
    const state = { mastery: mastery.changes(), records: start.records }
    const plan = new Planner(shop, shopCatalog(safety)).plan(state, noon(1), { minutes: 60 })
    return { plan, all: plan.items.flatMap((item) => [item, ...(item.offer ?? [])]) }
  }
  const ids = (all: { activity: string }[]) => new Set(all.map(({ activity }) => activity))

  it('comes before the saw, in every track and on every day', () => {
    expect(ids(week(true, []).all)).toEqual(new Set(['spot']))
    expect(ids(week(true, [SPOT]).all)).toEqual(new Set(['gear']))
    const ready = ids(week(true, [SPOT, GEAR]).all)
    expect(ready).toContain('saw')
  })

  it('says which skill it leads to in stretch work', () => {
    const marking = 'practical.tools.layout-mark'
    const { plan } = week(true, [SPOT, marking, marking])
    const stretch = plan.items.find(({ kind }) => kind === 'stretch')!
    expect(stretch).toMatchObject({ activity: 'gear', skill: GEAR })
    expect(stretch.reason).toContain(SAW)
  })

  it('is not taken from a placement', () => {
    const placed = week(true, [], (mastery) => mastery.seed([SPOT, GEAR], 6, 0.2, noon(0)))
    expect(ids(placed.all)).toEqual(new Set(['spot']))
  })

  it('is not proven by wrong answers after or before a strong placement', () => {
    for (const first of [true, false]) {
      const place = (mastery: Mastery) => mastery.seed([SPOT, GEAR], 6, 0.2, noon(0))
      const { all } = week(true, [], (mastery) => {
        if (first) place(mastery)
        for (const event of answers(SPOT).slice(0, 4))
          if (event.verb === 'answered') mastery.answer({ ...event, difficulty: -1, score: 0 })
        if (!first) place(mastery)
      })
      expect(ids(all)).toEqual(new Set(['spot']))
    }
  })

  it('is asked for by any skill of an activity, also in the baseline, and never blocks the rest', () => {
    const math = (id: string, needs: string[]) => ({
      ...skill(id, 4, needs, { quantitative: 1 }),
      baseline: true,
      standards: [{ framework: 'test', code: id }],
    })
    const mixed = new SkillGraph([
      ...shop.skills,
      math('math.a.one', []),
      math('math.a.two', ['math.a.one']),
    ])
    const activities = [lesson('one', 'math.a.one', SAW), lesson('two', 'math.a.two')]
    const make = (safety: boolean) => {
      const { subjects, courses } = shopCatalog(safety)
      const course = { id: 'math', subject: 'math', trade: false, activities }
      const all: Catalog = {
        subjects: [...subjects, { id: 'math', name: 'math' }],
        courses: [...courses.filter(({ id }) => id !== 'tools'), course],
      }
      return new Planner(mixed, all).plan(start, noon(1), { minutes: 60 }).items
    }
    const lead = make(true).find(({ kind }) => kind === 'baseline')!
    expect(lead).toMatchObject({ activity: 'spot', reason: expect.stringContaining('math.a.one') })
    expect(make(false).filter(({ kind }) => kind === 'baseline')).toMatchObject([{ activity: 'two' }])
  })

  it('is offered again when it was finished but not shown', () => {
    const state = {
      mastery: [],
      records: { ...start.records, finished: { 'safe.spot': noon(0) } },
    }
    const { items } = new Planner(shop, shopCatalog(true)).plan(state, noon(1), { minutes: 60 })
    expect(ids(items)).toEqual(new Set(['spot']))
  })

  it('is checked again when an earlier plan is put back', () => {
    const { plan } = week(true, [SPOT, GEAR])
    expect(ids(plan.items)).toContain('saw')
    const restored = new Planner(shop, shopCatalog(true)).restore(start, plan)
    expect(ids(restored.items.flatMap((item) => [item, ...(item.offer ?? [])]))).not.toContain('saw')
  })

  it('keeps tools out of the plan when no lesson teaches it', () => {
    expect(week(false, []).plan.items).toEqual([])
  })

  it('takes a saw out of a plan that was made before', () => {
    const { plan } = week(true, [SPOT, GEAR])
    const state = { mastery: [], records: { ...start.records, plan } }
    const next = new Planner(shop, shopCatalog(true)).plan(state, noon(1) + 1000)
    expect(ids(next.items)).not.toContain('saw')
  })
})

describe('paths the learner follows', () => {
  const welding = {
    id: 'welding',
    title: 'Welding',
    family: 'trade' as const,
    skills: grades.map((grade) => `metal.weld.g${grade}`),
  }
  const planner = new Planner(graph, { ...catalog, pathways: [welding] })
  const start = { grade: 5 }
  const reasons = (records: EngineState['records']) =>
    planner
      .plan({ mastery: [], records: { start, ...records } }, noon(0))
      .items.filter(({ kind }) => kind === 'stretch')
      .map(({ reason }) => reason)

  it('lead the stretch work, and the reason says so', () => {
    const reason = 'This is part of a path you follow: Welding.'
    expect(reasons({ pathways: { welding: { choice: 'followed' } } })).toContain(reason)
    expect(reasons({})).not.toContain(reason)
    expect(reasons({ pathways: { welding: { choice: 'dismissed' } } })).not.toContain(reason)
  })

  it('leave today’s plan as soon as the learner turns them down', () => {
    const followed = { start, pathways: { welding: { choice: 'followed' as const } } }
    const plan = planner.plan({ mastery: [], records: followed }, noon(0))
    expect(engineRecordsSchema.parse({ plan })).toEqual({ plan })
    const records = { start, plan, pathways: { welding: { choice: 'dismissed' as const } } }
    const { items } = planner.plan({ mastery: [], records }, noon(0))
    expect(plan.items.some(({ path }) => path)).toBe(true)
    expect(items.some(({ path, reason }) => path || reason.includes('path you follow'))).toBe(false)
  })

  it('show the next activities, starting from what comes first', () => {
    const state: EngineState = { mastery: [], records: { start: { grade: 3 } } }
    const steps = planner.towards(state, ['metal.weld.g7', 'wood.saw.g3'], noon(0), 3)
    expect(steps.map(({ skill, towards }) => [skill, towards])).toEqual([
      ['metal.weld.g3', 'metal.weld.g7'],
      ['wood.saw.g3', 'wood.saw.g3'],
    ])
    expect(planner.towards(state, ['metal.weld.g7', 'wood.saw.g3'], noon(0), 1)).toHaveLength(1)
    expect(planner.towards(state, ['not.in.graph'], noon(0), 3)).toEqual([])
  })
})

it('plans a task for a helper only when nothing else teaches the skill', () => {
  const withHelper = (ids: string[]) =>
    new Planner(graph, {
      ...catalog,
      courses: catalog.courses.map((entry) => ({
        ...entry,
        activities: entry.activities.map((activity) => ({
          ...activity,
          helper: ids.includes(activity.id.slice(-1)),
        })),
      })),
    })
  const state = placedAt(GRADE_LEVEL[4]!)
  const lessons = (made: Planner) => made.plan(state, noon(1)).items.map(({ activity }) => activity)
  expect(lessons(planner).some((id) => id.endsWith('a'))).toBe(true)
  // The first lesson of each skill waits for a helper, so the second comes first.
  expect(lessons(withHelper(['a']))[0]).toMatch(/b$/)
  expect(lessons(withHelper(['a', 'b'])).length).toBeGreaterThan(0)
  // Exploring a new subject never starts with one.
  const explored = withHelper(['a'])
    .plan(state, noon(1), { days: 5 })
    .items.filter(({ kind }) => kind === 'exploration')
  expect(explored.length).toBeGreaterThan(0)
  expect(explored.filter(({ activity }) => activity.endsWith('a'))).toEqual([])
})
