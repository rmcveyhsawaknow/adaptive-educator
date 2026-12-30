// The screens of an assessment: start, questions, blanks, result and review (docs/design/flows.md, 10).
import type { Item } from '../../schema/content.ts'
import { button, el, loading, note, progress, type Child } from '../../ui'
import type { Narrator } from '../narrator.ts'
import { offerElement, type ReadingOffer } from '../reading-offer.ts'
import { aloudOf, givesPrompt, itemWords, type Aloud } from '../text/item-words.ts'
import { inlineMarkdown, markdown } from '../text/markdown.ts'
import { speakable } from '../text/speakable.ts'
import { createItemView, type ItemView, type ItemViewOptions } from './item-view.ts'
import type { AssessmentResult, AssessmentSession, ItemResult } from './session.ts'

export interface ResultScreen {
  title: string
  body: Child[]
  /** Read aloud when `narrate` is on. */
  words?: string
  /** Other places to go, beside the main button. */
  actions?: Child[]
}

export interface AssessmentViewOptions extends Pick<ItemViewOptions, 'media' | 'renderTask'> {
  session: AssessmentSession
  /** Called with each question, and with undefined when there is none on screen. */
  onQuestion?: (question: { item: Item; title: string } | undefined) => void
  /** Called after every change, also when the assessment ends, so `session.snapshot()` can be saved. */
  onProgress?: () => void
  onFinish?: (result: AssessmentResult) => void
  /** The learner is done with the result, or chose to stop. */
  onExit: () => void
  /** Reads questions aloud. Without one, or a recording, there is no listen button. */
  narrator?: Narrator
  /** Reads each question by itself. Asked before every question. */
  narrate?: () => boolean
  /** Asks whether to read a question aloud, when its text may be in the way. */
  readingOffer?: ReadingOffer
  /** Whether someone beside the learner reads what may be heard. Asked before every question. */
  hasReader?: () => boolean
  /** How much of an item may be heard. */
  aloud?: (item: Item) => Aloud
  /** Shown above the start button. */
  intro?: Child[]
  /** Whether to offer a break after this many answers. With it, there is also a pause button. */
  offerBreak?: (answered: number) => boolean
  words?: Partial<typeof WORDS>
  /** Replaces the words of the result. Placement shows what the learner can do and how sure it is (#21). */
  renderResult?: (result: AssessmentResult) => ResultScreen | Promise<ResultScreen>
  /** Whether the learner can look over the answers at the end. Not when the same questions may come again. */
  review?: boolean
}

export interface AssessmentView {
  element: HTMLElement
  /** Moves the focus to the title. Call it once the element is on the page. */
  focus(): void
  /** Call when the learner leaves the page. */
  destroy(): void
}

const WORDS = { notLearned: 'I have not learned this yet', done: 'Continue' }

/** After this many the connection is the likely cause, and other questions would fail too. */
const MOST_FAILURES = 3

const points = (value: number) => `${Math.round(value * 10) / 10}`

function defaultResult(result: AssessmentResult): ResultScreen {
  const { passed, earned, possible } = result
  // An adaptive check aims for a mix of right and wrong answers, so its share says nothing by itself.
  if (passed === undefined)
    return { title: 'All done', body: [el('p', {}, 'Your plan now fits you better.')] }
  return {
    title: passed ? 'You can do this' : 'Not there yet',
    body: [el('p', {}, `${points(earned)} of ${points(possible)} points`)],
    words: `${passed ? 'You can do this.' : 'Not there yet.'} ${points(earned)} of ${points(possible)} points.`,
  }
}

