import { NeedModel } from '../../engine/need.ts'
import { el, note, toast } from '../../ui'
import { NotFoundError } from '../content.ts'
import type { Route } from '../router.ts'
import type { Learner, ShowScreen } from '../screen.ts'
import type { Preferences } from '../storage/schema.ts'
import { bandOf, loadDashboard, type Dashboard } from './dashboard/load.ts'
import { isYoung as isYoungBand } from './onboarding/options.ts'
import { chooser, chosenLine } from './fields/choose.ts'
import { ageOf } from './fields/age.ts'
import type { NeedOptions } from './fields/need.ts'
import type { Place } from './fields/need-words.ts'
import { detail } from './fields/detail.ts'
import './fields/fields.css'
import {
  entriesOf,
  findEntry,
  fitOf,
  fitsFor,
  keyOf,
  progressFor,
  readAddress,
  type Entry,
  type FitsOf,
  type ProgressOf,
} from './fields/load.ts'
import { createMap, type Shown } from './fields/map.ts'

/** What was last on screen, so that going back from a field shows the same map. Never in the address. */
let shown: Shown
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
    shown = {
      kind: 'fields',
      view: 'progress',
      layout: learner?.preferences.fieldsAs ?? 'map',
      place: 'us',
      when: 'ten-years',
    }
  }

  const young = isYoung(learner) && !grownUps
  const today = new Date()
  const now = today.getTime()
  // A child who picks the look of older learners still gets no numbers about jobs.
  const child = !!learner && isYoungBand(learner.profile.ageBand) && !grownUps
  const model = young || child ? undefined : new NeedModel(list, today.getFullYear())
  const needOf = ({ kind, place: { id } }: Entry, place: Place) =>
    kind === 'fields' ? model?.field(id, place) : model?.industry(id, place)
  let progress: ProgressOf | undefined
  let fits: FitsOf | undefined
  let dashboard: Dashboard | undefined
  let failed = false
  if (learner && !young)
    try {
      dashboard = await loadDashboard(context, learner)
      progress = progressFor(dashboard, now)
      if (!child) fits = fitsFor(dashboard, { now, grownUps })
    } catch (error) {
      console.error('The progress did not load, so the page shows names only.', error)
      failed = true
    }

  const saveSetting = async (changes: Partial<Preferences>) => {
    if (!learner) return
    try {
      await store.setPreferences(learner.profile.id, changes)
      await context.reloadLearner()
    } catch (error) {
      console.error(error)
      toast('This could not be saved. Try again.')
    }
  }

  // The learner chooses, not a grown-up for them, and from the grade in which fits are shown. A choice made with
  // another look still leads the plan, so it can always be stopped.
  if (learner && !dashboard && !grownUps && !failed)
    try {
      const { fields = {} } = await store.records(learner.profile.id)
      if (Object.keys(fields).length) dashboard = await loadDashboard(context, learner)
    } catch (error) {
      console.error('The choices of the learner did not load.', error)
    }
  const mine = learner && dashboard && !grownUps ? { learner, dashboard } : undefined

  if (opened) {
    shown.kind = opened.kind
    const grade = learner && (await store.records(learner.profile.id)).start?.grade
    const need: NeedOptions = {
      kind: opened.kind,
      needOf: (place) => needOf(opened, place),
      sources: list.sources,
      shown,
      age: () => ageOf(context.learner, grade, today),
      ...(learner?.profile.ageBand === 'adult' && {
        adult: {
          group: () => context.learner?.preferences.ageGroup ?? null,
          save: (ageGroup) => saveSetting({ ageGroup }),
        },
      }),
      year: today.getFullYear(),
      about: grownUps ? 'them' : 'you',
    }
    return detail(opened, {
      made: progress?.(opened),
      fit: fitOf(fits, opened),
      choose: mine
        ? chooser(context, mine.learner, mine.dashboard, keyOf(opened.kind, opened.place.id), !!fits)
        : [],
      band: learner && bandOf(learner),
      grownUps,
      need: model && need,
    })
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
      mine && chosenLine(mine.dashboard),
      ...createMap({
        entries,
        grownUps,
        ...(progress && { progress }),
        ...(fits && { fits }),
        shown,
        ...(model && { needOf }),
        onLayout: (fieldsAs) => void saveSetting({ fieldsAs }),
      }),
    ],
    tab: 'paths',
    back,
  }
}
