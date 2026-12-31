// What a choice changes, worked out before it is saved. See docs/adaptive/model.md, section 17.
import { dayOf } from './mastery.ts'
import type { Planner } from './plan.ts'
import type { EngineRecords, EngineState, PlanItem } from './records.ts'

export const OUTLOOK = {
  /** So many activities ahead are compared. */
  steps: 10,
  /** Enough days to hold them at one activity a day. */
  days: 10,
} as const

export interface Outlook {
  /** How many activities were compared. */
  steps: number
  /** Some open work of today would change. */
  today: boolean
  /** Activities among them that would not be there without the choice, those it brings in first. */
  added: PlanItem[]
}

const keyOf = ({ course = '', activity }: PlanItem) => `${course}.${activity}`

/**
 * Compares the next activities with and without a choice. The days ahead are a forecast, so they change again as
 * the learner works.
 */
export function outlook(
  planner: Planner,
  state: EngineState,
  change: Partial<EngineRecords>,
  time: number,
): Outlook {
  const next = (records: Partial<EngineRecords>) =>
    planner
      .plan({ ...state, records }, time, { days: OUTLOOK.days })
      .items.filter(({ done }) => !done)
      .slice(0, OUTLOOK.steps)
  const before = next(state.records)
  const after = next({ ...state.records, ...change })
  const day = dayOf(time)
  const today = (items: readonly PlanItem[]) =>
    items
      .filter((item) => item.day === day)
      .map(keyOf)
      .sort()
      .join()
  const known = new Set(before.map(keyOf))
  const isNamed = ({ path, field, route }: PlanItem) => Number(!!(path || field || route))
  return {
    steps: after.length,
    today: today(before) !== today(after),
    added: after.filter((item) => !known.has(keyOf(item))).sort((a, b) => isNamed(b) - isNamed(a)),
  }
}
