// The screens of an assessment: start, questions, blanks, result and review (docs/design/flows.md, 10).
import { button, el, type Child } from '../../ui'
import type { Narrator } from '../narrator.ts'
import { itemWords } from '../text/item-words.ts'
import { inlineMarkdown, markdown } from '../text/markdown.ts'
import { speakable } from '../text/speakable.ts'
import { createItemView, type ItemView, type ItemViewOptions } from './item-view.ts'
import type { AssessmentResult, AssessmentSession, ItemResult } from './session.ts'

export interface AssessmentViewOptions extends Pick<ItemViewOptions, 'media' | 'renderTask'> {
  session: AssessmentSession
  /** Called after every change, also when the assessment ends, so `session.snapshot()` can be saved. */
  onProgress?: () => void
  onFinish?: (result: AssessmentResult) => void
  /** The learner is done with the result, or chose to stop. */
  onExit: () => void
  /** Reads questions aloud. Without one, or a recording, there is no listen button. */
  narrator?: Narrator
  /** Replaces the words of the result. Placement shows what the learner can do and how sure it is (#21). */
  renderResult?: (result: AssessmentResult) => { title: string; body: Child[] }
}

export interface AssessmentView {
  element: HTMLElement
  /** Moves the focus to the title. Call it once the element is on the page. */
  focus(): void
  /** Call when the learner leaves the page. */
  destroy(): void
}

const points = (value: number) => `${Math.round(value * 10) / 10}`

function defaultResult(result: AssessmentResult): { title: string; body: Child[] } {
  const { passed, earned, possible } = result
  // An adaptive check aims for a mix of right and wrong answers, so its share says nothing by itself.
  if (passed === undefined)
    return { title: 'All done', body: [el('p', {}, 'Your plan now fits you better.')] }
  return {
    title: passed ? 'You can do this' : 'Not there yet',
    body: [el('p', {}, `${points(earned)} of ${points(possible)} points`)],
  }
}

