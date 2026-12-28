// "Learn toward this": a field or industry that the learner chose for the plan (docs/design/flows.md, 15).
import type { FieldProfile } from '../../../engine/fit.ts'
import { chooseField } from '../../../engine/learn.ts'
import { Mastery } from '../../../engine/mastery.ts'
import type { PlanRecord } from '../../../engine/records.ts'
import { button, el, openDialog, toast, type Child } from '../../../ui'
import { hrefTo } from '../../router.ts'
import type { AppContext, Learner } from '../../screen.ts'
import type { Dashboard } from '../dashboard/load.ts'
import { couldNotSave } from '../paths/load.ts'

/** Activities named in the question, so that the learner sees where it would start. */
const STEPS = 3

/** When the plan changes, in words. Its items reach a week ahead. */
export function effectOf(
  before: PlanRecord | undefined,
  after: PlanRecord | undefined,
): string | undefined {
  if (!before || !after) return undefined
  const idsOf = ({ items, day }: PlanRecord, today: boolean) =>
    items
      .filter((item) => (item.day === day) === today)
      .map(({ id }) => id)
      .join()
  if (idsOf(before, true) !== idsOf(after, true)) return 'Some of today’s work changes too.'
  if (idsOf(before, false) !== idsOf(after, false))
    return 'Today stays as it is, and the days after change.'
  return 'This week stays as it is.'
}

const isChosen = ({ state }: Dashboard, { id }: FieldProfile) =>
  state.records.fields?.[id]?.choice === 'followed'

/** Names of what the learner chose, each a link. Nothing when there is no choice. */
export function chosenLine(dashboard: Dashboard): Child {
  const chosen = dashboard.fields.filter((profile) => isChosen(dashboard, profile))
  if (!chosen.length) return null
  return el(
    'p',
    {},
    'You learn toward: ',
    ...chosen.flatMap(({ id, title }, i) => [
      i > 0 && '; ',
      // The key of an industry in the engine is its address too.
      el('a', { href: hrefTo({ name: 'fields', id }) }, title),
    ]),
    '.',
  )
}

/** The button for the page of one field or industry, or the way back when it is chosen. */
export function chooser(
  { store, go }: AppContext,
  { profile: { id: learner } }: Learner,
  dashboard: Dashboard,
  key: string,
  /** Whether it may be chosen here. What is chosen can always be stopped. */
  open: boolean,
): Child[] {
  const profile = dashboard.fields.find(({ id }) => id === key)
  if (!profile) return []
  const { title } = profile
  const { graph, planner, state, activities } = dashboard

  const save = async (choice: 'followed' | undefined, done: string) => {
    try {
      await store.changeEngine(learner, (state) => chooseField(planner, state, key, choice, Date.now()))
    } catch (error) {
      couldNotSave(error)
      return
    }
    const here = { name: 'fields', id: key } as const
    // The learner may have gone on while it was saved.
    if (location.hash.endsWith(hrefTo(here))) go(here, { replace: true })
    toast(done)
  }
  if (isChosen(dashboard, profile))
    return [
      el('p', {}, el('b', {}, 'You learn toward this.'), ' Your basics stay in the plan.'),
      button('Stop learning toward this', {
        onPress: () => void save(undefined, `${title} no longer leads your plan.`),
      }),
    ]

  if (!open) return []
  const ask = () => {
    const now = Date.now()
    const steps = planner.towards(state, profile.skills, now, STEPS)
    // Without a plan for today there is nothing to compare, because the next one will know.
    const effect = effectOf(
      state.records.plan,
      chooseField(planner, state, key, 'followed', now).records.plan,
    )
    const mastery = new Mastery(graph, state)
    const done =
      profile.skills.length > 0 && profile.skills.every((id) => planner.hasSkill(id, mastery, now))
    openDialog({
      title: `Add ${title} to your plan?`,
      content: [
        ...(steps.length
          ? [
              el('p', {}, 'You start with work at your level:'),
              el(
                'ul',
                {},
                ...steps.map(({ course, activity, minutes }) =>
                  el('li', {}, `${activities.get(`${course}.${activity}`)?.title}, ${minutes} min`),
                ),
              ),
              el('p', {}, ['Your basics stay in the plan.', effect].filter(Boolean).join(' ')),
            ]
          : [
              el(
                'p',
                {},
                done
                  ? 'You have every skill of it that this app teaches, so your plan stays as it is for now.'
                  : 'There is no new course for it yet, so your plan stays as it is for now. It changes when one is ready.',
              ),
            ]),
        el('small', {}, 'You can choose more than one, and stop at any time.'),
      ],
      actions: [
        {
          label: 'Add it',
          kind: 'main',
          onPress: () =>
            void save(
              'followed',
              steps.length ? `Your plan now looks at ${title} too.` : `You learn toward ${title}.`,
            ),
        },
        { label: 'Not now' },
      ],
    })
  }
  return [button('Learn toward this', { kind: 'main', onPress: ask })]
}
