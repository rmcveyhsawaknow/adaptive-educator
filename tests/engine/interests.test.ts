import { describe, expect, it } from 'vitest'
import { engineRecordsSchema } from '../../src/app/storage/schema'
import type { Catalog } from '../../src/engine/catalog'
import type { LearningEvent } from '../../src/engine/events'
import {
  answerInventory,
  INTEREST,
  INTERESTS,
  interestsAt,
  interestsKnown,
  inventoryDue,
  rankInterests,
  type InterestProfile,
} from '../../src/engine/interests'
import { INVENTORIES } from '../../src/engine/inventory'
import { createLearn, resetInterests } from '../../src/engine/learn'
import type { EngineState, PlanItem, PlanRecord } from '../../src/engine/records'
import { SkillGraph } from '../../src/engine/skill-graph'

const DAY = 86_400_000
const noon = (day: number) => new Date(2026, 0, 5 + day, 12).getTime()

const course = (id: string, interests: InterestProfile) => ({
  id,
  subject: 'crafts',
  trade: false,
  interests,
  activities: [],
})
const catalog: Catalog = {
  subjects: [
    { id: 'crafts', name: 'crafts' },
    { id: 'biology', name: 'biology', interests: { investigative: 1 } },
  ],
  courses: [
    course('welding', { realistic: 1 }),
    course('biology', { investigative: 1 }),
    course('painting', { artistic: 1 }),
    course('carving', { artistic: 1 }),
  ],
}
const learn = createLearn(new SkillGraph([]), catalog)
const empty: EngineState = { mastery: [], records: {} }

type Choice = Extract<LearningEvent, { verb: 'chose' }>
const chose = (over: Partial<Choice> = {}): Choice => ({
  time: noon(0),
  verb: 'chose',
  among: 'course',
  object: 'welding',
  offered: ['welding', 'biology', 'painting'],
  ...over,
})
const spent = (seconds: number, course = 'welding', verb: 'completed' | 'left' = 'completed') =>
  ({ time: noon(0), verb, type: 'lesson', course, activity: 'a', seconds }) satisfies LearningEvent

/** The interests record after these events, saved one by one as the app does. */
function after(events: readonly LearningEvent[], from = empty) {
  let state = from
  for (const event of events)
    state = { ...state, records: { ...state.records, ...learn(state, [event]).records } }
  return state.records.interests
}

describe('choices', () => {
  it('raise what was chosen, lower what was passed over and leave the rest alone', () => {
    const { values, choices } = after([chose()])!
    expect(values.realistic).toBeCloseTo(0.25 * (1 - 1 / 3))
    expect(values.investigative).toBeCloseTo(-0.25 / 3)
    expect(values.social).toBe(0)
    expect(choices).toBe(1)
  })

  it('say less and less as they become expected', () => {
    const first = after([chose()])!.values.realistic
    const many = after(Array.from({ length: 40 }, () => chose()))!.values.realistic
    const more = after(Array.from({ length: 41 }, () => chose()))!.values.realistic
    expect(more - many).toBeLessThan(first / 3)
  })

  it('count only between things that differ and that we know about', () => {
    expect(after([chose({ object: 'painting', offered: ['painting', 'carving'] })])).toBeUndefined()
    expect(after([chose({ offered: ['welding'] })])).toBeUndefined()
    expect(after([chose({ object: 'unknown', offered: ['unknown', 'biology'] })])).toBeUndefined()
    expect(
      after([chose({ among: 'space', object: 'classroom', offered: ['classroom', 'own'] })]),
    ).toBeUndefined()
    const partly = after([chose({ offered: ['welding', 'biology', 'unknown'] })])!
    expect(partly.values.realistic).toBeCloseTo(0.125)
  })

  it('see plan items as their course or subject', () => {
    const item = (id: string, over: object) => ({ id, ...over }) as PlanItem
    const plan: PlanRecord = {
      created: 0,
      day: 0,
      minutes: 25,
      credit: { baseline: 0, stretch: 0, exploration: 0 },
      skipped: [],
      items: [item('one', { course: 'welding' }), item('two', { subject: 'biology' }), item('three', {})],
    }
    const offer = chose({ among: 'plan-item', object: 'one', offered: ['one', 'two', 'three', 'gone'] })
    expect(after([offer], { mastery: [], records: { plan } })!.values.realistic).toBeCloseTo(0.125)
    const twice = { ...plan, items: [...plan.items, item('four', { course: 'welding' })] }
    const wider = { ...offer, offered: [...offer.offered, 'four'] }
    expect(after([wider], { mastery: [], records: { plan: twice } })!.values.realistic).toBeCloseTo(0.125)
  })
})

describe('time spent', () => {
  const once = after([chose()])!.values.realistic

  it('counts as a second choice after ten minutes in a chosen course, once', () => {
    expect(after([chose(), spent(400)])!.values.realistic).toBe(once)
    const stayed = after([chose(), spent(400, 'welding', 'left'), spent(300)])!
    expect(stayed.values.realistic).toBeGreaterThan(once * 1.5)
    expect(stayed.choices).toBe(1)
    expect(after([chose(), spent(700), spent(3000)])!.values).toEqual(after([chose(), spent(700)])!.values)
  })

  it('stops counting at the next choice, also one that says nothing', () => {
    const same = chose({ object: 'painting', offered: ['painting', 'carving'] })
    const unknown = chose({ object: 'unknown', offered: ['unknown', 'biology'] })
    for (const next of [same, unknown])
      expect(after([chose(), next, spent(700)])!.values.realistic).toBe(once)
    const space = chose({ among: 'space', object: 'own', offered: ['own', 'classroom'] })
    expect(after([chose(), space, spent(700)])!.values.realistic).toBeGreaterThan(once)
  })

  it('gives the same result in one batch', () => {
    const events = [chose(), spent(700), chose({ object: 'biology', time: noon(2) })]
    expect(learn(empty, events).records!.interests).toEqual(after(events))
  })

  it('does not count elsewhere, or in a course the learner did not choose', () => {
    expect(after([chose(), spent(5000, 'biology')])!.values.realistic).toBe(once)
    expect(after([spent(5000)])).toBeUndefined()
  })
})

