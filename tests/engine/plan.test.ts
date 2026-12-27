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
