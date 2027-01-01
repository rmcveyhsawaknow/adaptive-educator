// Turns new events into everything the engine keeps. The event log runs it in the same step as the save.
import { observeBehavior } from './behavior.ts'
import { weekOf } from './events.ts'
import { dayOf, Mastery } from './mastery.ts'
import { observePlacement } from './placement.ts'
import { profilesOf, type Catalog } from './catalog.ts'
import { noInterests, observeInterest } from './interests.ts'
import { Planner, type PlanOptions } from './plan.ts'
import type {
  EngineChanges,
  EngineRecords,
  EngineState,
  FieldNote,
  Learn,
  RouteAnswer,
  StrengthHistory,
} from './records.ts'
import type { SkillGraph } from './skill-graph.ts'
import { rankStrengths } from './strengths.ts'

/** Five years. */
const HISTORY_WEEKS = 260

/**
 * @param catalog What the app offers, from the published content. Without it, choices are not counted and no plan
 * is made.
 */
export function createLearn(graph: SkillGraph, catalog?: Catalog): Learn {
  const profileOf = catalog ? profilesOf(catalog) : () => undefined
  const planner = catalog && new Planner(graph, catalog)
  return (state, events) => {
    const mastery = new Mastery(graph, state)
    let behavior = state.records.behavior ?? {}
    let placement = state.records.placement
    let interests = state.records.interests
    let { plan, finished, leftOut = [] } = state.records
    let sessionEnded = false
    for (const event of events) {
      interests = observeInterest(interests, event, state.records, profileOf)
      behavior = observeBehavior(behavior, event, mastery)
      placement = observePlacement(graph, mastery, state, placement, event)
      // Placement answers move no estimate by themselves. Its result sets where every skill starts.
      if ((event.verb === 'answered' || event.verb === 'performed') && event.type !== 'placement')
        mastery.answer(event)
      if (event.verb !== 'completed' && event.verb !== 'left') continue
      sessionEnded = true
      if (event.verb === 'completed' && planner) {
        const key = `${event.course}.${event.activity}`
        const others = leftOut.filter((one) => one !== key)
        if (!event.leftOut) leftOut = others
        else if (!finished?.[key]) leftOut = [...others, key]
        const now = { ...state, records: { ...state.records, plan, finished, placement } }
        ;({ plan = plan, finished } = planner.finish(
          now,
          event.course,
          event.activity,
          event.time,
          mastery,
        ))
      }
    }
    const changes: EngineChanges = { mastery: mastery.changes(), records: {} }
    if (behavior !== state.records.behavior && Object.keys(behavior).length)
      changes.records!.behavior = behavior
    if (interests && interests !== state.records.interests) changes.records!.interests = interests
    if (placement !== state.records.placement) changes.records!.placement = placement
    if (changes.mastery!.length)
      changes.records!.strengthHistory = snapshot(graph, mastery, state, weekOf(events.at(-1)!.time))
    if (finished && finished !== state.records.finished) changes.records!.finished = finished
    if (leftOut.join() !== (state.records.leftOut ?? []).join()) changes.records!.leftOut = leftOut
    // Made again after every session. The first one comes with the first placement, or from makePlan.
    if (planner && sessionEnded && (plan || placement?.results !== state.records.placement?.results)) {
      const records = { ...state.records, ...changes.records, plan }
      changes.records!.plan = planner.plan({ ...state, records }, events.at(-1)!.time, {}, mastery)
    }
    return changes
  }
}

/** Keeps the eight scores of each week. The current week is replaced until it is over. */
function snapshot(graph: SkillGraph, mastery: Mastery, state: EngineState, week: number): StrengthHistory {
  const strengths = rankStrengths(graph, mastery.all(), state.records.start?.grade)
  const scores = Object.fromEntries(
    strengths.map(({ dimension, score }) => [dimension, Math.round(score * 1000) / 1000]),
  ) as StrengthHistory[number]['scores']
  const past = (state.records.strengthHistory ?? []).filter((entry) => entry.week !== week)
  return [...past, { week, scores }].sort((a, b) => a.week - b.week).slice(-HISTORY_WEEKS)
}

/**
 * The changes to save for a new plan. Call it when the learner starts without a placement, opens the app on a new
 * day, says how much time there is, or swaps an item.
 */
export const makePlan = (planner: Planner, state: EngineState, time: number, options?: PlanOptions) =>
  ({ records: { plan: planner.plan(state, time, options) } }) satisfies EngineChanges

/** Forgets what the learner likes. The next inventory or choice starts from nothing. */
export const resetInterests = (time: number): EngineChanges => ({
  records: { interests: noInterests(time) },
})

/**
 * The plan again after the learner decided something about a strength or a path, so today keeps nothing that
 * rests on what they turned down. Undefined when today has no plan yet, because the next one will know.
 */
export const replan = (
  planner: Planner,
  state: EngineState,
  time: number,
): Pick<EngineRecords, 'plan'> | undefined =>
  state.records.plan?.day === dayOf(time) ? makePlan(planner, state, time).records : undefined

/**
 * What the learner decided about a field or industry, with a plan that fits it. Without a choice it is open again.
 * Nothing is saved here, so it also shows what would change.
 */
export function chooseField(
  planner: Planner,
  state: EngineState,
  id: string,
  choice: FieldNote['choice'] | undefined,
  time: number,
): EngineChanges & { records: Pick<EngineRecords, 'fields'> & Partial<EngineRecords> } {
  const { [id]: _, ...others } = state.records.fields ?? {}
  const fields = choice ? { ...others, [id]: { choice } } : others
  const records = { ...state.records, fields }
  return { records: { fields, ...replan(planner, { ...state, records }, time) } }
}

/**
 * The route the learner wants more of after a lab path, with a plan that fits it. Without an answer it no longer
 * counts. Nothing is saved here, so it also shows what would change.
 */
export function chooseRoute(
  planner: Planner,
  state: EngineState,
  labPath: string,
  answer: RouteAnswer | undefined,
  time: number,
): EngineChanges & { records: Pick<EngineRecords, 'routes'> & Partial<EngineRecords> } {
  const { [labPath]: _, ...others } = state.records.routes ?? {}
  const routes = answer ? { ...others, [labPath]: { answer, time } } : others
  const records = { ...state.records, routes }
  return { records: { routes, ...replan(planner, { ...state, records }, time) } }
}

/**
 * "Reset my strengths" (P11 in docs/privacy.md). Forgets the evidence behind strengths and behavior, and keeps
 * what the learner knows.
 */
export function resetStrengths(state: EngineState): EngineChanges {
  const { plan } = state.records
  return {
    mastery: state.mastery.map((record) => ({ ...record, information: 0, weighted: 0 })),
    records: {
      behavior: {},
      strengthHistory: [],
      dismissedStrengths: [],
      // Its reasons may name a strength. A plan of another day is made new when Today opens.
      ...(plan && { plan: { ...plan, day: plan.day - 1 } }),
    },
  }
}
