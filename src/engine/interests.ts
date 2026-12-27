// What the learner likes to do, from the inventory and from free choices. See docs/adaptive/model.md, section 6.
// Kept apart from strengths: liking something is not the same as being good at it.
import type { LearningEvent } from './events.ts'
import type { Inventory } from './inventory.ts'
import type { EngineRecords, InterestRecord } from './records.ts'

/** The six interest types of Holland's RIASEC model, in its order. */
export const INTERESTS = [
  'realistic',
  'investigative',
  'artistic',
  'social',
  'enterprising',
  'conventional',
] as const
export type Interest = (typeof INTERESTS)[number]

/** What learners read in place of the names of the types. */
export const INTEREST_LABELS: Record<Interest, string> = {
  realistic: 'Making and fixing',
  investigative: 'Finding out',
  artistic: 'Creating',
  social: 'Helping people',
  enterprising: 'Leading and starting things',
  conventional: 'Organizing',
}

/** The numbers of the specification. Change docs/adaptive/model.md first. */
export const INTEREST = {
  /** How far one choice moves the estimate. */
  choiceStep: 0.25,
  /** An inventory of n statements per type counts for n / (n + doubt). */
  doubt: 0.9,
  halfLifeDays: 180,
  /** Free choices needed before interests are used without an inventory. */
  minChoices: 10,
  /** This long in a course the learner chose counts as choosing it a second time. */
  staySeconds: 600,
} as const

const DAY = 86_400_000

/** How much an activity, subject or pathway appeals to each type, from 0 to 1. Types left out are 0. */
export type InterestProfile = Partial<Record<Interest, number>>

export type Choice = Extract<LearningEvent, { verb: 'chose' }>

/** Finds the profile of something that was on offer. Undefined when it says nothing about interest. */
export type ProfileOf = (among: Choice['among'], id: string) => InterestProfile | undefined

/** One value per type. Zero is neutral or not known, and most lie between -2 and 2. */
export type InterestValues = Record<Interest, number>

const each = (value: (type: Interest) => number) =>
  Object.fromEntries(INTERESTS.map((type) => [type, value(type)])) as InterestValues

export const noInterests = (time: number): InterestRecord => ({
  values: each(() => 0),
  answersPerType: 0,
  choices: 0,
  updated: time,
})

/** The values at a time. They fade toward zero, because interests change. */
export function interestsAt(record: InterestRecord | undefined, time: number): InterestValues {
  if (!record) return each(() => 0)
  const keep = 2 ** (-Math.max(0, time - record.updated) / DAY / INTEREST.halfLifeDays)
  return each((type) => record.values[type] * keep)
}

/** Whether there is enough evidence to plan or suggest from interests. */
export const interestsKnown = (record: InterestRecord | undefined): boolean =>
  !!record && (record.answersPerType > 0 || record.choices >= INTEREST.minChoices)

/**
 * Whether to put the inventory in the plan, for the first time or because interests have faded. Not again soon
 * after the learner skipped it.
 */
export const inventoryDue = (record: InterestRecord | undefined, time: number): boolean =>
  record?.inventoryAt === undefined || time - record.inventoryAt >= INTEREST.halfLifeDays * DAY

// --- Inventory ---

/**
 * Counts an inventory that was finished or skipped. Statements without a rating are left out. Save the result as
 * the `interests` record.
 * @param ratings From 1 to 5, by statement id.
 */
export function answerInventory(
  record: InterestRecord = noInterests(0),
  { statements }: Inventory,
  ratings: Readonly<Record<string, number>>,
  time: number,
): InterestRecord {
  const now = interestsAt(record, time)
  const given = statements.flatMap(({ id, type }) => {
    const rating = ratings[id]
    return rating === undefined ? [] : [{ type, rating }]
  })
  const perType = INTERESTS.map((type) => given.filter((answer) => answer.type === type).length)
  const values = each((type) => {
    const own = given.filter((answer) => answer.type === type)
    if (!own.length) return now[type]
    const stated = own.reduce((sum, { rating }) => sum + rating - 3, 0) / own.length
    return now[type] + (own.length / (own.length + INTEREST.doubt)) * (stated - now[type])
  })
  return {
    ...record,
    values,
    answersPerType: Math.max(record.answersPerType, Math.min(...perType)),
    inventoryAt: time,
    updated: Math.max(record.updated, time),
  }
}