export function createAssessmentView(options: AssessmentViewOptions): AssessmentView {
  const { session, media, renderTask, onProgress, onFinish, onExit, narrator } = options
  const { assessment } = session
  const element = el('section', { class: 'assessment', 'aria-label': assessment.title })
  let title: HTMLElement
  let drawn: ItemView[] = []
  let listen: ReturnType<Narrator['button']> | undefined

  /** Shows a screen and moves the focus to its title, so a screen reader starts there. */
  const show = (text: string, ...content: Child[]) => {
    title = el('h2', { tabindex: -1 }, text)
    element.replaceChildren()
    element.append(title, ...content.filter((node): node is Node => node instanceof Node))
    element.scrollIntoView({ block: 'start' }) // the last screen may have been scrolled down
    title.focus()
  }
  const clear = () => {
    narrator?.stop()
    listen?.release()
    listen = undefined
    for (const view of drawn) view.destroy()
    drawn = []
  }
  const actions = (...buttons: Child[]) => el('div', { class: 'assessment-actions' }, ...buttons)

  const start = () => {
    const { resumed, position, total } = session
    const length = total === undefined ? 'A short check that adapts to you.' : `${total} questions.`
    show(
      assessment.title,
      ...markdown(assessment.summary),
      el(
        'p',
        {},
        resumed ? 'Your answers so far are saved.' : `${length} No timer. You can stop and carry on later.`,
      ),
      actions(
        button('Not now', { onPress: onExit }),
        button(resumed ? `Carry on at question ${position + 1}` : 'Start', {
          kind: 'main',
          onPress() {
            session.begin()
            question()
          },
        }),
      ),
    )
  }

  const question = () => {
    clear()
    const { current: item, position, total } = session
    const next = button(session.isLast ? 'Finish' : 'Next', { kind: 'main', onPress: goOn })
    const allowNext = () => {
      next.disabled = !session.canGoOn
    }
    const view = createItemView({
      item,
      seed: session.seed,
      media,
      response: session.answer.response,
      renderTask,
      onChange(response) {
        session.respond(response)
        allowNext()
        onProgress?.()
      },
    })
    drawn = [view]

    const opened = () =>
      (item.hints ?? [])
        .slice(0, session.answer.hints)
        .map((hint) => el('li', { tabindex: -1 }, ...inlineMarkdown(hint.text)))
    const hints = el('ul', { class: 'assessment-hints' }, ...opened())
    const hintButton = button('Hint', {
      icon: 'help',
      onPress() {
        session.takeHint()
        hints.replaceChildren(...opened())
        // The focus goes to the new hint, which also reads it out.
        ;(hints.lastElementChild as HTMLElement).focus()
        hintButton.hidden = session.answer.hints >= item.hints!.length
        onProgress?.()
      },
    })
    allowNext()
    const sound = item.narration && media(item.narration.src)
    if (narrator?.can({ sound }))
      listen = narrator.button(
        () => {
          // A recording has only the prompt, so it is used where there are no hints to add.
          const hints = (item.hints ?? []).slice(0, session.answer.hints).map(({ text }) => speakable(text))
          return {
            words: [itemWords(item, session.seed), ...hints].join(' '),
            sound: hints.length ? undefined : sound,
          }
        },
        () => {
          session.markReadAloud()
          onProgress?.()
        },
      )
    show(
      `Question ${position + 1}${total === undefined ? '' : ` of ${total}`}`,
      listen?.element,
      view.element,
      hints,
      actions(
        session.canGoBack &&
          button('Back', {
            onPress() {
              session.goTo(position - 1)
              question()
              onProgress?.()
            },
          }),
        (item.hints?.length ?? 0) > session.answer.hints && hintButton,
        next,
      ),
      button('I have not learned this yet', {
        kind: 'quiet',
        onPress() {
          session.sayNotLearned()
          goOn()
        },
      }),
    )
  }

  const goOn = () => {
    if (session.isLast) {
      onProgress?.()
      if (session.blanks.length > 0) blanks()
      else handIn()
      return
    }
    session.next()
    if (session.result) finish(session.result)
    else {
      question()
      onProgress?.()
    }
  }

  const blanks = () => {
    clear()
    const [first, ...more] = session.blanks
    const unread = session.unread.map((position) => position + 1)
    show(
      more.length > 0 ? `${more.length + 1} questions are blank` : '1 question is blank',
      el('p', {}, 'A blank counts as not yet, the same as a wrong answer.'),
      unread.length > 0 &&
        el('p', {}, `The answer to question ${unread.join(' and ')} is not a number we can read.`),
      actions(
        button('Hand in anyway', { onPress: handIn }),
        button(`Go to question ${first + 1}`, {
          kind: 'main',
          onPress() {
            session.goTo(first)
            question()
          },
        }),
      ),
    )
  }

  const handIn = () => finish(session.handIn())

  const finish = (result: AssessmentResult) => {
    clear()
    onProgress?.()
    onFinish?.(result)
    showResult(result)
  }

  const showResult = (result: AssessmentResult) => {
    const { title, body } = (options.renderResult ?? defaultResult)(result)
    show(
      title,
      ...body,
      actions(
        button('Look over my answers', { onPress: () => review(result) }),
        button('Continue', { kind: 'main', onPress: onExit }),
      ),
    )
  }

  const review = (result: AssessmentResult) =>
    show(
      'Your answers',
      el('ol', { class: 'assessment-review' }, ...result.items.map(reviewItem)),
      actions(button('Back to the result', { kind: 'main', onPress: () => showResult(result) })),
    )

  const reviewItem = ({ item, answer, blank, score }: ItemResult) => {
    const verdict = answer.notLearned
      ? 'Not learned yet'
      : blank
        ? 'Left blank'
        : score >= 1 - 1e-9
          ? 'Right'
          : score > 0
            ? 'Partly right'
            : 'Not yet'
    return el(
      'li',
      {},
      el('h3', { class: 'assessment-verdict' }, verdict),
      createItemView({ item, seed: session.seed, media, response: answer.response, review: true }).element,
      ...markdown(item.explanation),
    )
  }

  // The time a learner spends in another tab says nothing about their pace.
  const onVisibility = () => {
    if (!document.hidden) return session.resume()
    narrator?.stop()
    session.pause()
  }
  document.addEventListener('visibilitychange', onVisibility)
  start()
  return {
    element,
    focus: () => title.focus(),
    destroy() {
      document.removeEventListener('visibilitychange', onVisibility)
      clear()
      if (session.open) onProgress?.() // keeps the time since the last answer
      session.leave()
    },
  }
}
