// The interest inventory: one statement at a time. Every one can be skipped (docs/adaptive/interests.md).
import { answerInventory } from '../../../engine/interests.ts'
import { INVENTORIES } from '../../../engine/inventory.ts'
import { resetInterests } from '../../../engine/learn.ts'
import type { EngineChanges, EngineState } from '../../../engine/records.ts'
import { button, el, progress } from '../../../ui'
import { Narrator } from '../../narrator.ts'
import type { AppContext, Learner, Screen } from '../../screen.ts'
import { findSpeaker } from '../../speech.ts'
import { bandOf } from '../dashboard/load.ts'
import { couldNotSave, pageOf } from './load.ts'

export async function likes({ store, saved, go }: AppContext, learner: Learner): Promise<Screen> {
  const inventory = INVENTORIES[bandOf(learner)]
  const { question, answers, statements } = inventory
  const ratings: Record<string, number> = {}
  let at = 0
  const narrator = new Narrator(await findSpeaker())
  const listen = narrator.can()
    ? narrator.button(() => ({ words: `${question} ${statements[at]!.text}.` }))
    : undefined

  const save = async (change: (state: EngineState) => EngineChanges) => {
    try {
      // A choice the learner made a moment ago is part of the record too.
      await saved()
      await store.changeEngine(learner.profile.id, change)
    } catch (error) {
      return couldNotSave(error)
    }
    go(pageOf(), { replace: true })
  }
  const finish = () =>
    // Stopping before the first answer changes nothing.
    Object.keys(ratings).length
      ? save(({ records }) => ({
          records: { interests: answerInventory(records.interests, inventory, ratings, Date.now()) },
        }))
      : go(pageOf(), { replace: true })
  const { interests: before } = await store.records(learner.profile.id)

  const statement = el('h2', { tabindex: -1 })
  const bar = el('div')
  const back = button('Back', { kind: 'quiet', onPress: () => move(-1) })
  const options = el('div', { class: 'like-answers' })
  const show = () => {
    const { id, text } = statements[at]!
    statement.textContent = text
    bar.replaceChildren(
      progress('Progress', at / statements.length, { text: `${at + 1} of ${statements.length}` }),
    )
    options.replaceChildren(
      ...answers.map(({ rating, label }) => {
        const option = button(label, {
          onPress: () => {
            ratings[id] = rating
            move(1)
          },
        })
        option.setAttribute('aria-pressed', String(ratings[id] === rating))
        return option
      }),
    )
    back.hidden = at === 0
  }
  const move = (step: number) => {
    narrator.stop()
    if (at + step >= statements.length) return void finish()
    at += step
    show()
    statement.focus()
  }
  show()
  return {
    title: 'What you like',
    content: [
      listen?.element,
      bar,
      el('p', {}, question),
      statement,
      options,
      button('Skip this one', {
        kind: 'quiet',
        onPress: () => {
          delete ratings[statements[at]!.id]
          move(1)
        },
      }),
      back,
      button('Stop here', { kind: 'quiet', onPress: () => void finish() }),
      before &&
        button('Forget what I like', {
          kind: 'quiet',
          onPress: () => void save(() => resetInterests(Date.now())),
        }),
      el('small', {}, 'There are no right answers. This stays on this device.'),
    ],
    tab: 'paths',
    back: pageOf(),
    destroy() {
      narrator.stop()
      listen?.release()
    },
  }
}
