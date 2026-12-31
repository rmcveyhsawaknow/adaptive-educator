import type { StudyModel } from '../../schema/content'

/** What a study model is doing at the moment. */
export interface MotionWords {
  /** Such as "Moving, 2 of 6: The valves open". */
  title: string
  /** Left out when the steps go by too fast to read it. */
  body?: string
}

/** The words stay at least this long, in seconds, so that they can be read and nothing flickers. */
const LEAST = 1
/** A step that lasts this long leaves time to read what happens in it. */
const READABLE = 2.5

/** Says which step of its process a study model is at while it runs. */
export class MotionTeller {
  readonly #words: Required<MotionWords>[]
  readonly #short: MotionWords[]
  readonly #model: StudyModel
  #at = -1
  #since = 0
  #now: MotionWords | undefined

  constructor(model: StudyModel) {
    this.#model = model
    const { steps = [] } = model
    this.#words = steps.map(({ name, body }, i) => ({
      title: [`Moving, ${i + 1} of ${steps.length}`, name].filter(Boolean).join(': '),
      body,
    }))
    this.#short = this.#words.map(({ title }) => ({ title }))
  }

  /** `speed` is in cycles a second. The same words are the same object. */
  at(phase: number, delta: number, speed: number): MotionWords | undefined {
    this.#since += delta
    const at = stepAt(this.#model, phase)
    if (at === undefined || (at === this.#at && this.#now)) return this.#now
    if (this.#now && this.#since < LEAST) return this.#now
    this.#since = 0
    this.#at = at
    const isSlow = speed * READABLE * this.#words.length < 1.01
    return (this.#now = (isSlow ? this.#words : this.#short)[at])
  }

  rest(): void {
    this.#at = -1
    this.#now = undefined
  }
}

/** The step that a process is in: the last one that has begun. A cycle can begin in the middle of its last step. */
export function stepAt({ steps = [] }: Pick<StudyModel, 'steps'>, phase: number): number | undefined {
  let found: number | undefined
  let least = Infinity
  steps.forEach(({ at }, i) => {
    const since = (((phase - at) % 1) + 1) % 1
    if (since < least) [found, least] = [i, since]
  })
  return found
}
