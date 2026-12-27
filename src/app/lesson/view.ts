// The screens of a lesson: its steps, quick checks with feedback, and the end (docs/design/flows.md, 8).
import type { LessonStep } from '../../schema/content.ts'
import { button, choices, el, iconButton, note, progress, type Child } from '../../ui'
import { createItemView, imageElement, type ItemView } from '../assessment/item-view.ts'
import { isEmpty } from '../assessment/score.ts'
import { SPEEDS, type Speaker } from '../speech.ts'
import { inlineMarkdown, markdown } from '../text/markdown.ts'
import { mathElement } from '../text/math.ts'
import { speakable, speakableLine } from '../text/speakable.ts'
import './lesson.css'
import type { LessonSession } from './session.ts'
import { widgets } from './widgets/index.ts'

export interface LessonViewOptions {
  session: LessonSession
  /** Turns a media path from the content file into a URL. */
  media: (src: string) => string
  /** Undefined when the device has no voice. The words are always on the page as well. */
  speaker?: Speaker
  /** Read each step aloud when it opens. */
  narrate?: boolean
  /** What to do after the lesson. Without it the only way on is `onExit`. */
  nextUp?: { title: string; href: string }
  /** Called after every change, so `session.snapshot()` can be saved. */
  onProgress?: () => void
  onExit: () => void
}

export interface LessonView {
  element: HTMLElement
  /** Moves the focus to the title of the step. Call it once the element is on the page. */
  focus(): void
  destroy(): void
}

type Of<T extends LessonStep['type']> = Extract<LessonStep, { type: T }>
type Narrated = Of<'narrated'>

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
}
const titleOf = (step: LessonStep) => step.title ?? TITLES[step.type]

/** What the listen button reads. */
function wordsOf(step: LessonStep): string {
  const body = 'body' in step && step.body ? speakable(step.body) : ''
  switch (step.type) {
    case 'image':
      return `${speakableLine(step.image.alt)} ${body}`
    case 'math':
      return `${speakableLine(step.spoken)} ${body}`
    case 'narrated':
      return speakable(step.transcript)
    case 'example':
      return [step.problem, ...step.work, step.answer].map(speakable).join(' ')
    case 'widget':
      return speakable(step.fallback)
    case 'check': {
      const { item } = step
      const options = 'options' in item ? item.options.map(({ text }) => speakableLine(text)) : []
      return [speakable(item.prompt), ...options].join(' ')
    }
    default:
      return body
  }
}

