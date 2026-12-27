import { button, el, note, openDialog, toast } from '../../ui'
import { resetStrengths } from '../../engine/learn.ts'
import { saveProgressFile } from '../save-file.ts'
import type { Route } from '../router.ts'
import type { ShowScreen } from '../screen.ts'
import { GRADE_BANDS } from './grade-bands.ts'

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
  const [events, summaries, mastery, bookmarks] = await Promise.all([
    store.events(id),
    store.eventSummaries(id),
    store.mastery(id),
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
      say('stop', 'The file did not save. Your progress is still on this device. Try again.')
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

  const eraseNow = async () => {
    try {
      await store.deleteProfile(id)
    } catch (error) {
      console.error(error)
      say('stop', `${nickname} could not be erased. Nothing was changed. Try again.`)
      return
    }
    await reloadLearner()
    toast(`${nickname} was erased from this device.`)
    go({ name: 'home' }, { replace: true })
  }
  const erase = (saved = false) =>
    openDialog({
      title: `Erase ${nickname}?`,
      content: [
        el('p', {}, `This removes all of ${nickname}’s progress from this device. It cannot be undone.`),
        saved && note('info', 'Look in your downloads first and check that the file is there.'),
      ],
      actions: [
        ...(saved
          ? []
          : [
              {
                label: 'Save a progress file first',
                kind: 'main' as const,
                onPress: async () => void ((await save()) && erase(true)),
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
        row('Answers and activities', count(activity, 'entry', 'entries')),
        row('What the app thinks you know, are good at and like', count(mastery.length, 'skill', 'skills')),
        row('Places you stopped', count(bookmarks.length, 'activity', 'activities')),
      ),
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
  }
}
