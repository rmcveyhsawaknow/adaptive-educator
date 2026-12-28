import { el, note, toast } from '../../ui'
import { NotFoundError } from '../content.ts'
import type { Route } from '../router.ts'
import type { Learner, ShowScreen } from '../screen.ts'
import { bandOf, loadDashboard } from './dashboard/load.ts'
import { detail } from './fields/detail.ts'
import './fields/fields.css'
import {
  entriesOf,
  findEntry,
  progressFor,
  readAddress,
  type Kind,
  type ProgressOf,
} from './fields/load.ts'
import { createMap, type Layout, type View } from './fields/map.ts'

/** What was last on screen, so that going back from a field shows the same map. Never in the address. */
let shown: { kind: Kind; view: View; layout: Layout }
/** Whose view that is. The next learner starts afresh. */
let shownTo: string | undefined | null = null

const isYoung = (learner: Learner | undefined) => !!learner && ['k-2', '3-5'].includes(bandOf(learner))

/** Fields of study and the industries they lead to (docs/design/flows.md, 15). Every one is always open. */
export const fields: ShowScreen = async (context, route) => {
  const id = 'id' in route ? route.id : undefined
  const { content, learner, store } = context
  const [list, index] = await Promise.all([content.fields(), content.index()])
  const entries = entriesOf(list, index)
  const { open, grownUps } = readAddress(id)
  const opened = open ? findEntry(entries, open) : undefined
  if (open && !opened) throw new NotFoundError(open)
  if (shownTo !== learner?.profile.id) {
    shownTo = learner?.profile.id
    shown = { kind: 'fields', view: 'progress', layout: learner?.preferences.fieldsAs ?? 'map' }
  }

  const young = isYoung(learner) && !grownUps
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
    return detail(opened, { made: progress?.(opened), band: learner && bandOf(learner), grownUps })
  }
  const back: Route = grownUps ? { name: 'strengths', id: 'grown-ups' } : { name: 'pathway' }
  if (!entries.fields.length)
    return {
      title: 'Fields and industries',
      content: [el('p', {}, 'The first fields are being written. Come back soon.')],
      tab: 'paths',
      back,
    }
  return {
    title: young ? 'What do people do with it?' : 'Fields and industries',
    content: [
      !young && el('p', {}, 'Where learning leads: what you can study, and where people use it.'),
      failed && note('info', 'Your progress did not load. You can still open every field.'),
      ...createMap({
        entries,
        grownUps,
        ...(progress && { progress }),
        shown,
        onLayout: (fieldsAs) => {
          if (!learner) return
          store
            .setPreferences(learner.profile.id, { fieldsAs })
            .then(() => context.reloadLearner())
            .catch((error: unknown) => {
              console.error(error)
              toast('This could not be saved. It lasts until you close the app.')
            })
        },
      }),
    ],
    tab: 'paths',
    back,
  }
}
