// The screens of an assessment: start, questions, blanks, result and review (docs/design/flows.md, 10).
import type { Item } from '../../schema/content.ts'
import { h } from '../dom.ts'
import { inlineMarkdown, markdown } from '../text/markdown.ts'
import { createItemView, type ItemViewOptions } from './item-view.ts'
import type { AssessmentResult, AssessmentSession, ItemResult } from './session.ts'

export interface AssessmentViewOptions extends Pick<ItemViewOptions, 'media' | 'renderTask'> {
  session: AssessmentSession
  /** Called after every change with the session, so the answers so far can be saved. */
  onProgress?: () => void
  onFinish?: (result: AssessmentResult) => void
  /** The learner is done with the result, or chose to stop. */
  onExit: () => void
  /** Reads a text aloud. Left out where no voice on the device can (docs/privacy.md, P5). */
  speak?: (item: Item) => void
}

export interface AssessmentView {
  element: HTMLElement
  /** Call when the learner leaves the page. */
  destroy(): void
}

export function createAssessmentView(options: AssessmentViewOptions): AssessmentView {
  const { session, media, renderTask, onProgress, onFinish, onExit, speak } = options
  const { assessment } = session
  const element = h('section', { class: 'assessment', 'aria-label': assessment.title })

  /** Shows a screen and moves the focus to its title, so a screen reader starts there. */
  const show = (title: HTMLElement, ...content: (Node | string | null | undefined | false)[]) => {
    title.tabIndex = -1
    element.replaceChildren(title, ...content.filter((node): node is Node => node instanceof Node))
    title.focus()
  }
  const button = (label: string, onclick: () => void, main = false) =>
    h('button', { type: 'button', class: main ? 'button button-main' : 'button', onclick }, label)
  const actions = (...buttons: (Node | false | undefined)[]) =>
    h('div', { class: 'assessment-actions' }, buttons)

  const start = () => {
    const { resumed } = session
    const count =
      session.total === undefined ? 'A short check that adapts to you.' : `${session.total} questions.`
    show(
      h('h2', {}, assessment.title),
      h('div', {}, markdown(assessment.summary)),
      h(
        'p',
        {},
        resumed ? 'Your answers so far are saved.' : `${count} No timer. You can stop and carry on later.`,
      ),
      actions(
        button(
          resumed ? `Carry on at question ${session.position + 1}` : 'Start',
          () => (session.begin(), question()),
          true,
        ),
        button('Not now', onExit),
      ),
    )
  }

  const question = () => {
    const { current: item, position, total } = session
    const number = `Question ${position + 1}${total === undefined ? '' : ` of ${total}`}`
    const next = button(session.isLast ? 'Finish' : 'Next', () => goOn(view.response()), true)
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
    // An order counts as answered once it is shown.
    if (view.response() && !session.answer.response && !session.answer.notLearned)
      session.respond(view.response())

    const hints = h('ul', { class: 'assessment-hints', role: 'status' })
    const drawHints = () =>
      hints.replaceChildren(
        ...(item.hints ?? [])
          .slice(0, session.answer.hints)
          .map((hint) => h('li', {}, inlineMarkdown(hint.text))),
      )
    const hintButton =
      item.hints &&
      item.hints.length > session.answer.hints &&
      button('Hint', () => {
        session.takeHint()
        drawHints()
        if (session.answer.hints >= item.hints!.length) {
          next.focus()
          hintButton && hintButton.remove()
        }
        onProgress?.()
      })
    drawHints()
    allowNext()
    show(
      h('h2', { class: 'assessment-count' }, number),
      speak &&
        button('Read aloud', () => {
          session.markReadAloud()
          speak(item)
        }),
      view.element,
      hints,
      actions(
        session.canGoBack && button('Back', () => (session.goTo(position - 1), question(), onProgress?.())),
        hintButton,
        next,
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'button-link',
          onclick() {
            session.sayNotLearned()
            goOn(undefined)
          },
        },
        'I have not learned this yet',
      ),
    )
  }

  const goOn = (response: ReturnType<ReturnType<typeof createItemView>['response']>) => {
    if (response) session.respond(response)
    if (session.isLast) {
      onProgress?.()
      if (session.blanks.length > 0) blanks()
      else finish(session.handIn())
      return
    }
    session.next()
    onProgress?.()
    if (session.result) finish(session.result)
    else question()
  }

  const blanks = () => {
    const [first, ...more] = session.blanks
    show(
      h('h2', {}, more.length > 0 ? `${more.length + 1} questions are blank` : '1 question is blank'),
      h('p', {}, 'A blank counts as not yet, the same as a wrong answer.'),
      actions(
        button(`Go to question ${first + 1}`, () => (session.goTo(first), question()), true),
        button('Hand in anyway', () => finish(session.handIn())),
      ),
    )
  }

  const finish = (result: AssessmentResult) => {
    onFinish?.(result)
    showResult(result)
  }

  const showResult = (result: AssessmentResult) => {
    const points = (value: number) => `${Math.round(value * 10) / 10}`
    show(
      h('h2', {}, result.passed ? 'You can do this' : 'Not there yet'),
      // An adaptive check picks harder items for stronger learners, so its share says nothing by itself.
      session.total !== undefined &&
        h('p', {}, `${points(result.earned)} of ${points(result.possible)} points`),
      actions(
        button('Continue', onExit, true),
        button('Look over my answers', () => review(result)),
      ),
    )
  }

  const review = (result: AssessmentResult) => {
    show(
      h('h2', {}, 'Your answers'),
      h('ol', { class: 'assessment-review' }, result.items.map(reviewItem)),
      actions(button('Back to the result', () => showResult(result), true)),
    )
  }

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
    return h(
      'li',
      {},
      h('p', { class: 'assessment-verdict' }, verdict),
      createItemView({ item, seed: session.seed, media, response: answer.response, review: true }).element,
      h('div', { class: 'assessment-explanation' }, markdown(item.explanation)),
    )
  }

  // The time a learner spends in another tab says nothing about their pace.
  const onVisibility = () => {
    if (document.hidden) session.pause()
    else session.resume()
  }
  document.addEventListener('visibilitychange', onVisibility)
  start()
  return {
    element,
    destroy() {
      document.removeEventListener('visibilitychange', onVisibility)
      session.leave()
    },
  }
}
