// What Today and Strengths both need: the engine, and what it has saved about the learner.
import type { EngineChanges, EngineRecords, EngineState } from '../../../engine/records.ts'
import type { CourseCard } from '../../../schema/content-index.ts'
import { avatar, el, type Child, type IconName } from '../../../ui'
import { openEngine } from '../../engine.ts'
import { Narrator } from '../../narrator.ts'
import type { AppContext, Learner, Screen } from '../../screen.ts'
import { findSpeaker } from '../../speech.ts'
import type { Preferences } from '../../storage/schema.ts'
import { activitiesOf } from './work.ts'
import './dashboard.css'

export type Activity = CourseCard['activities'][number]

export const ICONS: Record<Activity['type'] | 'placement', IconName> = {
  lesson: 'book',
  lab: 'tool',
  assessment: 'star',
  placement: 'help',
}

export async function loadDashboard({ store, content, saved }: AppContext, { profile }: Learner) {
  // The learner may have finished something a moment ago.
  await saved()
  const [engine, index, mastery, records] = await Promise.all([
    openEngine(content),
    content.index(),
    store.mastery(profile.id),
    store.records(profile.id),
  ])
  const activities = activitiesOf(index.courses)
  return {
    ...engine,
    state: { mastery, records } satisfies EngineState,
    /** By "course.activity". */
    activities,
    subjects: new Map(index.subjects.map(({ id, title }) => [id, title])),
    save: (changes: EngineChanges) => store.saveEngine(profile.id, changes),
  }
}
export type Dashboard = Awaited<ReturnType<typeof loadDashboard>>

/** What the learner did, by "course.activity", with the time. Without lessons whose task was left out. */
export const thingsDoneIn = ({ finished = {}, leftOut = [] }: Partial<EngineRecords>) =>
  Object.entries(finished).filter(([key]) => !leftOut.includes(key))

export const bandOf = ({ profile, preferences }: Learner): NonNullable<Preferences['look']> =>
  preferences.look ?? profile.ageBand

/** Both screens open from a pasted link, also when nobody is set up on this device. */
export const withoutLearner = (title: string, tab: Screen['tab'], text: string): Screen => ({
  title,
  content: [
    el('p', {}, text),
    el('a', { class: 'button main', href: '#onboarding' }, 'Set up'),
    el('a', { class: 'button plain', href: '#course' }, 'Look at the courses'),
  ],
  tab,
})

/** The learner, and a button that reads the screen aloud when this device can. */
export async function greeting({ profile }: Learner, words: () => string) {
  const narrator = new Narrator(await findSpeaker())
  const listen = narrator.can() ? narrator.button(() => ({ words: words() })) : undefined
  const parts: Child[] = [
    avatar(profile.avatar),
    el('span', {}, `Hi, ${profile.nickname}`),
    listen?.element,
  ]
  return {
    element: el('div', { class: 'greeting' }, ...parts),
    release() {
      narrator.stop()
      listen?.release()
    },
  }
}
