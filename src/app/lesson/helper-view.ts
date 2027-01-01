// A task that a person beside the learner checks: what to do, the list for the helper, and the result
// (docs/design/flows.md, 8). Only the ticks are kept (docs/privacy.md, P3, P4 and P7).
import { button, choices, el, note, type Child } from '../../ui'
import { markdown } from '../text/markdown.ts'
import { speakable, speakableLine } from '../text/speakable.ts'
import type { HelperStep, LessonSession, LookFor } from './session.ts'

/** Who may help, in words for the age. Children never ask a stranger. */
export function whoHelps({ grownUp }: Pick<HelperStep, 'grownUp'>, band?: string): string {
  const adult = band === 'adult' || band === 'college-career'
  if (grownUp === 'home')
    return adult
      ? 'Ask an adult at home. This task is for nobody else.'
      : 'Ask a grown-up who takes care of you at home. This task is for nobody else.'
  if (band === 'k-2') return 'Ask a grown-up you know well, like someone at home or your teacher.'
  if (adult)
    return grownUp
      ? 'Ask an adult you know, such as a friend, a teacher or someone at work.'
      : 'Ask someone you know, such as a friend, a teacher or someone at work.'
  return grownUp
    ? 'Ask a grown-up you know well, such as someone at home or a teacher.'
    : 'Ask a grown-up you know well, a teacher or someone in your class.'
}

const timeFor = ({ minutes }: HelperStep) =>
  `This takes about ${minutes} minute${minutes === 1 ? '' : 's'}.`
const thingsFor = ({ things }: HelperStep) => things && `You need: ${things.join(', ')}.`
const laterFor = ({ optional }: HelperStep) =>
  optional
    ? 'No helper now? Keep it for later. Your family may say no to this task. Then leave it out, and the lesson is finished without it.'
    : 'No helper now? Keep it for later. This lesson is finished when a helper has checked it.'

/** The learner's part, to be read aloud. */
export const helperWords = (step: HelperStep, band?: string): string =>
  [speakable(step.body), timeFor(step), thingsFor(step), whoHelps(step, band), laterFor(step)]
    .filter((line) => line !== undefined)
    .map((line, i) => (i ? speakableLine(line) : line))
    .join(' ')

export interface HelperViewOptions {
  step: HelperStep
  session: LessonSession
  band?: string
  titleOf: (step: string) => string
  /** Opens an earlier step of the lesson. */
  goTo: (step: string) => void
  onChange: () => void
  /** The helper has seen enough, so the lesson is done. */
  onDone: (line: string) => void
  /** The family says no, so the lesson is done without the task. */
  onLeaveOut: (line: string) => void
  /** Says what is new on the page, when the learner has things read aloud. */
  say: (line: string) => void
  onExit: () => void
}

export function helperView(options: HelperViewOptions): { element: HTMLElement; words: () => string } {
  const { step, session, band, titleOf, goTo, onChange, onDone, onLeaveOut, say, onExit } = options
  const { lookFor, enough = lookFor.length } = step
  const element = el('div', { class: 'lesson-helper' })
  let words = ''
  const actions = (...buttons: Child[]) => el('div', { class: 'lesson-actions' }, ...buttons)
  const later = () => [
    button('Keep it for later', { onPress: onExit }),
    step.optional &&
      button('Leave it out', {
        onPress() {
          session.leaveOut()
          onChange()
          onLeaveOut(
            'You left this task out, and that is fine. Open the lesson again if you want to do it later.',
          )
        },
      }),
  ]

  const show = (said: string, focus: HTMLElement | undefined, ...children: Child[]) => {
    words = said
    element.replaceChildren(...children.filter((child) => child instanceof Node))
    // The first page is read with the step.
    if (!focus) return
    focus.focus()
    say(said)
  }

  const task = (moved = false) => {
    const head = moved ? el('h3', { tabindex: -1 }, 'What to do') : undefined
    const things = thingsFor(step)
    show(
      helperWords(step, band),
      head,
      head,
      ...markdown(step.body),
      el('p', {}, timeFor(step), things && ` ${things}`),
      el('p', {}, el('b', {}, whoHelps(step, band))),
      actions(button('My helper is here', { kind: 'main', onPress: list }), ...later()),
      el('small', {}, laterFor(step)),
    )
  }

  const list = () => {
    const head = el('h3', { tabindex: -1 }, 'For the helper')
    const lines = [
      'Watch, listen or read. Tick only what you saw or heard yourself. An honest gap helps more than a kind tick.',
      enough === lookFor.length
        ? 'The task is done when you saw or heard all of them.'
        : `The task is done with ${enough} of ${lookFor.length}${lookFor.some(({ must }) => must) ? ', if those marked “needed” are among them' : ''}.`,
      'Only the ticks are saved, on this device.',
    ]
    const nameOf = ({ text, must }: LookFor) =>
      must && enough < lookFor.length ? `${text} (needed)` : text
    const through = button('That is all I saw', { kind: 'main', onPress: check })
    through.disabled = !session.helper?.seen.length
    show(
      ['For the helper.', ...lines, ...lookFor.map((one) => speakableLine(nameOf(one)))].join(' '),
      head,
      head,
      ...lines.map((line) => el('p', {}, line)),
      choices(
        'What did you see or hear?',
        lookFor.map((one) => ({ value: one.id, label: nameOf(one) })),
        {
          several: true,
          columns: 1,
          chosen: session.helper?.seen,
          onChange(seen) {
            session.tick(seen)
            through.disabled = !seen.length
            onChange()
          },
        },
      ),
      actions(button('Read the task again', { onPress: () => task(true) }), through),
    )
  }

  const check = () => {
    const result = session.checkHelper()
    if (!result) return
    onChange()
    if (result.done)
      onDone(`Done. Your helper saw ${lookFor.length - result.missing.length} of ${lookFor.length}.`)
    else again(result.missing)
  }

  const again = (missing: readonly LookFor[]) => {
    const count = lookFor.length - missing.length
    const line = `Not yet. Your helper saw ${count} of ${lookFor.length}. Look at what is missing, and then show it again.`
    const head = note('info', line)
    head.tabIndex = -1
    show(
      [line, ...missing.map(({ text }) => speakableLine(text))].join(' '),
      head,
      head,
      el(
        'ul',
        { class: 'lesson-missing' },
        ...missing.map(({ text, back }) =>
          el(
            'li',
            {},
            el('span', {}, text),
            button(`See again: ${titleOf(back)}`, { onPress: () => goTo(back) }),
          ),
        ),
      ),
      actions(
        button('Show it again', {
          kind: 'main',
          onPress() {
            task(true)
          },
        }),
        ...later(),
      ),
    )
  }

  task()
  return { element, words: () => words }
}
