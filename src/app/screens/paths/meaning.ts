// What a choice of a path means, before it counts (docs/adaptive/model.md, section 17). Every choice asks here.
import { dayOf } from '../../../engine/mastery.ts'
import { outlook } from '../../../engine/outlook.ts'
import { isFollowed, suggestPathways } from '../../../engine/pathways.ts'
import type { EngineRecords, RouteAnswer } from '../../../engine/records.ts'
import type { PathwayCard } from '../../../schema/content-index.ts'
import { el, openDialog, type Child } from '../../../ui'
import type { Dashboard } from '../dashboard/load.ts'
import { aheadIn, furtherOnRoute, furtherWithout, nowIn } from './meaning-words.ts'

const KEPT = 'Your basics stay in your plan, and every other path stays open.'

export interface Choice {
  title: string
  /** What would be saved. */
  change: Partial<EngineRecords>
  /** Shown first, when there is something to say before the consequences. */
  intro?: Child[]
  /** What it means beyond the next activities, each a sentence. */
  further: readonly string[]
  /** How to undo it. */
  undo: string
  /** Shown last. */
  extra?: Child[]
  yes: string
  onYes: () => void
}

/** Asks before a choice counts. The consequences are worked out from the learner's own plan. */
export function confirmChoice(data: Dashboard, choice: Choice): HTMLDialogElement {
  const now = Date.now()
  const { title, change, intro = [], further, undo, extra = [], yes, onYes } = choice
  const ahead = outlook(data.planner, data.state, change, now)
  const next = aheadIn(ahead, ({ course, activity }) => data.activities.get(`${course}.${activity}`)?.title)
  const part = (name: string, ...words: Child[]) => [el('dt', {}, name), el('dd', {}, ...words)]
  const dialog = openDialog({
    title,
    content: [
      ...intro,
      el(
        'dl',
        { class: 'meaning' },
        ...part('Now', nowIn(ahead, data.state.records.plan?.day === dayOf(now))),
        ...part(
          `Your next ${ahead.steps} activities`,
          next.text,
          next.names.length > 0 && el('ul', {}, ...next.names.map((name) => el('li', {}, name))),
        ),
        ...part('Further on', el('ul', {}, ...further.map((line) => el('li', {}, line)))),
        ...part('What stays', `${KEPT} ${undo}`),
      ),
      el('small', {}, 'This is a forecast. It changes as you learn.'),
      ...extra,
    ],
    actions: [
      { label: yes, kind: 'main', onPress: onYes },
      { label: 'Not now', kind: 'plain' },
    ],
  })
  return dialog
}

/** The paths that the Path page suggests, first to last. Those the learner follows stand apart there. */
const suggestedPaths = ({ graph, state }: Dashboard, cards: readonly PathwayCard[], change = {}) => {
  const records = { ...state.records, ...change }
  return suggestPathways(graph, { ...state, records }, cards, Date.now())
    .suggestions.filter(({ pathway }) => !isFollowed(records.pathways?.[pathway.id]))
    .map(({ pathway }) => pathway.title)
}

/** Beyond the next activities: where the route leads, which path comes first, and how the answers add up. */
export function routeWords(
  data: Dashboard,
  cards: readonly PathwayCard[],
  answer: RouteAnswer,
  routes: EngineRecords['routes'],
): string[] {
  const [before] = suggestedPaths(data, cards)
  const [after] = suggestedPaths(data, cards, { routes })
  return furtherOnRoute(answer, routes, { before, after }, Date.now())
}

/** What turning a path down does to the suggestions. */
export function dismissalWords(
  data: Dashboard,
  cards: readonly PathwayCard[],
  title: string,
  pathways: EngineRecords['pathways'],
  follows: boolean,
): string[] {
  const before = suggestedPaths(data, cards)
  const after = suggestedPaths(data, cards, { pathways })
  return furtherWithout(title, before, after, follows)
}
