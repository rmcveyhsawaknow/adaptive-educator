import { button, card, el, note, openDialog, toast } from '../../ui'
import { hrefTo, type Route } from '../router.ts'
import type { ShowScreen } from '../screen.ts'
import { ProgressFileError, readProgressFile, type ProgressFileProblem } from '../storage/progress-file.ts'
import type { Learner, Profile, ProgressFile } from '../storage/schema.ts'
import { GRADE_BANDS } from './grade-bands.ts'

const PROBLEMS: Record<ProgressFileProblem, string> = {
  'not-a-progress-file': 'That file is not an Adaptive Educator progress file. Nothing was changed.',
  damaged: 'That progress file is damaged, so it cannot be opened. Nothing was changed.',
  'newer-version':
    'That file comes from a newer version of the app. Reload this page to update it, then open the file again. Nothing was changed.',
}

const lastWork = ({ events }: Pick<Learner, 'events'>) =>
  events.reduce((latest, { time }) => Math.max(latest, time), 0)

/** Shows who is in a progress file before anything is saved (docs/design/flows.md, 1). */
export const openFile: ShowScreen = ({ store, go, useLearner }) => {
  const home: Route = { name: 'home' }
  const input = el('input', { type: 'file', accept: '.json,application/json', hidden: true })
  const result = el('div', { class: 'file-result', role: 'status' })
  const choose = button('Choose a file', { kind: 'main', onPress: () => input.click() })
  const actions = el('div', { class: 'file-actions' })

  const show = (message: Node[], buttons: Node[] = [choose]) => {
    result.replaceChildren(...message)
    actions.replaceChildren(...buttons)
  }

  let busy = false
  let closed = false
  /** False from the moment the address changes, which is before the next screen has loaded. */
  const stillHere = () => !closed && location.hash === hrefTo({ name: 'home', id: 'file' })

  const add = async (file: ProgressFile, replace: boolean) => {
    if (busy) return // a second press must not add the learner again
    busy = true
    let learners: Profile[]
    try {
      learners = await store.importProgress(file, { replace })
    } catch (error) {
      console.error(error)
      show([note('stop', 'The file could not be saved on this device. Nothing was changed. Try again.')])
      choose.focus()
      return
    } finally {
      busy = false
    }
    toast(`${learners.map(({ nickname }) => nickname).join(', ')} can go on learning here.`)
    // Someone who went on to another page stays there, as the learner they were.
    if (!stillHere()) return
    if (learners.length > 1) return go(home)
    try {
      await useLearner(learners[0].id)
      go({ name: 'plan' })
    } catch (error) {
      console.error(error)
      go(home) // the learner is in the list there
    }
  }

  const preview = async (file: ProgressFile) => {
    const { learners } = file
    const here = new Set((await store.listProfiles()).map(({ id }) => id))
    const known = learners.filter(({ profile }) => here.has(profile.id))
    const names = known.map(({ profile }) => profile.nickname).join(', ')
    const saved = new Date(file.exported).toLocaleDateString(undefined, { dateStyle: 'long' })
    const notes = await Promise.all(
      known.map(async (learner) => {
        const { id, nickname } = learner.profile
        const difference = lastWork(learner) - lastWork({ events: await store.events(id) })
        const newer =
          difference > 0
            ? 'The file has newer work.'
            : difference < 0
              ? 'This device has newer work.'
              : 'Both end with the same work.'
        return note('info', `${nickname} is already on this device. ${newer}`)
      }),
    )
    const askToReplace = () =>
      openDialog({
        title: `Replace ${names}?`,
        content: [
          el(
            'p',
            {},
            'What is on this device now is erased, and the file takes its place. It cannot be undone.',
          ),
        ],
        actions: [
          { label: 'Cancel', kind: 'main' },
          { label: 'Replace', onPress: () => void add(file, true) },
        ],
      })
    show(
      [
        ...learners.map(({ profile }) =>
          card(
            el('b', {}, profile.nickname),
            el('p', {}, `${GRADE_BANDS[profile.ageBand]}. Saved ${saved}.`),
          ),
        ),
        ...notes,
      ],
      [
        ...(known.length > 0
          ? [
              button('Keep both', { kind: 'main', onPress: () => void add(file, false) }),
              button('Replace the one on this device', { onPress: askToReplace }),
            ]
          : [button('Add to this device', { kind: 'main', onPress: () => void add(file, false) })]),
        button('Choose another file', { kind: 'quiet', onPress: () => input.click() }),
      ],
    )
    actions.querySelector('button')!.focus()
  }

  input.addEventListener('change', async () => {
    const [chosen] = input.files ?? []
    if (!chosen) return
    try {
      const text = await chosen.text()
      input.value = '' // so the same file can be chosen again
      const file = readProgressFile(text)
      if (!busy) await preview(file)
    } catch (error) {
      input.value = ''
      if (!(error instanceof ProgressFileError)) console.error(error)
      show([
        note(
          'stop',
          error instanceof ProgressFileError
            ? PROBLEMS[error.problem]
            : 'That file could not be read. Nothing was changed. Try again.',
        ),
      ])
      choose.focus()
    }
  })

  actions.append(choose)
  return {
    title: 'Open a progress file',
    content: [
      el(
        'p',
        {},
        'Choose a file you saved from My data. You can see who is in it before anything is added.',
      ),
      input,
      result,
      actions,
    ],
    back: home,
    destroy: () => (closed = true),
  }
}
