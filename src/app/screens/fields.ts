import { el, note } from '../../ui'
import { NotFoundError } from '../content.ts'
import type { Route } from '../router.ts'
import type { Learner, ShowScreen } from '../screen.ts'
import { bandOf, loadDashboard } from './dashboard/load.ts'
import { detail } from './fields/detail.ts'
import './fields/fields.css'
import { entriesOf, findEntry, GROWN_UPS, progressFor, type Kind, type ProgressOf } from './fields/load.ts'
import { createMap, type Layout, type View } from './fields/map.ts'

/** What was last on screen, so that going back from a field shows the same map. Never in the address. */
const shown: { kind: Kind; view: View; layout: Layout } = {
  kind: 'fields',
  view: 'progress',
  layout: 'map',
}
/** Opened from the page for grown-ups. A field opened from there still shows the progress. */
let forGrownUps = false

const isYoung = (learner: Learner | undefined) => !!learner && ['k-2', '3-5'].includes(bandOf(learner))

/** Fields of study and the industries they lead to (docs/design/flows.md, 15). Every one is always open. */
export const fields: ShowScreen = async (context, route) => {
  const id = 'id' in route ? route.id : undefined
  const { content, learner, store } = context
  const [list, index] = await Promise.all([content.fields(), content.index()])
  const entries = entriesOf(list, index)
  const opened = id && id !== GROWN_UPS ? findEntry(entries, id) : undefined
  if (id && id !== GROWN_UPS && !opened) throw new NotFoundError(id)
  if (!opened) forGrownUps = id === GROWN_UPS

  const young = isYoung(learner) && !forGrownUps
  let progress: ProgressOf | undefined
  let failed = false
  if (learner && !young)
    try {
      progress = progressFor(await loadDashboard(context, learner), Date.now())
    } catch (error) {
      console.error('The progress did not load, so the page shows names only.', error)
      failed = true
    }

  if (opened) {
    shown.kind = opened.kind
    const back: Route = { name: 'fields', ...(forGrownUps && { id: GROWN_UPS }) }
    return detail(opened, { made: progress?.(opened), band: learner && bandOf(learner), back })
  }
  const back: Route = forGrownUps ? { name: 'strengths', id: 'grown-ups' } : { name: 'pathway' }
  if (!entries.fields.length)
    return {
      title: 'Fields and industries',
      content: [el('p', {}, 'The first fields are being written. Come back soon.')],
      tab: 'paths',
      back,
    }
  if (learner) shown.layout = learner.preferences.fieldsAs
  return {
    title: young ? 'What do people do with it?' : 'Fields and industries',
    content: [
      !young && el('p', {}, 'Where learning leads: what you can study, and where people use it.'),
      failed && note('info', 'Your progress did not load. You can still open every field.'),
      ...createMap({
        entries,
        ...(progress && { progress }),
        shown,
        onLayout: (fieldsAs) => {
          if (!learner) return
          store
            .setPreferences(learner.profile.id, { fieldsAs })
            .then(() => context.reloadLearner())
            .catch((error: unknown) => console.error('The choice of map or list was not saved.', error))
        },
      }),
    ],
    tab: 'paths',
    back,
  }
}