// --- Free choices ---

/** Moves the values toward what was chosen and away from what was expected of this offer. */
function choose(values: InterestValues, chosen: InterestProfile, offered: readonly InterestProfile[]) {
  const pull = offered.map((option) =>
    Math.exp(INTERESTS.reduce((sum, type) => sum + (option[type] ?? 0) * values[type], 0)),
  )
  const total = pull.reduce((a, b) => a + b, 0)
  return each((type) => {
    const expected = offered.reduce((sum, option, i) => sum + (pull[i]! / total) * (option[type] ?? 0), 0)
    return values[type] + INTEREST.choiceStep * ((chosen[type] ?? 0) - expected)
  })
}

const differ = (offered: readonly InterestProfile[]) =>
  INTERESTS.some((type) => offered.some((option) => (option[type] ?? 0) !== (offered[0]![type] ?? 0)))

/**
 * Follows free choices, and the time spent in a course after choosing it. Returns the record to save, or the
 * same one when the event says nothing about interest.
 */
export function observeInterest(
  record: InterestRecord | undefined,
  event: LearningEvent,
  records: Partial<EngineRecords>,
  profileOf: ProfileOf,
): InterestRecord | undefined {
  if (event.verb === 'chose') {
    // How things look or are presented is not about what the learner likes to do.
    if (!['course', 'plan-item', 'pathway', 'subject'].includes(event.among)) return record
    if (!event.offered.includes(event.object)) return record
    // A plan item stands for its course or subject. Two items of one course are one option.
    const options = new Map<string, { course?: string; profile: InterestProfile }>()
    const resolve = (id: string) => {
      const item = records.plan?.items.find((entry) => entry.id === id)
      const among = event.among !== 'plan-item' ? event.among : item?.course ? 'course' : 'subject'
      const target = event.among === 'plan-item' ? (item?.course ?? item?.subject) : id
      return { key: `${among}.${target}`, among, target }
    }
    for (const id of event.offered) {
      const { key, among, target } = resolve(id)
      const profile = target && profileOf(among, target)
      if (profile) options.set(key, { profile, ...(among === 'course' && { course: target }) })
    }
    const chosen = options.get(resolve(event.object).key)
    const offered = [...options.values()].map(({ profile }) => profile)
    // The learner has moved on from the course chosen before.
    const { stay, ...rest } = record ?? noInterests(event.time)
    // Choosing between things that appeal to the same interests says nothing about them.
    if (!chosen || !differ(offered)) return stay ? rest : record
    const { course, profile } = chosen
    return {
      ...rest,
      values: choose(interestsAt(rest, event.time), profile, offered),
      choices: rest.choices + 1,
      updated: Math.max(rest.updated, event.time),
      ...(course && { stay: { course, offered, seconds: 0 } }),
    }
  }
  if ((event.verb !== 'completed' && event.verb !== 'left') || !record?.stay) return record
  const { stay, ...rest } = record
  if (event.course !== stay.course) return record
  const seconds = stay.seconds + event.seconds
  if (seconds < INTEREST.staySeconds) return { ...record, stay: { ...stay, seconds } }
  const chosen = profileOf('course', stay.course)
  if (!chosen) return rest
  return {
    ...rest,
    values: choose(interestsAt(record, event.time), chosen, stay.offered),
    updated: Math.max(record.updated, event.time),
  }
}

/** The types from most to least liked. */
export const rankInterests = (record: InterestRecord | undefined, time: number) =>
  Object.entries(interestsAt(record, time))
    .map(([type, value]) => ({ type: type as Interest, value }))
    .sort((a, b) => b.value - a.value)
