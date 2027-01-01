// The screens of a lesson: its steps, quick checks with feedback, and the end (docs/design/flows.md, 8).
import { cuesAt, type Cue } from './cues.ts'
import type { LessonStep } from '../../schema/content.ts'
import { button, choices, el, note, progress, type Child } from '../../ui'
import { createItemView, type ItemView } from '../assessment/item-view.ts'
import { feedbackFor, isEmpty } from '../assessment/score.ts'
import { SPEEDS, type Narration, type Narrator } from '../narrator.ts'
import { boardMath, boardText } from '../text/board-text.ts'
import { aloudOf, givesPrompt, itemWords } from '../text/item-words.ts'
import { pictureElement } from '../picture.ts'
import { offerElement, type ReadingOffer } from '../reading-offer.ts'
import { inlineMarkdown, markdown } from '../text/markdown.ts'
import { mathElement } from '../text/math.ts'
import { speakable, speakableLine } from '../text/speakable.ts'
import './lesson.css'
import { helperView, helperWords } from './helper-view.ts'
import type { LessonSession } from './session.ts'
import { widgets } from './widgets/index.ts'

export interface LessonViewOptions {
  session: LessonSession
  /** Turns a media path from the content file into a URL. */
  media: (src: string) => string
  narrator: Narrator
  /** Read each step aloud when it opens. */
  narrate?: boolean
  /** Asks whether to read a check aloud, when its text may be in the way. */
  readingOffer?: ReadingOffer
  /** Finds a lesson that teaches one of the skills, the first if possible, for a learner who goes back a step. */
  findReview?: (
    skills: readonly string[],
  ) => Promise<{ skill: string; title: string; href: string } | undefined>
  /** What to do after the lesson. Without it the only way on is `onExit`. */
  nextUp?: { title: string; href: string } | false
  /** The words on the button that calls `onExit`. */
  exit?: string
  /** Who the learner is, by age or grades, to say who may be a helper. */
  band?: string
  /** Points at things in the room beside the lesson. The words of each step stand on their own without it. */
  onCue?: (cues: readonly Cue[]) => void
  /** Shows the open step on the board of the room, or nothing after the last one. The page has the same words. */
  onBoard?: (card: BoardCard | null) => void
  /** Called after every change, so `session.snapshot()` can be saved. */
  onProgress?: () => void
  onExit: () => void
}

/** Plain words, and the address of a picture. */
export interface BoardCard {
  title: string
  text: string
  image?: string
  alt?: string
}

export interface LessonView {
  element: HTMLElement
  /** Starts the clock and the narration. Call it once the element is on the page. */
  enter(): void
  /** Moves the focus to the title of the step. */
  focus(): void
  destroy(): void
}

type Of<T extends LessonStep['type']> = Extract<LessonStep, { type: T }>

/** Used when the author gave no title. */
const TITLES: Record<LessonStep['type'], string> = {
  text: 'Read',
  image: 'Look',
  math: 'In numbers',
  narrated: 'Listen',
  example: 'Worked example',
  widget: 'Try it',
  scene: 'Look around',
  check: 'Quick check',
  helper: 'Show a helper',
}
const titleOf = (step: LessonStep) => step.title ?? TITLES[step.type]

/** The options of a check keep this order while the learner tries again. */
const SEED = 1

const exampleLines = ({ problem, work, answer }: Of<'example'>) => [
  ...[problem, ...work].map(speakable),
  speakableLine(answer),
]

