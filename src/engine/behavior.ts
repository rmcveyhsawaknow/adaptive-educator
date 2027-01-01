// How a learner works, apart from what they know. Described to the learner, never ranked, and never mixed
// into a strength. See docs/adaptive/model.md, section 5.
import type { Modality } from '../schema/content.ts'
import { normalCdf, weigh } from './evidence.ts'
import type { LearningEvent } from './events.ts'
import { countedScore, MASTERY, type Mastery } from './mastery.ts'
import type { BehaviorRecord, RunningMean } from './records.ts'

export const BEHAVIOR = {
  halfLifeDays: 30,
  /** Nothing is said about a signal before this many events. */
  minEvents: 20,
  /** Nor when nearly all of them have faded, as after a long break. */
  minWeight: 5,
  /** Chance needed that a form really is ahead of the next one. */
  confident: 0.9,
  /** Spread of one right or wrong answer around its expected chance. */
  answerSd: 0.5,
  /** How much forms are expected to differ. Small, so a lucky run is not taken for a difference. */
  formSd: 0.1,
  /** Longer than this is a break, not thinking time. */
  maxSeconds: 600,
} as const

const DAY = 86_400_000
const HANDS_ON: ReadonlySet<Modality> = new Set(['interact', 'hands-on'])

/** What is left of the weight of old events. */
const fade = (elapsed: number) => 2 ** (-Math.max(0, elapsed) / DAY / BEHAVIOR.halfLifeDays)

/** Adds to a running mean in which old events count less and less. */
function add(mean: RunningMean | undefined, value: number, time: number, weight = 1): RunningMean {
  const { sum = 0, weight: before = 0, events = 0, updated = time } = mean ?? {}
  const keep = fade(time - updated)
  return {
    sum: sum * keep + value,
    weight: before * keep + weight,
    events: events + (weight ? 1 : 0),
    updated: time,
  }
}

/** Counts one event. `mastery` must not have counted it yet, so that surprise can be measured. */
export function observeBehavior(
  record: BehaviorRecord,
  event: LearningEvent,
  mastery: Mastery,
): BehaviorRecord {
  if (!('type' in event) || event.type === 'placement') return record
  const { time } = event
  const next = { ...record }
  // Waiting for a helper is not giving up, and how fast or well a talk went says nothing about answers.
  if (event.verb === 'left' && event.waiting) return record
  if (event.verb === 'completed' && event.leftOut) return record
  if (event.verb === 'answered' && event.helper) return record
  if (event.verb === 'completed' || event.verb === 'left') {
    next.persistence = add(next.persistence, event.verb === 'completed' ? 1 : 0, time)
    return next
  }
  if (event.verb !== 'answered' && event.verb !== 'performed') return record

  const right = event.score >= MASTERY.success && !(event.verb === 'answered' && event.notLearned)
  if (event.attempt === 2) {
    // The miss was counted at the first try. Trying again makes up for it.
    next.persistence = add(next.persistence, 1, time, 0)
    return next
  }
  if (event.attempt !== 1) return record
  // Assessments do not offer a second try, so a miss there says nothing about persistence.
  if (!right && event.type !== 'assessment') next.persistence = add(next.persistence, 0, time)
  next.hintUse = add(next.hintUse, event.hints, time)
  if (event.hints > 0) next.hintSuccess = add(next.hintSuccess, right ? 1 : 0, time)
  if (right && event.seconds >= 1 && event.seconds <= BEHAVIOR.maxSeconds)
    next.pace = add(next.pace, Math.log(event.seconds), time)

  const skills = mastery.countedSkills(event)
  const score = countedScore(event)
  if (event.hints === 0 && score !== undefined && skills.length > 0) {
    const guess = event.verb === 'answered' && !event.notLearned ? event.guess : 0
    const expected =
      skills.reduce(
        (sum, id) => sum + weigh(mastery.get(id).ability, event.difficulty, guess, 0).expected,
        0,
      ) / skills.length
    const { modality } = event
    next.modality = { ...next.modality, [modality]: add(next.modality?.[modality], score - expected, time) }
  }
  return next
}

export interface Behavior {
  /** Share of misses tried again and activities finished, from 0 to 1. */
  persistence?: number
  /** Typical seconds for a right answer. */
  pace?: number
  /** Hints per item. */
  hintUse?: number
  /** Share of items that were right after a hint. */
  hintSuccess?: number
  /** The form that has worked better than the others so far, when that is clear. Offer it first. */
  modality?: Modality
  /** Success in hands-on work above what was expected, less the same for book work. */
  handsOnLead?: number
}

/** What can be said about how the learner works. A signal is left out until there is enough to go on. */
export function describeBehavior(record: BehaviorRecord): Behavior {
  const known = (mean: RunningMean | undefined) =>
    mean && mean.events >= BEHAVIOR.minEvents && mean.weight >= BEHAVIOR.minWeight
      ? mean.sum / mean.weight
      : undefined
  const result: Behavior = {}
  const set = <K extends keyof Behavior>(key: K, value: Behavior[K]) => {
    if (value !== undefined) result[key] = value
  }
  const persistence = known(record.persistence)
  set('persistence', persistence === undefined ? undefined : Math.min(1, persistence))
  const pace = known(record.pace)
  set('pace', pace === undefined ? undefined : Math.exp(pace))
  set('hintUse', known(record.hintUse))
  set('hintSuccess', known(record.hintSuccess))

  // Bring all forms to the same day, so one that was dropped long ago does not count as current.
  const saved = Object.entries(record.modality ?? {}) as [Modality, RunningMean][]
  const latest = Math.max(...saved.map(([, mean]) => mean.updated))
  const forms = saved.map(([form, mean]): [Modality, RunningMean] => {
    const keep = fade(latest - mean.updated)
    return [form, { ...mean, sum: mean.sum * keep, weight: mean.weight * keep, updated: latest }]
  })
  set('modality', clearLeader(forms.filter(([, mean]) => known(mean) !== undefined)))
  const group = (handsOn: boolean) => {
    const means = forms.filter(([form]) => HANDS_ON.has(form) === handsOn).map(([, mean]) => mean)
    const total = (key: 'sum' | 'weight' | 'events') => means.reduce((sum, mean) => sum + mean[key], 0)
    return known({ sum: total('sum'), weight: total('weight'), events: total('events'), updated: 0 })
  }
  const [hands, book] = [group(true), group(false)]
  set('handsOnLead', hands === undefined || book === undefined ? undefined : hands - book)
  return result
}

/** The best form, if it is very likely ahead of the next one. */
function clearLeader(forms: [Modality, RunningMean][]): Modality | undefined {
  const [first, second] = forms
    .map(([form, { sum, weight }]) => {
      const variance = 1 / (weight / BEHAVIOR.answerSd ** 2 + 1 / BEHAVIOR.formSd ** 2)
      return { form, mean: (variance * sum) / BEHAVIOR.answerSd ** 2, variance }
    })
    .sort((a, b) => b.mean - a.mean)
  if (!first || !second) return undefined
  const lead = (first.mean - second.mean) / Math.sqrt(first.variance + second.variance)
  return normalCdf(lead) >= BEHAVIOR.confident ? first.form : undefined
}
