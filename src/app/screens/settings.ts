import { choices, el, toast, type Choice } from '../../ui'
import { isPortable } from '../offline.ts'
import { hrefTo } from '../router.ts'
import type { ShowScreen } from '../screen.ts'
import type { Preferences } from '../storage/schema.ts'

type Look = NonNullable<Preferences['look']> | 'level'

const LOOKS: Choice<Look>[] = [
  { value: 'level', label: 'As set up' },
  { value: 'k-2', label: 'Biggest' },
  { value: '3-5', label: 'Big' },
  { value: '6-8', label: 'Middle' },
  { value: '9-12', label: 'Older' },
  { value: 'adult', label: 'Adult' },
]

/** Comfort settings (docs/design/flows.md, 13). They belong to one learner and apply at once. */
export const settings: ShowScreen = async (context, route) => {
  if (route.name === 'settings' && route.id === 'data')
    return (await import('./my-data.ts')).myData(context, route)
  if (route.name === 'settings' && route.id === 'offline')
    return (await import('./saved-courses.ts')).savedCourses(context, route)
  if (route.name === 'settings' && route.id === 'accessibility')
    return (await import('./accessibility.ts')).accessibility(context, route)
  if (route.name === 'settings' && route.id === 'states')
    return (await import('./states/states.ts')).states(context, route)
  const { learner, store, reloadLearner } = context
  const about = el(
    'p',
    {},
    el('a', { href: './privacy.html' }, 'Privacy'),
    ' · ',
    el('a', { href: hrefTo({ name: 'settings', id: 'accessibility' }) }, 'Accessibility'),
  )
  const offline =
    !isPortable &&
    el('a', { class: 'button plain', href: hrefTo({ name: 'settings', id: 'offline' }) }, 'Use it offline')
  const states = el(
    'a',
    { class: 'button plain', href: hrefTo({ name: 'settings', id: 'states' }) },
    'How our courses fit your state',
  )
  const back = { name: learner ? 'plan' : 'home' } as const
  if (!learner)
    return {
      title: 'Settings',
      content: [
        el('p', {}, 'Settings belong to a learner. Set one up first.'),
        el('a', { class: 'button main', href: '#onboarding' }, 'Start'),
        offline,
        states,
        about,
      ],
      back,
    }
  const { profile, preferences } = learner
  const status = el('p', { role: 'status', class: 'only-read' })
  const save = async (changes: Partial<Preferences>) => {
    status.textContent = 'Saving…'
    try {
      await store.setPreferences(profile.id, changes)
      await reloadLearner()
      status.textContent = 'Saved.'
    } catch (error) {
      console.error(error)
      status.textContent = ''
      toast('This change could not be saved. Reload the page and try again.')
    }
  }
  /** Tiles for one setting. */
  const pick = <T extends string>(
    question: string,
    options: Choice<T>[],
    chosen: T,
    change: (value: T) => Partial<Preferences>,
  ) =>
    choices(question, options, {
      chosen: [chosen],
      columns: 2,
      onChange: ([value]) => void save(change(value)),
    })
  const onOff = (question: string, on: boolean, change: (on: boolean) => Partial<Preferences>) =>
    pick(
      question,
      [
        { value: 'off', label: 'Off' },
        { value: 'on', label: 'On' },
      ],
      on ? 'on' : 'off',
      (value) => change(value === 'on'),
    )
  return {
    title: 'Settings',
    content: [
      el('p', {}, `For ${profile.nickname}. Changes are saved right away.`),
      pick(
        'Look and wording. This does not change how hard the work is.',
        LOOKS,
        preferences.look ?? 'level',
        (look) => ({
          look: look === 'level' ? null : look,
        }),
      ),
      pick(
        'Colors',
        [
          { value: 'auto', label: 'Like my device' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ],
        preferences.theme,
        (theme) => ({ theme }),
      ),
      pick(
        'Contrast',
        [
          { value: 'auto', label: 'Like my device' },
          { value: 'normal', label: 'Normal' },
          { value: 'more', label: 'More' },
        ],
        preferences.contrast,
        (contrast) => ({ contrast }),
      ),
      pick(
        'Read lessons aloud by themselves',
        [
          { value: 'auto', label: 'As set up' },
          { value: 'on', label: 'On' },
          { value: 'off', label: 'Off' },
        ],
        preferences.narration === null ? 'auto' : preferences.narration ? 'on' : 'off',
        (value) => ({ narration: value === 'auto' ? null : value === 'on' }),
      ),
      pick(
        'Sound in the rooms',
        [
          { value: 'off', label: 'Off' },
          { value: 'quiet', label: 'Quiet' },
          { value: 'normal', label: 'Normal' },
          { value: 'loud', label: 'Loud' },
        ],
        preferences.sound,
        (sound) => ({ sound }),
      ),
      onOff('Captions: show the words of a voice, and name sounds', preferences.captions, (captions) => ({
        captions,
      })),
      onOff(
        'Background in labs: show the room around the things',
        preferences.background,
        (background) => ({
          background,
        }),
      ),
      onOff('Less movement', preferences.reducedMotion, (reducedMotion) => ({ reducedMotion })),
      onOff('Flat view, without 3D', preferences.flatView, (flatView) => ({ flatView })),
      pick(
        'Where to do book work',
        [
          { value: 'private', label: 'My own space' },
          { value: 'shared', label: 'Classroom' },
        ],
        preferences.space,
        (space) => ({ space }),
      ),
      el('small', {}, 'Classmates in the classroom are computer characters. No one can see you.'),
      el('a', { class: 'button plain', href: hrefTo({ name: 'settings', id: 'data' }) }, 'My data'),
      offline,
      states,
      el('a', { class: 'button quiet', href: hrefTo({ name: 'home' }) }, 'Switch learner'),
      about,
      status,
    ],
    back,
  }
}