export function createLessonView(options: LessonViewOptions): LessonView {
  const {
    session,
    media,
    narrator,
    readingOffer,
    findReview,
    nextUp,
    band,
    onCue,
    onBoard,
    onProgress,
    onExit,
    exit = 'Back to the course',
  } = options
  const { steps } = session.lesson
  const element = el('section', { class: 'lesson', 'aria-label': session.lesson.title })
  let title: HTMLElement
  /** Frees what the open step holds: its item, its sound. */
  let cleanUp: (() => void)[] = []
  /** The lesson is on the page, and the room beside it. */
  let entered = false
  /** Lines of the open worked example that are on the page. */
  let revealed = 0
  let narrate = options.narrate ?? false
  let offered: HTMLElement | undefined
  /** What a task for a helper shows now, in words. */
  let helperSays: (() => string) | undefined

  const clear = () => {
    narrator.stop()
    for (const undo of cleanUp) undo()
    cleanUp = []
    revealed = 0
    helperSays = undefined
  }

  const heard = () => {
    offered?.remove()
    if (session.step.type !== 'check' || !givesPrompt(aloudOf(session.item))) return
    session.markReadAloud()
    onProgress?.()
  }

  /** What there is to hear on a step: what the page shows now, and nothing it still hides. */
  const narrationOf = (step: LessonStep): Narration => {
    const body = 'body' in step && step.body ? speakable(step.body) : ''
    switch (step.type) {
      case 'image':
        return { words: `${speakableLine(step.image.alt)} ${body}` }
      case 'math':
        return { words: `${speakableLine(step.spoken)} ${body}` }
      case 'narrated':
        return { words: speakable(step.transcript), sound: step.audio && media(step.audio.src) }
      case 'example':
        return {
          words: exampleLines(step)
            .slice(0, 1 + revealed)
            .join(' '),
        }
      case 'widget':
        return { words: speakable(step.fallback) }
      case 'helper':
        return { words: helperSays?.() ?? helperWords(step, band) }
      case 'check': {
        const { item } = session
        const { hints, settled } = session.check
        const more = (item.hints ?? []).slice(0, hints).map(({ text }) => text)
        if (settled) more.push(item.explanation)
        return {
          words: [itemWords(item, SEED), ...more.map(speakable)].join(' '),
          // A recording has only the prompt, so it is used where there is nothing to add.
          sound: more.length === 0 && item.narration ? media(item.narration.src) : undefined,
          recorded: speakable(item.prompt),
        }
      }
      default:
        return { words: body }
    }
  }
  /** The part of a step that a teacher would put on the board. It gives away nothing that the page still hides. */
  const boardCard = (step: LessonStep): BoardCard => {
    const card = (text = '', image?: { src: string; alt: string }) => ({
      title: titleOf(step),
      text,
      image: image && media(image.src),
      alt: image?.alt,
    })
    const body = 'body' in step && step.body ? boardText(step.body) : ''
    switch (step.type) {
      case 'image':
        return card(body, step.image)
      case 'math':
        return card([boardMath(step.tex), body].filter(Boolean).join('\n'))
      case 'narrated':
        return card(boardText(step.transcript))
      case 'example':
        return card(boardText(step.problem))
      case 'check':
        return card(boardText(session.item.prompt), session.item.image)
      case 'widget':
        return card(boardText(step.fallback))
      default:
        return card(body)
    }
  }
  const hear = () => narrator.play(narrationOf(session.step), heard)
  /** Beside a check that nobody has read aloud yet. */
  const offer = (): HTMLElement | undefined => {
    offered = undefined
    const { step } = session
    if (narrate || session.noOffers || !readingOffer || step.type !== 'check') return undefined
    const { item, check } = session
    if (check.settled || check.readAloud) return undefined
    if (!givesPrompt(aloudOf(item)) || !narrator.can(narrationOf(step)) || !readingOffer.fits(item.skills))
      return undefined
    const then = (go: () => void) => () => {
      title.focus()
      go()
    }
    return (offered = offerElement({
      once: then(hear),
      always: then(() => {
        narrate = true
        readingOffer.always()
        hear()
      }),
      never: then(() => {
        session.noOffers = true
        onProgress?.()
      }),
    }))
  }
  const autoRead = () => {
    if (narrate) narrator.playByItself(narrationOf(session.step), heard)
  }

  const actions = (...buttons: Child[]) => el('div', { class: 'lesson-actions' }, ...buttons)

  const openStep = (position: number) => {
    session.goTo(position)
    draw()
    onProgress?.()
  }

  const draw = () => {
    clear()
    const { step, position } = session
    if (entered) {
      onCue?.(cuesAt(steps, position))
      onBoard?.(boardCard(step))
    }
    const listen =
      // A narrated step has its own controls.
      step.type !== 'narrated' && narrator.can(narrationOf(step))
        ? narrator.button(() => narrationOf(step), heard)
        : undefined
    if (listen) cleanUp.push(listen.release)
    title = el('h2', { tabindex: -1 }, titleOf(step))
    const next = button(session.isLast ? 'Finish' : 'Next', {
      kind: 'main',
      onPress() {
        const last = session.isLast
        session.next()
        if (last) end()
        else draw()
        onProgress?.()
      },
    })
    element.replaceChildren(
      progress('Lesson', (position + 1) / steps.length, {
        text: `Step ${position + 1} of ${steps.length}`,
      }),
      el('div', { class: 'lesson-title' }, listen?.element, title),
      ...[offer()].filter((one) => one !== undefined),
      el('div', { class: 'lesson-step' }, ...drawStep(step)),
      actions(
        position > 0 && button('Back', { onPress: () => openStep(position - 1) }),
        // The check of the helper finishes the lesson.
        !session.waiting && next,
      ),
    )
    element.scrollIntoView({ block: 'start' }) // the last step may have been scrolled down
    title.focus()
    if (session.open) autoRead()
  }

  const drawStep = (step: LessonStep): Child[] => {
    switch (step.type) {
      case 'text':
      case 'scene':
        return markdown(step.body)
      case 'image':
        return [pictureElement(step.image, media), ...markdown(step.body ?? '')]
      case 'math':
        return [
          el(
            'div',
            { class: 'lesson-formula' },
            mathElement(step.tex, { display: true, spoken: step.spoken }),
          ),
          ...markdown(step.body ?? ''),
        ]
      case 'narrated':
        return drawNarrated(step)
      case 'example':
        return drawExample(step)
      case 'widget':
        return drawWidget(step)
      case 'check':
        return drawCheck()
      case 'helper':
        return drawHelper(step)
    }
  }

  const drawHelper = (step: Of<'helper'>): Child[] => {
    const { element: box, words } = helperView({
      step,
      session,
      band,
      titleOf: (id) => titleOf(steps.find((one) => one.id === id)!),
      goTo: (id) => openStep(steps.findIndex((one) => one.id === id)),
      onChange: () => onProgress?.(),
      onDone(line) {
        end(line)
        if (narrate) narrator.play({ words: `${line} ${speakable(session.lesson.summary)}` })
      },
      // The summary says what the learner did in the task, so it is left out too.
      onLeaveOut(line) {
        end(line, false)
        if (narrate) narrator.play({ words: line })
      },
      say(line) {
        narrator.stop()
        if (narrate) narrator.play({ words: line })
      },
      onExit,
    })
    helperSays = words
    return [box]
  }

  const drawNarrated = (step: Of<'narrated'>): Child[] => {
    const { image, transcript } = step
    const controls = narrator.can(narrationOf(step)) && [
      el(
        'div',
        { class: 'lesson-actions' },
        button('Play from the start', { icon: 'listen', onPress: () => narrator.play(narrationOf(step)) }),
        button('Stop', { icon: 'pause', onPress: () => narrator.stop() }),
      ),
      choices(
        'Speed',
        SPEEDS.map((value) => ({
          value: `${value}`,
          label: value < 1 ? 'Slower' : value > 1 ? 'Faster' : 'Normal',
        })),
        {
          chosen: [`${narrator.speed}`],
          columns: 3,
          onChange: ([value]) => narrator.setSpeed(Number(value)),
        },
      ),
    ]
    return [
      image && pictureElement(image, media),
      ...(controls || []),
      el(
        'details',
        { class: 'lesson-transcript', open: true },
        el('summary', {}, 'Transcript'),
        ...markdown(transcript),
      ),
    ]
  }

  const drawExample = (step: Of<'example'>): Child[] => {
    const { problem, work, answer } = step
    const list = el('ol', { class: 'lesson-work' })
    const lines = [
      ...work.map((text) => markdown(text)),
      [el('b', {}, 'Answer: '), ...inlineMarkdown(answer)],
    ]
    const show = button('Show the next step', {
      onPress() {
        const line = el('li', { tabindex: -1 }, ...lines[list.children.length])
        list.append(line)
        show.hidden = list.children.length === lines.length
        revealed = list.children.length
        // The new line gets the focus, which a screen reader reads out.
        line.focus()
        if (narrate) narrator.play({ words: exampleLines(step)[revealed] })
      },
    })
    return [...markdown(problem), list, show]
  }

  const drawWidget = ({ widget, settings = {}, fallback }: Of<'widget'>): Child[] => {
    const box = el('div')
    const useWords = () => box.replaceChildren(...markdown(fallback))
    if (!Object.hasOwn(widgets, widget)) useWords()
    else
      widgets[widget]()
        .then((build) => box.replaceChildren(build(settings)))
        .catch((error: unknown) => {
          console.warn('The widget did not load, so its text is shown.', error)
          useWords()
        })
    return [box]
  }

  const drawCheck = (): Child[] => {
    const { item } = session
    const box = el('div', { class: 'lesson-step' })
    let view: ItemView | undefined
    /** Not `isConnected`: after a reload the lesson can be found before the page shows this. */
    let openPanel: HTMLElement | undefined
    cleanUp.push(() => (openPanel = undefined))
    cleanUp.push(() => view?.destroy())

    const showItem = (feedback?: HTMLElement) => {
      view?.destroy()
      const { settled, response, hints } = session.check
      const check = button('Check my answer', { onPress: tryIt })
      check.disabled = isEmpty(response)
      view = createItemView({
        item,
        seed: SEED,
        media,
        response,
        review: settled,
        onChange(changed) {
          session.respond(changed)
          check.disabled = isEmpty(changed)
          onProgress?.()
        },
      })
      const opened = (item.hints ?? [])
        .slice(0, hints)
        .map((hint) => el('li', { tabindex: -1 }, ...inlineMarkdown(hint.text)))
      const list = opened.length > 0 && el('ul', { class: 'lesson-hints' }, ...opened)
      const moreHints = !settled && hints < (item.hints?.length ?? 0)
      box.replaceChildren(
        ...[
          view.element,
          list,
          feedback,
          settled ? el('div', {}, ...markdown(item.explanation)) : undefined,
          !settled &&
            actions(
              moreHints &&
                button('Hint', {
                  icon: 'help',
                  onPress() {
                    session.takeHint()
                    showItem(feedback)
                    const hint = item.hints![session.check.hints - 1]!
                    if (narrate) narrator.play({ words: `Here is a hint: ${speakable(hint.text)}` })
                    ;(box.querySelector('.lesson-hints > :last-child') as HTMLElement).focus()
                    onProgress?.()
                  },
                }),
              check,
            ),
          ((settled && session.check.misses > 0) || session.check.help) && otherWays(),
        ].filter((child): child is HTMLElement => child instanceof Node),
      )
    }

    const tryIt = () => {
      offered?.remove()
      const result = session.tryAnswer()
      if (!result) return
      narrator.stop()
      const { response } = session.check
      const right = result.score >= 1 - 1e-9
      const named = feedbackFor(item, response)
      const head = right
        ? 'Right.'
        : result.score > 0
          ? 'Partly right.'
          : result.settled
            ? 'Not yet. Here is how it works.'
            : 'Not yet. Have another look.'
      const offersWays = !result.settled && !!session.check.help && session.ways.length > 0
      const feedback = note(
        right ? 'good' : 'info',
        el('b', {}, head),
        ' ',
        ...(named ? inlineMarkdown(named) : []),
        // The new help is not where the focus goes, so it is said here.
        ...(result.hint ? [' Here is a hint: ', ...inlineMarkdown(result.hint)] : []),
        offersWays && ' You can also see it another way first.',
      )
      feedback.tabIndex = -1
      showItem(feedback)
      feedback.focus()
      if (narrate)
        narrator.play({
          words: [
            head,
            named && speakable(named),
            result.hint && `Here is a hint: ${speakable(result.hint)}`,
            offersWays && 'You can also see it another way first.',
          ]
            .filter(Boolean)
            .join(' '),
        })
      onProgress?.()
    }

    /** Steps of this lesson that show the idea in another form, and a lesson to go back to. */
    const otherWays = () => {
      const ways = session.ways.slice(0, 3)
      const skills = session.reviewSkills
      if (ways.length === 0 && skills.length === 0) return undefined
      const panel = el(
        'div',
        { class: 'lesson-ways' },
        el('h3', {}, 'See it another way'),
        ...ways.map((position) => button(titleOf(steps[position]), { onPress: () => openStep(position) })),
      )
      panel.hidden = ways.length === 0
      openPanel = panel
      if (skills.length > 0)
        findReview?.(skills)
          .then((lesson) => {
            if (!lesson || panel !== openPanel) return
            panel.append(el('a', { class: 'button', href: lesson.href }, `Go back a step: ${lesson.title}`))
            panel.hidden = false
            session.offeredReview(lesson.skill)
            onProgress?.()
          })
          .catch(console.warn)
      return panel
    }

    // Practical tasks need a lab, which arrives with #40.
    if (item.type === 'task') return [el('p', {}, ...inlineMarkdown(item.goal))]
    showItem()
    return [box]
  }

  const end = (line?: string, summary = true) => {
    clear()
    onCue?.([])
    onBoard?.(null)
    title = el('h2', { tabindex: -1 }, 'Lesson done')
    element.replaceChildren(
      title,
      ...(line ? [note('good', line)] : []),
      ...(summary ? markdown(session.lesson.summary) : []),
      actions(
        button(exit, { kind: nextUp ? 'plain' : 'main', onPress: onExit }),
        nextUp && el('a', { class: 'button main', href: nextUp.href }, `Next: ${nextUp.title}`),
      ),
    )
    element.scrollIntoView({ block: 'start' })
    title.focus()
  }

  // Time in another tab says nothing about the learner's pace, and the voice should not go on there.
  const onVisibility = () => {
    if (!document.hidden) return session.resume()
    narrator.stop()
    session.pause()
  }
  document.addEventListener('visibilitychange', onVisibility)
  draw()
  return {
    element,
    enter() {
      session.begin()
      entered = true
      if (session.open) {
        onCue?.(cuesAt(steps, session.position))
        onBoard?.(boardCard(session.step))
      }
      onVisibility() // it may have opened in a tab behind this one
      onProgress?.()
      autoRead()
    },
    focus: () => title.focus(),
    destroy() {
      document.removeEventListener('visibilitychange', onVisibility)
      clear()
      if (session.open) onProgress?.() // keeps the time since the last answer
      session.leave()
    },
  }
}