/** Says which critical steps are missing and which dangers decided, whatever else the result says. */
export function withCritical(
  { critical = [], dangers = [] }: Pick<AssessmentResult, 'critical' | 'dangers'>,
  screen: ResultScreen,
): ResultScreen {
  const reasons = [
    {
      lead:
        dangers.length > 1
          ? 'You did not pass because of these dangers:'
          : 'You did not pass because of this danger:',
      entries: dangers.map(({ name }) => name),
    },
    {
      lead:
        critical.length > 1
          ? 'You need these steps to pass. They were missing or not safe:'
          : 'You need this step to pass. It was missing or not safe:',
      entries: critical.map(({ instruction }) => instruction),
    },
  ].filter(({ entries }) => entries.length)
  if (!reasons.length) return screen
  const words = reasons.flatMap(({ lead, entries }) => [lead, ...entries.map(speakable)])
  return {
    ...screen,
    ...(screen.words && { words: [screen.words, ...words].join(' ') }),
    body: [
      ...screen.body,
      ...reasons.map(({ lead, entries }) =>
        note('info', lead, el('ul', {}, ...entries.map((one) => el('li', {}, ...inlineMarkdown(one))))),
      ),
    ],
  }
}

export function createAssessmentView(options: AssessmentViewOptions): AssessmentView {
  const { session, media, renderTask, onQuestion, onProgress, onFinish, onExit, narrator } = options
  const { assessment } = session
  const {
    aloud = aloudOf,
    readingOffer,
    hasReader = () => false,
    offerBreak,
    review: canReview = true,
  } = options
  const wording = { ...WORDS, ...options.words }
  const element = el('section', { class: 'assessment', 'aria-label': assessment.title })
  let title: HTMLElement
  let drawn: ItemView[] = []
  let listen: ReturnType<Narrator['button']> | undefined
  /** On a break, or at a question that could not be shown. The clock stands still. */
  let resting = false
  /** The learner answered the offer to read aloud, for this assessment. */
  let isOffered = false
  let isAlways = false
  const narrate = () => isAlways || !!options.narrate?.()
  let closed = false
  /** Questions in a row that could not be shown. */
  let failures = 0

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
    onQuestion?.(undefined)
  }
  const actions = (...buttons: Child[]) => el('div', { class: 'assessment-actions' }, ...buttons)

  const start = () => {
    const { resumed, position, total } = session
    const length = total === undefined ? 'A short check that adapts to you.' : `${total} questions.`
    const say = resumed
      ? 'Your answers so far are saved.'
      : `${length} No timer. You can stop and carry on later.`
    if (narrator?.can())
      listen = narrator.button(() => ({
        words: `${assessment.title}. ${speakable(assessment.summary)} ${say}`,
      }))
    show(
      assessment.title,
      listen?.element,
      ...markdown(assessment.summary),
      el('p', {}, say),
      ...(options.intro ?? []),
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
    if (resting) session.resume()
    resting = false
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
    // Without its picture a question may make no sense.
    if (total === undefined)
      view.element.addEventListener('error', () => view === drawn[0] && !session.result && broken(), true)

    const level = aloud(item)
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
        const hint = item.hints![session.answer.hints - 1]!
        if (narrate() && level !== 'none')
          narrator?.play({ words: `Here is a hint: ${speakable(hint.text)}` })
        onProgress?.()
      },
    })
    allowNext()
    const sound = item.narration && media(item.narration.src)
    let offer: HTMLElement | undefined
    let hear = () => {}
    const heard = () => {
      offer?.remove()
      if (!givesPrompt(level)) return
      session.markReadAloud()
      onProgress?.()
    }
    if (narrator?.can({ sound }) && level !== 'none') {
      const narration = () => {
        // A recording has only the prompt, so it is used where there are no hints to add.
        const hints = (item.hints ?? []).slice(0, session.answer.hints).map(({ text }) => speakable(text))
        return {
          words: [itemWords(item, session.seed), ...hints].join(' '),
          sound: hints.length || level === 'direction' ? undefined : sound,
          recorded: speakable(item.prompt),
        }
      }
      listen = narrator.button(narration, heard)
      hear = () => narrator.play(narration(), heard)
      if (narrate()) narrator.playByItself(narration(), heard)
    }
    if (hasReader() && givesPrompt(level)) session.markReadAloud()
    if (
      readingOffer &&
      !(isOffered || narrate() || hasReader() || session.answer.readAloud) &&
      givesPrompt(level) &&
      narrator?.can({ sound }) &&
      readingOffer.fits(item.skills)
    ) {
      const then = (go: () => void) => () => {
        element.querySelector('h2')?.focus()
        go()
      }
      offer = offerElement({
        once: then(hear),
        always: then(() => {
          isAlways = true
          readingOffer.always()
          hear()
        }),
        never: then(() => (isOffered = true)),
      })
    }
    const { delivery } = assessment
    const title = `Question ${position + 1}${total === undefined ? '' : ` of ${total}`}`
    onQuestion?.({ item, title })
    show(
      title,
      delivery.mode === 'adaptive' &&
        progress('How far you are', position / delivery.maxItems, {
          text: `${delivery.maxItems} questions at most`,
        }),
      narrate() && !givesPrompt(level) && narrator?.can() && el('p', {}, 'Read this one by yourself.'),
      listen?.element,
      offer,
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
      button(wording.notLearned, {
        kind: 'quiet',
        onPress() {
          session.sayNotLearned()
          goOn()
        },
      }),
      offerBreak && button('Pause', { kind: 'quiet', icon: 'pause', onPress: rest }),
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
    failures = 0
    if (session.result) finish(session.result)
    else {
      if (offerBreak?.(session.position)) rest()
      else question()
      onProgress?.()
    }
  }

  const stop = (title: string, text: string, onward?: Child) => {
    clear()
    resting = true
    session.pause()
    show(
      title,
      el('p', {}, text),
      actions(button('Finish later', { kind: onward ? undefined : 'main', onPress: onExit }), onward),
    )
    if (narrate()) narrator?.play({ words: `${title} ${text}` })
  }

  const rest = () =>
    stop(
      'Nice focus. Take a breath.',
      'Your answers are saved.',
      button('Keep going', { kind: 'main', onPress: question }),
    )

  const broken = () => {
    if (++failures >= MOST_FAILURES)
      return stop(
        'The pictures do not load.',
        'Your answers are saved. Carry on when you are online again.',
      )
    stop(
      'That question did not load.',
      'We skipped it. It does not count.',
      button('Next question', {
        kind: 'main',
        onPress() {
          session.replace()
          if (session.result) finish(session.result)
          else {
            question()
            onProgress?.()
          }
        },
      }),
    )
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
    void showResult(result)
  }

  const showResult = async (result: AssessmentResult) => {
    const made = (options.renderResult ?? defaultResult)(result)
    if (made instanceof Promise) show('One moment', loading('Looking at your answers…'))
    const {
      title,
      body,
      words,
      actions: more = [],
    } = await Promise.resolve(made)
      .then((screen) => withCritical(result, screen))
      .catch((error: unknown): ResultScreen => {
        console.error(error)
        return {
          title: 'All done',
          body: [el('p', {}, 'We could not show your result. Your answers are saved.')],
        }
      })
    if (closed) return
    if (words && narrate()) narrator?.play({ words })
    show(
      title,
      ...body,
      actions(
        canReview && button('Look over my answers', { onPress: () => review(result) }),
        ...more,
        button(wording.done, { kind: 'main', onPress: onExit }),
      ),
    )
  }

  const review = (result: AssessmentResult) =>
    show(
      'Your answers',
      el('ol', { class: 'assessment-review' }, ...result.items.map(reviewItem)),
      actions(button('Back to the result', { kind: 'main', onPress: () => void showResult(result) })),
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
    if (!document.hidden) return resting ? undefined : session.resume()
    narrator?.stop()
    session.pause()
  }
  document.addEventListener('visibilitychange', onVisibility)
  start()
  return {
    element,
    focus: () => title.focus(),
    destroy() {
      closed = true
      document.removeEventListener('visibilitychange', onVisibility)
      clear()
      if (session.open) onProgress?.() // keeps the time since the last answer
      session.leave()
    },
  }
}