describe('the inventory', () => {
  const inventory = INVENTORIES['6-8']
  const rate = (of: (type: string) => number) =>
    Object.fromEntries(inventory.statements.map(({ id, type }) => [id, of(type)]))

  it('sets the values from the mean answer of each type', () => {
    const record = answerInventory(undefined, inventory, rate((t) => (t === 'social' ? 5 : 2)), noon(0)) // prettier-ignore
    expect(record.values.social).toBeCloseTo((2 * 5) / 5.9)
    expect(record.values.artistic).toBeCloseTo(-5 / 5.9)
    expect(record).toMatchObject({ answersPerType: 5, choices: 0, inventoryAt: noon(0) })
  })

  it('outweighs earlier choices without erasing them', () => {
    const before = after(Array.from({ length: 20 }, () => chose()))!
    const record = answerInventory(before, inventory, rate(() => 3), noon(0)) // prettier-ignore
    expect(record.values.realistic).toBeGreaterThan(0)
    expect(record.values.realistic).toBeLessThan(before.values.realistic / 4)
    expect(record.choices).toBe(20)
  })

  it('leaves out statements that were skipped', () => {
    const [first] = inventory.statements
    const before = after([chose()])!
    const record = answerInventory(before, inventory, { [first!.id]: 5 }, noon(0))
    expect(record.values.realistic).toBeGreaterThan(before.values.realistic)
    expect(record.values.investigative).toBe(before.values.investigative)
    // One answer is no picture of six interests, but the learner is not asked again at once.
    expect(interestsKnown(record)).toBe(false)
    const skipped = answerInventory(before, inventory, {}, noon(0))
    expect(skipped.values).toEqual(before.values)
    expect(inventoryDue(skipped, noon(1))).toBe(false)
  })

  it('is due at first and again after 180 days', () => {
    const record = answerInventory(undefined, inventory, rate(() => 4), noon(0)) // prettier-ignore
    expect(inventoryDue(undefined, noon(0))).toBe(true)
    expect(inventoryDue(after([chose()]), noon(0))).toBe(true)
    expect(inventoryDue(record, noon(179))).toBe(false)
    expect(inventoryDue(record, noon(181))).toBe(true)
  })

  it.each(Object.entries(INVENTORIES))('for %s is balanced, unique and under five minutes', (band, inv) => {
    const { statements, answers, question } = inv
    for (const type of INTERESTS)
      expect(statements.filter((s) => s.type === type)).toHaveLength(statements.length / 6)
    expect(new Set(statements.map(({ id }) => id)).size).toBe(statements.length)
    expect(new Set(statements.map(({ text }) => text)).size).toBe(statements.length)
    statements.slice(1).forEach((s, i) => expect(s.type).not.toBe(statements[i]!.type))
    expect(answers[0]!.rating + answers.at(-1)!.rating).toBe(6)
    // Slow reading speeds for each age, or reading aloud, plus time to decide and tap.
    const [perMinute, decide] = { 'k-2': [80, 8], '3-5': [90, 5] }[band] ?? [150, 4]
    const words = [question, ...statements.map(({ text }) => text)].join(' ').split(/\s+/).length
    expect((words / perMinute!) * 60 + statements.length * decide!).toBeLessThan(300)
    // Short enough to take in at once.
    const longest = Math.max(...statements.map(({ text }) => text.split(' ').length))
    expect(longest).toBeLessThanOrEqual(band === 'k-2' ? 8 : 11)
  })
})

describe('the record', () => {
  it('fades by half in 180 days', () => {
    const record = after([chose()])!
    const later = interestsAt(record, noon(0) + 180 * DAY)
    expect(later.realistic).toBeCloseTo(record.values.realistic / 2)
    const again = after([chose(), chose({ time: noon(0) + 180 * DAY })])!
    expect(again.values.realistic).toBeLessThan(after([chose(), chose()])!.values.realistic)
  })

  it('does not fade twice when the clock is set back', () => {
    const { updated, values } = after([chose({ time: noon(360) }), chose({ object: 'biology' })])!
    expect(updated).toBe(noon(360))
    expect(values.realistic).toBeGreaterThan(0.05)
  })

  it('ranks the types and says when it knows enough', () => {
    const few = after([chose()])
    expect(rankInterests(few, noon(0))[0]!.type).toBe('realistic')
    expect([undefined, few].map(interestsKnown)).toEqual([false, false])
    expect(interestsKnown(after(Array.from({ length: INTEREST.minChoices }, () => chose())))).toBe(true)
  })

  it('can be reset', () => {
    const { interests } = resetInterests(noon(1)).records!
    expect(Object.values(interests!.values)).toEqual([0, 0, 0, 0, 0, 0])
    expect(interestsKnown(interests)).toBe(false)
  })

  it('is accepted by the storage', () => {
    for (const interests of [
      after([chose()]),
      after([chose(), spent(700)]),
      resetInterests(0).records!.interests,
    ])
      expect(engineRecordsSchema.safeParse({ interests }).success).toBe(true)
  })
})
