// The words over the picture of a room: the step of a lab, what just happened, and what a study model is doing while
// it runs. They stand in the top left corner, and below the picture on a small screen (docs/design/flows.md, 9).
// The page has the same words, so screen readers skip these.
import type { Taken } from '../env/interaction/page.ts'
import type { MotionWords } from '../env/study/motion.ts'
import { el } from '../ui'
import type { SceneStep } from './screen.ts'

export class SceneWords {
  readonly element = el('div', { class: 'scene-words', 'aria-hidden': 'true', hidden: true })
  readonly #step = el('p', { class: 'scene-step' })
  readonly #said = el('p', { class: 'scene-said' })
  readonly #news = el('p', { class: 'scene-news' })
  #told: SceneStep | null = null
  #message = ''
  #motion: MotionWords | undefined
  #isWanted = false
  /** What the words cover in the top left corner of the picture. */
  taken: Taken = { width: 0, height: 0, strip: 0 }

  /** `buttons` are the ones at the top right. */
  constructor(buttons: HTMLElement) {
    this.element.append(this.#step, this.#news, this.#said)
    const sizes = new ResizeObserver(() => {
      const { hidden, offsetLeft, offsetTop, offsetWidth, offsetHeight } = this.element
      const isOver = !hidden && getComputedStyle(this.element).position === 'absolute'
      this.taken = {
        width: isOver ? offsetLeft + offsetWidth : 0,
        height: isOver ? offsetTop + offsetHeight : 0,
        strip: buttons.offsetTop + buttons.offsetHeight,
      }
    })
    sizes.observe(this.element)
    sizes.observe(buttons)
  }

  /** False in the flat view. */
  set isWanted(isWanted: boolean) {
    this.#isWanted = isWanted
    this.#draw()
  }

  tell(step: SceneStep | null): void {
    // What was said about the danger is over once the learner goes on.
    if (step?.isStop !== this.#told?.isStop) this.#message = ''
    if (!step || step.title !== this.#told?.title) this.element.scrollTop = 0
    this.#told = step
    this.#draw()
  }

  /** Something was done in the room, or refused. */
  happened(message = ''): void {
    this.#message = message
    this.#draw()
  }

  /** The study model has come to the next step of its process, or stands still again. */
  moves(motion: MotionWords | undefined): void {
    this.#motion = motion
    this.#draw()
  }

  /** The learner goes somewhere else. What the screen told stays, because it may have come first. */
  clear(): void {
    this.#message = ''
    this.#motion = undefined
    this.#draw()
  }

  #draw() {
    const told = this.#told
    const motion = told?.isStop ? undefined : this.#motion
    this.element.hidden = !this.#isWanted || !told
    // Hidden words are not kept, so nothing finds them twice on the page.
    if (this.element.hidden) {
      for (const part of [this.#step, this.#news, this.#said]) part.replaceChildren()
      return
    }
    this.#step.replaceChildren(...(told ? [el('b', {}, `${told.title}. `), ...nodes(told.words)] : []))
    this.#news.replaceChildren(
      ...(motion
        ? [el('b', {}, motion.title), motion.body ? `. ${motion.body}` : '']
        : [told?.isStop || this.#message === text(told?.said?.words) ? '' : this.#message]),
    )
    this.#said.className = `scene-said is-${told?.said?.kind ?? 'none'}`
    this.#said.replaceChildren(...nodes(told?.said?.words ?? []))
  }
}

/** The words without their marks. */
const text = (words: SceneStep['words'] = []): string =>
  nodes(words)
    .map((node) => (typeof node === 'string' ? node : node.textContent))
    .join('')

const nodes = (children: SceneStep['words']): (Node | string)[] =>
  children.filter((child): child is Node | string => child instanceof Node || typeof child === 'string')
