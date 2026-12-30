// Offers to read a question aloud to a learner who may not be able to read it (docs/adaptive/model.md, sections 2
// and 11). What the learner can do with their hands would otherwise look smaller than it is.
import { button, el, toast } from '../ui'
import './reading-offer.css'
import type { AppContext } from './screen.ts'

export interface ReadingOffer {
  /** Whether the text of a question about these skills may be in the way. */
  fits: (skills: readonly string[]) => boolean
  /** The learner wants to hear everything from now on. */
  always: () => void
}

/** Keeps "always" as the setting of the learner. */
export function readingOffer(
  { learner, store, reloadLearner }: AppContext,
  fits: ReadingOffer['fits'] | undefined,
): ReadingOffer | undefined {
  // Someone who turned reading aloud off has answered already.
  if (!learner || !fits || learner.preferences.narration !== null) return undefined
  return {
    fits,
    always() {
      store
        .setPreferences(learner.profile.id, { narration: true })
        .then(reloadLearner)
        .then(() => toast('Questions are read to you from now on. You can change this in Settings.'))
        .catch((error: unknown) => {
          console.error(error)
          toast('This choice could not be saved, so it lasts until you leave.')
        })
    },
  }
}

/** The question to the learner. It says nothing about how well they read. */
export function offerElement({
  once,
  always,
  never,
}: Record<'once' | 'always' | 'never', () => void>): HTMLElement {
  const answer = (then: () => void) => () => {
    element.remove()
    then()
  }
  const element = el(
    'div',
    { class: 'reading-offer', role: 'group', 'aria-label': 'Reading aloud' },
    el('p', {}, 'Would you like to hear this question?'),
    button('Yes', { onPress: answer(once) }),
    button('Always', { onPress: answer(always) }),
    button('No', { kind: 'quiet', onPress: answer(never) }),
  )
  return element
}