export function createLessonView(options: LessonViewOptions): LessonView {
  const { session, media, speaker, narrate = false, nextUp, onProgress, onExit } = options
  const { steps } = session.lesson
  const element = el('section', { class: 'lesson', 'aria-label': session.lesson.title })
  let title: HTMLElement
  let speed = 1
  /** Frees what the open step holds: its item, its sound. */
  let cleanUp: (() => void)[] = []
  /** The prompt of the open check was read aloud. */
  let readAloud = false

  const clear = () => {
    speaker?.stop()
    for (const undo of cleanUp) undo()
    cleanUp = []
    readAloud = false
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
    const read = () => {
      readAloud = true
      void speaker?.speak(wordsOf(step), speed)
    }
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
      el(
        'div',
        { class: 'lesson-title' },
        // A narrated step has its own controls.
        speaker && step.type !== 'narrated' && iconButton('listen', 'Read aloud', read),
        title,
      ),
      el('div', { class: 'lesson-step' }, ...drawStep(step)),
      actions(position > 0 && button('Back', { onPress: () => openStep(position - 1) }), next),
    )
    element.scrollIntoView({ block: 'start' }) // the last step may have been scrolled down
    title.focus()
    if (narrate && speaker) read()
  }

  const drawStep = (step: LessonStep): Child[] => {
    switch (step.type) {
      case 'text':
      case 'scene':
        return markdown(step.body)
      case 'image':
        return [imageElement(step.image, media), ...markdown(step.body ?? '')]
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
        return drawCheck(step)
    }
  }

  const drawNarrated = ({ audio, image, transcript }: Narrated): Child[] => {
    const words = el(
      'details',
      { class: 'lesson-transcript', open: true },
      el('summary', {}, 'Transcript'),
      ...markdown(transcript),
    )
    const sound = audio && el('audio', { src: media(audio.src), preload: 'metadata' })
    const problem = el('p', { role: 'status' })
    if (sound) {
      sound.addEventListener('error', () => (problem.textContent = 'The sound did not load. Read it here.'))
      cleanUp.push(() => sound.pause())
    }
    const play = () => {
      speaker?.stop()
      if (!sound) return void speaker?.speak(speakable(transcript), speed)
      sound.currentTime = 0
      sound.playbackRate = speed
      sound.play().catch(() => (problem.textContent = 'The sound could not be played. Read it here.'))
    }
    const stop = () => {
      speaker?.stop()
      sound?.pause()
    }
    const controls = (sound || speaker) && [
      el(
        'div',
        { class: 'lesson-actions' },
        button('Play from the start', { icon: 'listen', onPress: play }),
        button('Stop', { icon: 'pause', onPress: stop }),
      ),
      choices(
        'Speed',
        SPEEDS.map((value) => ({
          value: `${value}`,
          label: value < 1 ? 'Slower' : value > 1 ? 'Faster' : 'Normal',
        })),
        {
          chosen: [`${speed}`],
          columns: 3,
          onChange([value]) {
            speed = Number(value)
            if (sound) sound.playbackRate = speed
          },
        },
      ),
    ]
    return [image && imageElement(image, media), ...(controls || []), problem, words]
  }

  const drawExample = ({ problem, work, answer }: Of<'example'>): Child[] => {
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
        // The new line gets the focus, which also reads it out.
        line.focus()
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

  const drawCheck = (step: Of<'check'>): Child[] => {
    const { item } = step
    const box = el('div', { class: 'lesson-step' })
    let view: ItemView | undefined
    cleanUp.push(() => view?.destroy())

    const showItem = (feedback?: HTMLElement) => {
      view?.destroy()
      const { settled, response, hints } = session.check
      const check = button('Check my answer', { onPress: tryIt })
      check.disabled = isEmpty(response)
      view = createItemView({
        item,
        // The options keep their order while the learner tries again.
        seed: 1,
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
                    ;(box.querySelector('.lesson-hints > :last-child') as HTMLElement).focus()
                    onProgress?.()
                  },
                }),
              check,
            ),
          settled && session.check.misses > 0 && otherWays(),
        ].filter((child): child is HTMLElement => child instanceof Node),
      )
    }

    const tryIt = () => {
      const result = session.tryAnswer({ readAloud })
      if (!result) return
      const { response } = session.check
      const right = result.score >= 1 - 1e-9
      const picked =
        item.type === 'choice' && response?.type === 'choice'
          ? item.options.find(({ id }) => id === response.picked)?.feedback
          : undefined
      const head = right
        ? 'Right.'
        : result.score > 0
          ? 'Partly right.'
          : result.settled
            ? 'Not yet. Here is how it works.'
            : 'Not yet. Have another look.'
      const feedback = note(
        right ? 'good' : 'info',
        el('b', {}, head),
        ' ',
        ...(picked ? inlineMarkdown(picked) : []),
      )
      feedback.tabIndex = -1
      showItem(feedback)
      feedback.focus()
      onProgress?.()
    }

    /** Steps of this lesson that show the idea in another form. */
    const otherWays = () => {
      const ways = steps.flatMap((other, position) =>
        ['example', 'widget', 'narrated', 'image'].includes(other.type) ? [{ other, position }] : [],
      )
      if (ways.length === 0) return undefined
      return el(
        'div',
        { class: 'lesson-ways' },
        el('h3', {}, 'See it another way'),
        ...ways
          .slice(0, 3)
          .map(({ other, position }) => button(titleOf(other), { onPress: () => openStep(position) })),
      )
    }

    // Practical tasks need a lab, which arrives with #40.
    if (item.type === 'task') return [el('p', {}, ...inlineMarkdown(item.goal))]
    showItem()
    return [box]
  }

  const end = () => {
    clear()
    title = el('h2', { tabindex: -1 }, 'Lesson done')
    element.replaceChildren(
      title,
      ...markdown(session.lesson.summary),
      actions(
        button('Back to the course', { kind: nextUp ? 'plain' : 'main', onPress: onExit }),
        nextUp && el('a', { class: 'button main', href: nextUp.href }, `Next: ${nextUp.title}`),
      ),
    )
    element.scrollIntoView({ block: 'start' })
    title.focus()
  }

  // Time in another tab says nothing about the learner's pace, and the voice should not go on there.
  const onVisibility = () => {
    if (!document.hidden) return session.resume()
    speaker?.stop()
    session.pause()
  }
  document.addEventListener('visibilitychange', onVisibility)
  session.begin()
  draw()
  return {
    element,
    focus: () => title.focus(),
    destroy() {
      document.removeEventListener('visibilitychange', onVisibility)
      clear()
      session.leave()
    },
  }
}
