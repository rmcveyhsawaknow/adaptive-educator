import { button, el, note, openDialog, toast } from '../../ui'
import type { EngineRecords } from '../../engine/records.ts'
import { resetStrengths } from '../../engine/learn.ts'
import { saveProgressFile } from '../save-file.ts'
import { hrefTo, type Route } from '../router.ts'
import type { ShowScreen } from '../screen.ts'
import { AGE_GROUPS } from './fields/age.ts'
import { GRADE_BANDS } from './grade-bands.ts'

/** What the engine keeps besides skills, in the words of the page. */
const FINDINGS: [(keyof EngineRecords)[], string][] = [
  [['start', 'placement'], 'Where you started, and your check results'],
  [['behavior'], 'How you like to work'],
  [['interests'], 'What you seem to like'],
  [['strengthHistory', 'dismissedStrengths'], 'Your strengths over time'],
  [['pathways', 'routes', 'fields'], 'Paths and fields you chose, tried or turned down'],
  [['plan'], 'Your plan'],
]

/** What is stored about one learner, and what they can do with it (docs/design/flows.md, 13). */
export const myData: ShowScreen = async ({ learner, store, go, reloadLearner }) => {
  const back: Route = { name: 'settings' }
  if (!learner)
    return {
      title: 'My data',
      content: [
        el('p', {}, 'No learner is open, so there is nothing to show.'),
        el('a', { class: 'button main', href: '#home' }, 'Choose a learner'),
      ],
      back,
    }
  const { profile } = learner
  const { id, nickname } = profile
  const { ageGroup } = learner.preferences
  const [events, summaries, mastery, records, bookmarks] = await Promise.all([
    store.events(id),
    store.eventSummaries(id),
    store.mastery(id),
    store.records(id),
    store.bookmarks(id),
  ])
  // A total counts an event once for each of its skills, so this is a close number for a long history.
  const activity = summaries.reduce((sum, { count }) => sum + count, events.length)
  const status = el('div', { role: 'status' })
  const say = (...message: Parameters<typeof note>) => status.replaceChildren(note(...message))

  const save = async (): Promise<boolean> => {
    try {
      saveProgressFile(await store.exportProgress([id]))
      say('good', 'The file is on its way to your downloads. It holds everything on this page.')
      return true
    } catch (error) {
      console.error(error)
      const here = await store.listProfiles().catch(() => [profile])
      say(
        'stop',
        here.some((other) => other.id === id)
          ? 'The file did not save. Your progress is still on this device. Try again.'
          : `${nickname} was erased in another tab, so there is nothing to save.`,
      )
      return false
    }
  }

  const reset = () =>
    openDialog({
      title: 'Reset your strengths?',
      content: [
        el(
          'p',
          {},
          'The app forgets what you seem to be good at and how you like to work. It keeps your answers and what you know. This cannot be undone.',
        ),
      ],
      actions: [
        { label: 'Keep my strengths', kind: 'main' },
        {
          label: 'Reset my strengths',
          async onPress() {
            try {
              await store.changeEngine(id, resetStrengths)
              say('good', 'Your strengths start fresh from your next answer.')
            } catch (error) {
              console.error(error)
              say('stop', 'Your strengths could not be reset. Try again.')
            }
          },
        },
      ],
    })

  const removeAge = async () => {
    try {
      await store.setPreferences(id, { ageGroup: null })
    } catch (error) {
      console.error(error)
      say('stop', 'Your age group could not be removed. Try again.')
      return
    }
    await reloadLearner()
    toast('Your age group was removed.')
    if (stillHere()) go({ name: 'settings', id: 'data' }, { replace: true })
  }

  let closed = false
  /** False from the moment the address changes, which is before the next screen has loaded. */
  const stillHere = () => !closed && location.hash === hrefTo({ name: 'settings', id: 'data' })
  const eraseNow = async () => {
    try {
      await store.deleteProfile(id)
    } catch (error) {
      console.error(error)
      say('stop', `${nickname} could not be erased. Nothing was changed. Try again.`)
      return
    }
    await reloadLearner()
    toast(`${nickname} was erased from this app.`)
    if (stillHere()) go({ name: 'home' }, { replace: true })
  }
  const erase = (saved = false) =>
    openDialog({
      title: `Erase ${nickname}?`,
      content: [
        el('p', {}, `This removes all of ${nickname}’s progress from this app. It cannot be undone.`),
        el('p', {}, 'Files you saved stay in your downloads until you delete them there.'),
        saved && note('info', 'First look in your downloads and check that the new file is there.'),
      ],
      actions: [
        ...(saved
          ? []
          : [
              {
                label: 'Save a progress file first',
                kind: 'main' as const,
                onPress: async () => void ((await save()) && stillHere() && erase(true)),
              },
            ]),
        { label: 'Cancel', kind: saved ? 'main' : 'quiet' },
        { label: `Erase ${nickname}`, onPress: () => void eraseNow() },
      ],
    })

  const row = (name: string, value: string) => el('div', {}, el('dt', {}, name), el('dd', {}, value))
  const count = (number: number, one: string, many: string) =>
    number === 0 ? 'None yet' : `${number.toLocaleString()} ${number === 1 ? one : many}`
  return {
    title: 'My data',
    content: [
      el('p', {}, 'All of this is on this device only. Nothing is sent anywhere.'),
      el(
        'dl',
        { class: 'data-list' },
        row('Nickname', nickname),
        row('Picture', profile.avatar),
        row('Level', GRADE_BANDS[profile.ageBand]),
        row(
          'Goals and interests you picked',
          count(profile.goals.length + profile.interests.length, 'pick', 'picks'),
        ),
        row('Your settings', 'Saved'),
        ageGroup && row('Your age group', AGE_GROUPS[ageGroup].label),
        row('Answers and activities', count(activity, 'entry', 'entries')),
        row('What the app thinks you know and are good at', count(mastery.length, 'skill', 'skills')),
        ...FINDINGS.filter(([names]) => names.some((name) => records[name])).map(([, label]) =>
          row(label, 'Saved'),
        ),
        row('Places you stopped', count(bookmarks.length, 'activity', 'activities')),
      ),
      ageGroup && button('Remove my age group', { onPress: () => void removeAge() }),
      button('Save a progress file', { onPress: () => void save() }),
      status,
      el(
        'p',
        {},
        'If you clear your browser, this goes too. A progress file brings it back, here or on another device.',
      ),
      el(
        'small',
        {},
        'Anyone who has the file can see what is in it, so share it only with people you trust.',
      ),
      button('Reset my strengths', { onPress: reset }),
      button('Erase this learner', { onPress: () => erase() }),
    ],
    back,
    destroy: () => (closed = true),
  }
}
