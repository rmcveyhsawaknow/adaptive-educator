// Turns what the engine reports into what Today and Strengths show. No DOM, so it runs in tests.
import type { Behavior } from '../../../engine/behavior.ts'
import { Mastery } from '../../../engine/mastery.ts'
import type { Planner } from '../../../engine/plan.ts'
import type { EngineState, PlanRecord, StrengthHistory } from '../../../engine/records.ts'
import { subjectOf, type Dimension } from '../../../engine/skill-graph.ts'
import type { Strength } from '../../../engine/strengths.ts'
import type { Modality } from '../../../schema/content.ts'
import type { Estimate } from '../../../ui'

export interface Basics {
  subject: string
  /** Skills of the baseline that are secure, out of all that are needed up to the learner's grade. */
  secure: number
  needed: number
  /** Of the secure ones, those that rest only on the grade chosen at setup. No answer or check backs them. */
  assumed: number
  /** False until the learner has done something in this subject. Until then nothing is really known. */
  checked: boolean
}

/** Progress against the baseline, by subject. */
export function basicsBySubject(
  planner: Planner,
  mastery: Mastery,
  { records }: EngineState,
  time: number,
): Basics[] {
  const known = new Set([...mastery.all()].map(({ skill }) => subjectOf(skill)))
  const bySubject = new Map<string, Basics>()
  for (const { id } of planner.required(records)) {
    const subject = subjectOf(id)
    const basics = bySubject.get(subject) ?? {
      subject,
      secure: 0,
      needed: 0,
      assumed: 0,
      checked: known.has(subject),
    }
    basics.needed++
    if (mastery.isSecure(id, time)) {
      basics.secure++
      if (!mastery.get(id).attempts && !records.placement?.results[subject]) basics.assumed++
    }
    bySubject.set(subject, basics)
  }
  return [...bySubject.values()]
}

/** Logits on each side of the learner's own average that the bar has room for. Nearly all scores fit. */
const REACH = 2

/** Where a strength sits on its bar, from 0 to 1, with one standard deviation on each side. */
export function estimateOf({ score, uncertainty }: Strength): Estimate {
  const place = (value: number) => Math.min(1, Math.max(0, (value + REACH) / (2 * REACH)))
  return { low: place(score - uncertainty), value: place(score), high: place(score + uncertainty) }
}

/** How sure the engine is that this is above or below the learner's average. */
export function sureOf({ confidence, status }: Strength): 'Sure' | 'Fairly sure' | 'Not sure yet' {
  if (status === 'unsure') return 'Not sure yet'
  return Math.max(confidence, 1 - confidence) >= 0.95 ? 'Sure' : 'Fairly sure'
}

export interface Ranking {
  strong: Strength[]
  unsure: Strength[]
  growing: Strength[]
  /** Not named, because the learner said they do not fit. */
  dismissed: Dimension[]
}

/** Only strengths with evidence behind them, best first. */
export function rankingOf(strengths: readonly Strength[], dismissed: readonly Dimension[] = []): Ranking {
  const shown = strengths.filter(({ dimension, skills }) => skills.length && !dismissed.includes(dimension))
  const having = (status: Strength['status']) => shown.filter((strength) => strength.status === status)
  return {
    strong: having('strength'),
    unsure: having('unsure'),
    growing: having('growing'),
    dismissed: [...dismissed],
  }
}

/** A change smaller than this, in logits, is not worth telling. */
const CLEAR_CHANGE = 0.3
const TREND_WEEKS = 4

/** How a strength moved over the last half year, once there are four weeks to compare. */
export function trendOf(history: StrengthHistory, dimension: Dimension): string | undefined {
  const last = history.at(-1)
  const first = last && history.find(({ week }) => week >= last.week - 26)
  if (!last || !first || last.week - first.week < TREND_WEEKS) return undefined
  const change = last.scores[dimension] - first.scores[dimension]
  const span = `over the last ${last.week - first.week} weeks`
  if (Math.abs(change) < CLEAR_CHANGE) return `About the same ${span}.`
  return `${change > 0 ? 'Up' : 'Down'} ${span}, compared with your other areas.`
}

const FORMS: Record<Modality, string> = {
  read: 'when you read about something',
  watch: 'when you watch something',
  listen: 'when you listen',
  interact: 'when you can move things around',
  'hands-on': 'in hands-on work',
}

/** What can be said about how the learner works. Described, never ranked, and never called a learning style. */
export function habitsOf({ persistence, hintUse, hintSuccess, modality }: Behavior): string[] {
  return [
    persistence !== undefined &&
      persistence >= 0.7 &&
      'You stick with it. You mostly try again after a miss.',
    persistence !== undefined &&
      persistence < 0.4 &&
      'You often move on after a miss. A second try can help.',
    hintUse !== undefined &&
      hintUse >= 0.2 &&
      hintSuccess !== undefined &&
      hintSuccess >= 0.5 &&
      'You use hints well. You often get it right after one.',
    modality && `So far you do a bit better ${FORMS[modality]}.`,
  ].filter((line) => line !== false && line !== undefined)
}

/** What is new in today's open items since the plan the learner last saw. Empty on another day. */
export function changesSince(before: PlanRecord | undefined, now: PlanRecord) {
  if (before?.day !== now.day) return []
  const known = new Set(before.items.map(({ id }) => id))
  return now.items.filter(({ id, day, done }) => day === now.day && !done && !known.has(id))
}
