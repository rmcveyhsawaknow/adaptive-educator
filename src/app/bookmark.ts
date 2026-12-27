// Remembers where the learner stopped in an activity. With a learner it is saved on the device and goes into
// the progress file. Without one it lasts as long as the tab.
import type { EventPlace } from '../engine/events.ts'
import type { AppContext } from './screen.ts'
import type { Bookmark } from './storage/schema.ts'
import { toast } from '../ui'

type State<K extends Bookmark['state']['kind']> = Extract<Bookmark['state'], { kind: K }>

const tabKey = (place: EventPlace) => `bookmark/${place.course ?? ''}/${place.type}/${place.activity}`

export async function readBookmark<K extends Bookmark['state']['kind']>(
  { store, learner }: AppContext,
  place: EventPlace,
  kind: K,
): Promise<State<K> | undefined> {
  let state: Bookmark['state'] | undefined
  if (learner) {
    const all = await store.bookmarks(learner.profile.id)
    state = all.find(
      ({ course, type, activity }) =>
        course === place.course && type === place.type && activity === place.activity,
    )?.state
  } else {
    try {
      state = JSON.parse(sessionStorage.getItem(tabKey(place)) ?? 'null') ?? undefined
    } catch {
      // Blocked or damaged. The activity starts from the beginning.
    }
  }
  return state?.kind === kind ? (state as State<K>) : undefined
}

/**
 * Returns a function that saves the state, or forgets the activity when it is called with nothing. Only its
 * first call makes a bookmark, so an activity that was finished in another tab stays finished.
 */
export function bookmarkSaver({ store, learner }: AppContext, place: EventPlace) {
  let warned = false
  let made = false
  return (state?: Bookmark['state']): void => {
    if (learner) {
      const { id } = learner.profile
      const saved = state
        ? store.setBookmark(id, { ...place, time: Date.now(), state }, { onlyIfOpen: made })
        : store.removeBookmark(id, place)
      made ||= !!state
      saved.catch((error: unknown) => {
        console.error(error)
        if (!warned) toast('Your place could not be saved. If you leave now, you start again.')
        warned = true
      })
      return
    }
    try {
      if (state) sessionStorage.setItem(tabKey(place), JSON.stringify(state))
      else sessionStorage.removeItem(tabKey(place))
    } catch {
      // Without storage the activity still works. It only starts again after a reload.
    }
  }
}
