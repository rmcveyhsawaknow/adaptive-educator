// Turns new events into everything the engine keeps. The event log runs it in the same step as the save.
import { observeBehavior } from './behavior.ts'
import { weekOf } from './events.ts'
import { Mastery } from './mastery.ts'
import { observePlacement } from './placement.ts'
import { noInterests, observeInterest, type ProfileOf } from './interests.ts'
import type { EngineChanges, EngineState, Learn, StrengthHistory } from './records.ts'
import type { SkillGraph } from './skill-graph.ts'
import { rankStrengths } from './strengths.ts'

/** Five years. */
const HISTORY_WEEKS = 260

/**
 * @param profileOf Interest profiles of what the app offers, from content. Without it, choices are not counted.
 */
export const createLearn =
  (graph: SkillGraph, profileOf: ProfileOf = () => undefined): Learn =>
  (state, events) => {
    const mastery = new Mastery(graph, state)
    let behavior = state.records.behavior ?? {}
    let placement = state.records.placement
    let interests = state.records.interests
    for (const event of events) {
      interests = observeInterest(interests, event, state.records, profileOf)
      behavior = observeBehavior(behavior, event, mastery)
      placement = observePlacement(graph, mastery, state, placement, event)
      // Placement answers move no estimate by themselves. Its result sets where every skill starts.
      if ((event.verb === 'answered' || event.verb === 'performed') && event.type !== 'placement')
        mastery.answer(event)
    }
    const changes: EngineChanges = { mastery: mastery.changes(), records: {} }
    if (behavior !== state.records.behavior && Object.keys(behavior).length)
      changes.records!.behavior = behavior
    if (interests && interests !== state.records.interests) changes.records!.interests = interests
    if (placement !== state.records.placement) changes.records!.placement = placement
    if (changes.mastery!.length)
      changes.records!.strengthHistory = snapshot(graph, mastery, state, weekOf(events.at(-1)!.time))
    return changes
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

/** Forgets what the learner likes. The next inventory or choice starts from nothing. */
export const resetInterests = (time: number): EngineChanges => ({
  records: { interests: noInterests(time) },
})

/**
 * "Reset my strengths" (P11 in docs/privacy.md). Forgets the evidence behind strengths and behavior, and keeps
 * what the learner knows.
 */
export function resetStrengths(state: EngineState): EngineChanges {
  return {
    mastery: state.mastery.map((record) => ({ ...record, information: 0, weighted: 0 })),
    records: { behavior: {}, strengthHistory: [], dismissedStrengths: [] },
  }
}
